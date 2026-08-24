<?php

declare(strict_types=1);

namespace App\Support\Sunat;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Throwable;

/*
 * VIVE EN App\Support, NO en App\Services.
 *
 * La raíz PSR-4 `App\` apunta a `app/` y a `legacy/src/`, y el legacy ya tiene
 * un `App\Services`. Una clase nueva ahí quedaría en sombra en silencio. Es la
 * misma razón por la que `FactilizaService` y `TimerService` están aquí; ver
 * `app/Support/README.md`.
 */

/**
 * El único sitio del sistema que habla con la API de facturación.
 *
 * Encapsula la URL base, las dos cabeceras de autenticación y la política de
 * reintentos. Nadie más debe montar una petición a mano: el `api_secret` no
 * puede acabar en un log, en el frontend ni en una respuesta.
 */
final class ClienteApi
{
    /**
     * Está configurado y se puede usar.
     *
     * El interruptor y las credenciales se comprueban juntos a propósito: un
     * `SUNAT_HABILITADO=true` sin clave no es «activado», es una emisión que va
     * a fallar en cada boleta.
     */
    public function habilitado(): bool
    {
        return (bool) config('facturacion.habilitado')
            && !empty(config('facturacion.api_key'))
            && !empty(config('facturacion.api_secret'));
    }

    /** POST /boletas */
    public function crearBoleta(array $payload): RespuestaApi
    {
        return $this->peticion('post', '/boletas', $payload);
    }

    /** GET /boletas/{id} — para reconsultar el estado sin volver a emitir. */
    public function consultarBoleta(int $sunatId): RespuestaApi
    {
        return $this->peticion('get', "/boletas/$sunatId");
    }

    /**
     * GET /boletas de un día concreto.
     *
     * Existe para conciliar: cuando una emisión se queda sin respuesta, esto es
     * lo que permite averiguar si el comprobante llegó a crearse antes de
     * arriesgar un duplicado. Ver `EmisorBoletas::conciliar()`.
     */
    public function buscarBoletas(string $fecha): RespuestaApi
    {
        return $this->peticion('get', '/boletas', [
            'fecha_desde' => $fecha,
            'fecha_hasta' => $fecha,
            'por_pagina'  => 100,
        ]);
    }

    /**
     * GET /empresa — contra qué emisor se está emitiendo.
     *
     * Es la comprobación que `docs/08-facturacion-electronica.md` manda hacer
     * ANTES de encender el módulo: el `ruc` tiene que ser el del sauna y
     * `entorno` tiene que ser `production`. El tenant de desarrollo es otro RUC
     * y está en `beta`; sus comprobantes no tienen validez fiscal.
     */
    public function consultarEmpresa(): RespuestaApi
    {
        return $this->peticion('get', '/empresa');
    }

    /**
     * GET /sunat/estado — el circuit breaker de la API frente a SUNAT.
     *
     * Devuelve `disponible`, `circuit`, `fallas` y `entorno`. Responde a «las
     * boletas se quedan en enviado» sin tener que abrir la base: si SUNAT está
     * caído, el problema no es de este sistema ni de la integración.
     */
    public function estadoSunat(): RespuestaApi
    {
        return $this->peticion('get', '/sunat/estado');
    }

    /**
     * GET /suscripcion/uso — consumo del mes contra el límite del plan.
     *
     * Importa porque un plan agotado responde 429 y `interpretar()` NO lo
     * reintenta: sin este dato, ese día las boletas fallarían sin explicación
     * visible en ninguna pantalla.
     */
    public function usoPlan(): RespuestaApi
    {
        return $this->peticion('get', '/suscripcion/uso');
    }

    /**
     * Descarga el PDF de la boleta y devuelve el binario.
     *
     * Lo descarga ESTE backend y luego lo reenvía al navegador. La alternativa
     * —darle al frontend la URL de la API— obligaría a mandarle también el
     * secreto, que es justo lo que no puede pasar.
     */
    public function descargarPdf(int $sunatId, ?string $formato = null): ?string
    {
        $formato ??= (string) config('facturacion.formato_pdf', 'ticket-80');

        try {
            $respuesta = $this->cliente()
                ->accept('application/pdf')
                // Su propio margen: el de la emisión existe para no hacer
                // esperar a la caja, y un PDF de 52 KB no cabe en 8 s.
                ->timeout((int) config('facturacion.timeout_pdf', 30))
                ->get($this->url("/boletas/$sunatId/pdf"), ['format' => $formato]);
        } catch (Throwable $e) {
            report($e);

            return null;
        }

        if (!$respuesta->successful()) {
            return null;
        }

        $cuerpo = $respuesta->body();

        // Si el PDF todavía no está listo la API responde 200 con el sobre JSON
        // en vez del binario. `%PDF` es la única comprobación fiable.
        return str_starts_with($cuerpo, '%PDF') ? $cuerpo : null;
    }

