<?php

declare(strict_types=1);

namespace App\Support\Facturacion;

use App\Support\Db;
use Throwable;

/**
 * El ciclo de vida de una boleta electrónica, de principio a fin.
 *
 * ── La regla que manda sobre todas las demás ──────────────────────────────
 *
 * **Nada de lo que pase aquí puede impedir un cobro.** Cuando esta clase entra
 * en juego el dinero ya está en el cajón y la venta grabada; lo único que se
 * decide es si el comprobante sale ahora o dentro de un minuto. Por eso ningún
 * método público lanza: los fallos se guardan en la fila y se reintentan.
 *
 * ── El estado ─────────────────────────────────────────────────────────────
 *
 *   PENDIENTE ──emitir──▶ EMITIDA ──SUNAT──▶ ACEPTADA
 *       │                    │                   │
 *       │ 20 intentos        └──────────────▶ RECHAZADA
 *       ▼
 *    AGOTADA (revisión manual)
 *
 * `EMITIDA` significa «la API la tiene y la está mandando»; `ACEPTADA`, que
 * SUNAT devolvió el CDR conforme. Solo entonces el comprobante es definitivo.
 */
final class EmisorBoleta
{
    public function __construct(private readonly ClienteFacturacion $cliente = new ClienteFacturacion()) {}

