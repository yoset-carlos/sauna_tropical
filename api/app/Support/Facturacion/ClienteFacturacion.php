<?php

declare(strict_types=1);

namespace App\Support\Facturacion;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Cliente HTTP de la API de facturación electrónica.
 *
 * Sigue el patrón de `App\Support\FactilizaService`: cliente HTTP de Laravel
 * —no curl a pelo— para poder falsearlo con `Http::fake()` en las pruebas, y
 * credenciales sacadas de `config`, nunca incrustadas.
 *
 * **Este objeto no lanza excepciones al llamador.** Todo sale envuelto en una
 * `Respuesta`. El motivo es el sitio desde el que se le llama: justo después de
 * cobrar. Una excepción escapando de aquí tumbaría la respuesta de un checkout
 * cuyo dinero ya está grabado, y el cajero vería un error rojo sobre un cobro
 * que sí ocurrió. Lo peor que puede pasar es que la boleta quede pendiente.
 *
 * La API responde siempre `{estado, mensaje, datos, errores}` con los campos en
 * español; aquí se traduce a `Respuesta` y se deja `datos` tal cual.
 */
final class ClienteFacturacion
{
    /** ¿Hay configuración suficiente para intentar siquiera la llamada? */
    public static function habilitada(): bool
    {
        return (bool) config('facturacion.enabled')
            && !empty(config('facturacion.api_key'))
            && !empty(config('facturacion.api_secret'));
    }

    /** POST /boletas — crea la boleta y la encola hacia SUNAT. */
    public function crearBoleta(array $payload): Respuesta
    {
        return $this->peticion('post', '/boletas', $payload);
    }

    /** GET /boletas/{id} — estado actual del documento. */
    public function verBoleta(int $documentoId): Respuesta
    {
        return $this->peticion('get', "/boletas/{$documentoId}");
    }

    /**
     * GET /boletas — listado con filtros.
     *
     * Se usa para reconciliar: tras un timeout, buscar por fecha si la boleta
     * llegó a crearse antes de emitir otra.
     */
    public function listarBoletas(array $filtros): Respuesta
    {
        return $this->peticion('get', '/boletas', $filtros);
    }

    /** DELETE /boletas/{id} — solo funciona si aún no se envió a SUNAT. */
    public function borrarBoleta(int $documentoId): Respuesta
    {
        return $this->peticion('delete', "/boletas/{$documentoId}");
    }

    /**
     * POST /resumenes en modo anulación.
     *
     * Es la vía SUNAT para anular boletas ya aceptadas, y solo vale dentro de
     * los 7 días de emitida. Pasado el plazo hay que emitir nota de crédito.
     */
    public function anularPorResumen(string $fecha, array $documentos): Respuesta
    {
        return $this->peticion('post', '/resumenes', [
            'fecha_resumen' => $fecha,
            'anular'        => $documentos,
        ]);
    }

    /** GET /resumenes/{id}/estado */
    public function verResumen(int $resumenId): Respuesta
    {
        return $this->peticion('get', "/resumenes/{$resumenId}/estado");
    }

    /**
     * GET /boletas/{id}/pdf — el comprobante impreso, con QR y hash.
     *
     * Devuelve el binario, no JSON, así que no pasa por `peticion()`.
     * `null` significa «no disponible todavía»: la API responde 409 mientras el
     * PDF no está generado, y eso pasa durante los primeros segundos.
     */
    public function pdf(int $documentoId, string $formato = 'ticket-80'): ?string
    {
        try {
            $respuesta = $this->http(timeout: 20)
                ->get($this->url("/boletas/{$documentoId}/pdf"), ['format' => $formato]);
        } catch (Throwable $e) {
            report($e);

            return null;
        }

        if (!$respuesta->successful()) {
            return null;
        }

        $cuerpo = $respuesta->body();

        return $cuerpo === '' ? null : $cuerpo;
    }

    /**
     * El motor de todas las llamadas JSON.
     *
     * Reparte los fallos en las tres categorías que importan río abajo: bien,
     * mal-y-lo-sabemos, y mal-sin-saber-qué-quedó al otro lado.
     */
    private function peticion(string $metodo, string $ruta, array $datos = []): Respuesta
    {
        if (!self::habilitada()) {
            return Respuesta::fallo('La facturación electrónica está desactivada.');
        }

        try {
            $respuesta = $this->http()->{$metodo}($this->url($ruta), $datos);
        } catch (ConnectionException $e) {
            /*
             * Aquí caben dos cosas muy distintas y no se pueden separar: que no
             * hubiera nadie escuchando —seguro que no se creó nada— y que la
             * respuesta tardara más que el timeout —donde la boleta puede estar
             * creada al otro lado—. Se asume lo segundo, que es lo caro de
             * equivocarse: reconciliar de más no cuesta nada, duplicar una
             * boleta ante SUNAT sí.
             */
            return Respuesta::ambigua('Sin conexión con la API de facturación: ' . $e->getMessage());
        } catch (Throwable $e) {
            report($e);

            return Respuesta::ambigua('Error inesperado llamando a la API: ' . $e->getMessage());
        }

        $codigo = $respuesta->status();
        $cuerpo = $respuesta->json();

        if ($respuesta->successful()) {
            if (!is_array($cuerpo) || ($cuerpo['estado'] ?? null) !== 'exito') {
                return Respuesta::fallo(
                    'Respuesta inesperada de la API: ' . mb_substr((string) $respuesta->body(), 0, 300),
                    $codigo
                );
            }

            return Respuesta::exito(
                is_array($cuerpo['datos'] ?? null) ? $cuerpo['datos'] : ['datos' => $cuerpo['datos'] ?? null],
                $codigo
            );
        }

        $mensaje = $this->mensajeDeError($cuerpo, $codigo);

        // 5xx: el servidor recibió la petición y reventó procesándola. Pudo
        // haber creado el documento antes de fallar.
        return $codigo >= 500
            ? Respuesta::ambigua($mensaje, $codigo)
            : Respuesta::fallo($mensaje, $codigo);
    }

    /**
     * Aplana `{mensaje, errores:{campo:[...]}}` a una línea legible.
     *
     * Ese texto acaba en `boletas_sunat.ultimo_error` y en la pantalla del
     * cajero, así que importa que diga qué campo falló y no solo «Error de
     * validación».
     */
    private function mensajeDeError(mixed $cuerpo, int $codigo): string
    {
        if (!is_array($cuerpo)) {
            return "HTTP $codigo";
        }

        $mensaje = (string) ($cuerpo['mensaje'] ?? "HTTP $codigo");

        if (!empty($cuerpo['errores']) && is_array($cuerpo['errores'])) {
            $detalles = [];
            foreach ($cuerpo['errores'] as $campo => $errores) {
                $detalles[] = $campo . ': ' . implode(' ', (array) $errores);
            }
            $mensaje .= ' — ' . implode(' | ', $detalles);
        }

        return mb_substr($mensaje, 0, 500);
    }

    private function http(?int $timeout = null): \Illuminate\Http\Client\PendingRequest
    {
        return Http::withHeaders([
            'X-Api-Key'    => (string) config('facturacion.api_key'),
            'X-Api-Secret' => (string) config('facturacion.api_secret'),
            'Accept'       => 'application/json',
        ])
            ->connectTimeout((int) config('facturacion.timeout_conexion', 3))
            ->timeout($timeout ?? (int) config('facturacion.timeout', 8));
    }

    private function url(string $ruta): string
    {
        return rtrim((string) config('facturacion.url'), '/') . $ruta;
    }
}