    /**
     * Ejecuta la petición y aplana la respuesta.
     *
     * Los reintentos se hacen aquí a mano y no con `Http::retry()` porque la
     * condición no es «falló», es «falló de una forma que puede salir bien la
     * próxima vez»: sin red o 5xx. Un 422 se devuelve al primer intento.
     *
     * ── Los POST NO se reintentan aquí. NUNCA. ─────────────────────────────
     *
     * Un GET es idempotente y repetirlo no cuesta nada. Un POST crea un
     * comprobante, y repetirlo a ciegas crea DOS.
     *
     * No es teórico: se reprodujo el 2026-08-21. Un `POST /boletas` superó el
     * margen de 8 s, este método lo reintentó, y la API —que sí había recibido
     * el primero— acabó con `B001-000076` y `B001-000077`, ambos por S/ 32,50,
     * separados por un segundo. Un `cURL error 28` significa «se agotó la
     * espera», no «no llegó»: la petición salió y solo se perdió la respuesta.
     *
     * Quien decide si se reintenta una emisión es `EmisorBoletas`, que antes
     * busca en la API si el comprobante ya existe. Aquí no hay información
     * suficiente para esa decisión, así que no se toma.
     */
    private function peticion(string $verbo, string $ruta, array $cuerpo = []): RespuestaApi
    {
        if (empty(config('facturacion.api_key')) || empty(config('facturacion.api_secret'))) {
            report(new \RuntimeException('SUNAT_API_KEY / SUNAT_API_SECRET no están configuradas.'));

            return RespuestaApi::fallo(0, 'La facturación electrónica no está configurada en el servidor.');
        }

        $intentos = $verbo === 'get'
            ? max(1, 1 + (int) config('facturacion.reintentos', 1))
            : 1;

        $ultima = null;

        for ($i = 1; $i <= $intentos; $i++) {
            try {
                /** @var Response $respuesta */
                $respuesta = $verbo === 'get'
                    ? $this->cliente()->get($this->url($ruta), $cuerpo)
                    : $this->cliente()->post($this->url($ruta), $cuerpo);
            } catch (ConnectionException $e) {
                $ultima = RespuestaApi::fallo(0, 'No se pudo contactar con la API de facturación: ' . $e->getMessage(), reintentable: true);
                continue;
            } catch (Throwable $e) {
                report($e);

                return RespuestaApi::fallo(0, 'Error al llamar a la API de facturación: ' . $e->getMessage(), reintentable: true);
            }

            $ultima = $this->interpretar($respuesta);

            if (!$ultima->reintentable) {
                return $ultima;
            }
        }

        return $ultima ?? RespuestaApi::fallo(0, 'La API de facturación no respondió.', reintentable: true);
    }

    private function interpretar(Response $respuesta): RespuestaApi
    {
        $http = $respuesta->status();
        $json = $respuesta->json();

        if (!is_array($json)) {
            return RespuestaApi::fallo(
                $http,
                "La API de facturación devolvió una respuesta ilegible (HTTP $http).",
                reintentable: $http >= 500,
            );
        }

        $mensaje = (string) ($json['mensaje'] ?? 'Sin mensaje');

        if ($respuesta->successful() && ($json['estado'] ?? null) === 'exito') {
            /*
             * Casi siempre la carga va en `datos`, pero no siempre:
             * `GET /sunat/estado` la devuelve en `sunat`, a la misma altura que
             * `estado` y `mensaje` (ver `22-Resiliencia-SUNAT.md` de la
             * documentación de la API). Sin este respaldo, ese endpoint
             * respondía «exito» con los datos vacíos.
             */
            $datos = $json['datos'] ?? array_diff_key($json, array_flip(['estado', 'mensaje']));

            return RespuestaApi::exito($http, is_array($datos) ? $datos : ['valor' => $datos], $mensaje);
        }

        return RespuestaApi::fallo(
            $http,
            $mensaje,
            is_array($json['errores'] ?? null) ? $json['errores'] : [],
            isset($json['codigo_error']) ? (string) $json['codigo_error'] : null,
            // 429 (cupo del plan agotado) y 403 (suscripción vencida) NO se
            // reintentan: no se arreglan solos y cada intento cuenta.
            reintentable: $http >= 500 || $http === 0,
        );
    }

    private function cliente(): \Illuminate\Http\Client\PendingRequest
    {
        return Http::withHeaders([
            'X-Api-Key'    => (string) config('facturacion.api_key'),
            'X-Api-Secret' => (string) config('facturacion.api_secret'),
            'Accept'       => 'application/json',
        ])->timeout((int) config('facturacion.timeout', 12));
    }

    private function url(string $ruta): string
    {
        return rtrim((string) config('facturacion.url'), '/') . $ruta;
    }
}