    /**
     * Apunta la boleta para emitirla. Se llama DENTRO de la transacción del
     * checkout, junto al INSERT de `boletas`.
     *
     * Aquí solo se escribe en la base: ni una llamada de red, que retendría los
     * bloqueos de `boletas` e `ingresos` mientras espera a un servidor remoto.
     *
     * Construir el payload ahora y no al emitir es deliberado: el descuento del
     * checkout no se guarda en ninguna tabla, así que este es el único momento
     * en que se conoce.
     */
    public function registrar(int $boletaId, float $descuento = 0.0): void
    {
        if (!ClienteFacturacion::habilitada()) {
            return;
        }

        try {
            // Ya apuntada: no se toca. Reconstruir el payload sobre una boleta
            // que ya viajó cambiaría lo declarado respecto a lo emitido.
            if (Db::one('SELECT id FROM boletas_sunat WHERE boleta_id = ?', [$boletaId])) {
                return;
            }

            $construido = ConstructorPayload::paraBoleta($boletaId, $descuento);

            Db::run('
                INSERT INTO boletas_sunat (boleta_id, estado, referencia, total_enviado, payload, proximo_intento)
                VALUES (?, ?, ?, ?, ?, ?)
            ', [
                $boletaId,
                'PENDIENTE',
                Referencia::para($boletaId),
                $construido['total'],
                json_encode($construido['payload'], JSON_UNESCAPED_UNICODE),
                self::ahora(),
            ]);
        } catch (Throwable $e) {
            /*
             * Si el payload no se puede construir —una venta sin líneas, un
             * dato corrupto— se registra y se sigue. El cobro no se cae por
             * esto; la boleta se queda sin apuntar y saldrá en el listado de
             * ventas sin comprobante electrónico.
             */
            report($e);
        }
    }

    /**
     * El intento en caliente, justo después de cobrar.
     *
     * Se llama FUERA de la transacción. Como mucho tarda lo que diga
     * `facturacion.timeout`; si no llega a tiempo, la boleta se queda pendiente
     * y el cron se encarga. El cajero no espera más de esos segundos.
     */
    public function intentar(int $boletaId): void
    {
        if (!ClienteFacturacion::habilitada()) {
            return;
        }

        try {
            $fila = Db::one('SELECT * FROM boletas_sunat WHERE boleta_id = ?', [$boletaId]);

            if ($fila && $fila['estado'] === 'PENDIENTE') {
                $this->emitir($fila);
            }
        } catch (Throwable $e) {
            report($e);
        }
    }

    /**
     * La pasada del cron: emitir lo pendiente y refrescar lo emitido.
     *
     * @return array{emitidas: int, refrescadas: int, fallidas: int}
     */
    public function procesarCola(int $limite = 50): array
    {
        $resumen = ['emitidas' => 0, 'refrescadas' => 0, 'fallidas' => 0];

        if (!ClienteFacturacion::habilitada()) {
            return $resumen;
        }

        $pendientes = Db::all('
            SELECT * FROM boletas_sunat
            WHERE estado = ?
              AND intentos < ?
              AND (proximo_intento IS NULL OR proximo_intento <= ?)
            ORDER BY id
            LIMIT ' . (int) $limite,
            ['PENDIENTE', (int) config('facturacion.max_intentos', 20), self::ahora()]
        );

        foreach ($pendientes as $fila) {
            try {
                $this->emitir($fila) ? $resumen['emitidas']++ : $resumen['fallidas']++;
            } catch (Throwable $e) {
                report($e);
                $resumen['fallidas']++;
            }
        }

        /*
         * `EMITIDA` es un estado de tránsito: la API la tiene, SUNAT todavía no
         * ha contestado. Se sondea hasta que se convierte en ACEPTADA o
         * RECHAZADA. Sin esto, una boleta rechazada por SUNAT se quedaría
         * pareciendo correcta para siempre.
         */
        $enVuelo = Db::all('
            SELECT * FROM boletas_sunat
            WHERE estado = ? AND documento_id IS NOT NULL
            ORDER BY id
            LIMIT ' . (int) $limite,
            ['EMITIDA']
        );

        foreach ($enVuelo as $fila) {
            try {
                if ($this->refrescar($fila)) {
                    $resumen['refrescadas']++;
                }
            } catch (Throwable $e) {
                report($e);
            }
        }

        // Las que ya no van a salir solas: se marcan para que alguien mire.
        Db::run('
            UPDATE boletas_sunat SET estado = ?
            WHERE estado = ? AND intentos >= ?
        ', ['AGOTADA', 'PENDIENTE', (int) config('facturacion.max_intentos', 20)]);

        return $resumen;
    }

    /**
     * Un intento de emisión sobre una fila concreta.
     *
     * @return bool `true` si la boleta quedó emitida.
     */
    private function emitir(array $fila): bool
    {
        $boletaId = (int) $fila['boleta_id'];

        /*
         * Un intento anterior expiró sin respuesta. Antes de mandar nada hay
         * que mirar si la boleta ya existe al otro lado, o se emitiría dos
         * veces la misma venta.
         */
        if ((int) $fila['ambiguo'] === 1) {
            $encontrada = $this->buscarPorReferencia($fila);

            if ($encontrada !== null) {
                $this->guardarEmitida($boletaId, $encontrada);

                return true;
            }
        }

        $payload = json_decode((string) $fila['payload'], true);

        if (!is_array($payload)) {
            $this->guardarFallo($fila, 'El payload guardado no es JSON válido.', ambiguo: false);

            return false;
        }

        $respuesta = $this->cliente->crearBoleta($payload);

        if (!$respuesta->ok) {
            $this->guardarFallo($fila, (string) $respuesta->error, $respuesta->ambiguo);

            return false;
        }

        $this->guardarEmitida($boletaId, $respuesta->datos);

        return true;
    }

    /**
     * Busca la boleta en la API por su marca `SAUNA-{id}`.
     *
     * Se acota al día de la emisión —el listado no filtra por observación— y se
     * compara la marca exacta. Devuelve el documento remoto o `null`.
     */
    private function buscarPorReferencia(array $fila): ?array
    {
        $payload = json_decode((string) $fila['payload'], true);
        $fecha = is_array($payload) ? ($payload['fecha_emision'] ?? null) : null;

        if (!is_string($fecha)) {
            return null;
        }

        $respuesta = $this->cliente->listarBoletas([
            'desde'      => $fecha,
            'hasta'      => $fecha,
            'por_pagina' => 100,
        ]);

        if (!$respuesta->ok) {
            return null;
        }

        // El listado paginado viene como `datos.datos`; el plano, como lista.
        $documentos = $respuesta->datos['datos'] ?? $respuesta->datos;

        if (!is_array($documentos)) {
            return null;
        }

        foreach ($documentos as $documento) {
            if (is_array($documento)
                && Referencia::coincide($documento['observacion'] ?? null, (int) $fila['boleta_id'])) {
                return $documento;
            }
        }

        return null;
    }

    /** Vuelve a preguntar por una boleta ya emitida hasta que SUNAT resuelva. */
    private function refrescar(array $fila): bool
    {
        $respuesta = $this->cliente->verBoleta((int) $fila['documento_id']);

        if (!$respuesta->ok) {
            return false;
        }

        $estadoAnterior = (string) $fila['estado'];
        $this->guardarEmitida((int) $fila['boleta_id'], $respuesta->datos, $estadoAnterior);

        $nuevo = Db::col('SELECT estado FROM boletas_sunat WHERE boleta_id = ?', [$fila['boleta_id']]);

        return $nuevo !== $estadoAnterior;
    }

    /**
     * Vuelca la respuesta de la API sobre la fila.
     *
     * `$estadoSiNoDice` es a lo que se cae cuando la respuesta no trae estado
     * SUNAT: al crear es `EMITIDA` —el documento existe, aunque no sepamos en
     * qué punto va—, y al refrescar es el estado que ya teníamos, para que un
     * sondeo mudo no degrade una boleta ya ACEPTADA.
     */
    private function guardarEmitida(int $boletaId, array $documento, string $estadoSiNoDice = 'EMITIDA'): void
    {
        /*
         * El estado SUNAT viaja de dos formas según el endpoint, y ninguna es
         * la que documenta `facturacion/*.md` (`sunat_status` plano). Contra
         * el tenant real, `GET /boletas/{id}` lo anida en un objeto:
         *
         *   "sunat": {"estado":"enviado","codigo":null,"descripcion":null}
         *
         * Comprobado emitiendo una boleta real (B001-000067) contra beta: con
         * solo la lectura plana, `sunat_status` quedaba NULL en la base y el
         * estado nunca salía de EMITIDA por más que SUNAT resolviera —la
         * boleta se emitía bien pero el sistema jamás se enteraba de si SUNAT
         * la había aceptado o rechazado—. Se leen las dos formas; la anidada
         * gana porque es la que de verdad devuelve el servidor.
         */
        $sunat = is_array($documento['sunat'] ?? null) ? $documento['sunat'] : [];
        $sunatStatus = (string) (
            $sunat['estado'] ?? $documento['sunat_status'] ?? $documento['estado_sunat'] ?? ''
        );
        $sunatCode = $sunat['codigo'] ?? $documento['sunat_code'] ?? $documento['codigo_sunat'] ?? null;
        $sunatDescription = $sunat['descripcion'] ?? $documento['sunat_description'] ?? $documento['descripcion_sunat'] ?? null;

        /*
         * `COALESCE(?, columna)` y no `= ?` a secas: este método lo llaman
         * tanto la creación como el refresco, y una respuesta que no repita la
         * serie o el correlativo no debe borrar los que ya teníamos. Perder el
         * número de una boleta ya emitida es perder el hilo con SUNAT.
         */
        Db::run('
            UPDATE boletas_sunat
            SET estado = ?,
                documento_id = COALESCE(?, documento_id),
                serie = COALESCE(?, serie),
                correlativo = COALESCE(?, correlativo),
                numero_completo = COALESCE(?, numero_completo),
                sunat_status = ?,
                sunat_code = COALESCE(?, sunat_code),
                sunat_description = COALESCE(?, sunat_description),
                ultimo_error = NULL,
                ambiguo = 0,
                emitida_at = COALESCE(emitida_at, ?)
            WHERE boleta_id = ?
        ', [
            $sunatStatus !== '' ? $this->estadoDesde($sunatStatus) : $estadoSiNoDice,
            $documento['id'] ?? null,
            $documento['serie'] ?? null,
            $documento['correlativo'] ?? null,
            $this->numeroCompleto($documento),
            $sunatStatus !== '' ? $sunatStatus : null,
            $sunatCode,
            $sunatDescription !== null ? mb_substr((string) $sunatDescription, 0, 500) : null,
            self::ahora(),
            $boletaId,
        ]);
    }

    /** Anota el fallo y programa el siguiente intento. */
    private function guardarFallo(array $fila, string $error, bool $ambiguo): void
    {
        $intentos = (int) $fila['intentos'] + 1;

        Db::run('
            UPDATE boletas_sunat
            SET intentos = ?,
                ultimo_error = ?,
                ambiguo = ?,
                proximo_intento = ?
            WHERE boleta_id = ?
        ', [
            $intentos,
            mb_substr($error, 0, 500),
            // Una vez ambigua, sigue ambigua: el documento fantasma no
            // desaparece porque el siguiente intento falle de otra forma.
            ($ambiguo || (int) $fila['ambiguo'] === 1) ? 1 : 0,
            self::ahora($this->esperaMinutos($intentos)),
            $fila['boleta_id'],
        ]);
    }

    /**
     * La hora, siempre la de PHP.
     *
     * El sistema ya tiene un sitio donde el reloj de PHP y el de MySQL se
     * mezclan —el cálculo de los temporizadores— y es una fuente conocida de
     * rarezas. Aquí se escribe y se compara con el mismo reloj de punta a punta,
     * así que la programación de reintentos es coherente aunque el servidor de
     * base de datos vaya en otra zona horaria.
     */
    private static function ahora(int $masMinutos = 0): string
    {
        return date('Y-m-d H:i:s', strtotime("+$masMinutos minutes"));
    }

    /** El estado nuestro que corresponde al de SUNAT. */
    private function estadoDesde(string $sunatStatus): string
    {
        return match (strtolower($sunatStatus)) {
            'aceptado'             => 'ACEPTADA',
            'rechazado'            => 'RECHAZADA',
            'anulado'              => 'ANULADA',
            'anulacion_en_proceso' => 'ANULACION_EN_PROCESO',
            default                => 'EMITIDA',
        };
    }

    private function numeroCompleto(array $documento): ?string
    {
        if (!empty($documento['numero_completo'])) {
            return (string) $documento['numero_completo'];
        }

        if (!empty($documento['serie']) && isset($documento['correlativo'])) {
            return $documento['serie'] . '-' . $documento['correlativo'];
        }

        return null;
    }

    /** Backoff: 1, 2, 5, 15, 30 min y de ahí en adelante cada hora. */
    private function esperaMinutos(int $intentos): int
    {
        $escala = (array) config('facturacion.backoff_minutos', [1, 2, 5, 15, 30, 60]);
        $indice = min($intentos - 1, count($escala) - 1);

        return (int) ($escala[max(0, $indice)] ?? 60);
    }
}
