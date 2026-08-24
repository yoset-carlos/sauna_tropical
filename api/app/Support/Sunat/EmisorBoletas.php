<?php

declare(strict_types=1);

namespace App\Support\Sunat;

use App\Support\Db;
use Throwable;

/**
 * Orquesta la emisión electrónica de una boleta ya cobrada.
 *
 * ── Por qué esto corre FUERA de la transacción del checkout ────────────────
 *
 * El cobro y la emisión son dos hechos distintos. El cobro es local, atómico y
 * ya está decidido cuando el cajero pulsa el botón: el dinero entró, el ingreso
 * se cerró, el arqueo cuenta con él. La emisión depende de un tercero que puede
 * tardar, caerse o rechazar el documento.
 *
 * Meterla dentro de `DB::transaction()` haría dos daños a la vez: la caja se
 * quedaría bloqueada esperando a una API remota —con la fila de `ingresos`
 * bloqueada por el `FOR UPDATE`— y un fallo de SUNAT revertiría un cobro que
 * físicamente ya ocurrió. Por eso el checkout confirma primero y llama a esto
 * después.
 *
 * ── La regla de oro: no emitir dos veces ───────────────────────────────────
 *
 * Un comprobante duplicado no se borra: hay que anularlo con un resumen RC ante
 * SUNAT. Así que toda la clase gira alrededor de no crear el segundo:
 *
 *   1. Se «reclama» la fila con un UPDATE condicional. Solo quien consigue
 *      cambiar el estado a `enviando` puede llamar a la API. Si el cron y el
 *      checkout coinciden, uno de los dos se queda fuera.
 *   2. Un fallo se reintenta SOLO si es seguro que la API no llegó a crear
 *      nada: no hubo conexión, o respondió 5xx (su transacción revirtió).
 *   3. Si la petición salió y no sabemos qué pasó —un timeout de lectura— NO se
 *      reintenta a ciegas: se busca en la API si el documento existe
 *      (`conciliar()`), y si no se puede decidir, la boleta queda en `revisar`
 *      esperando a una persona.
 */
final class EmisorBoletas
{
    /** Estados desde los que es legítimo intentar una emisión. */
    private const REINTENTABLES = ['pendiente', 'error'];

    public function __construct(
        private readonly ClienteApi $api,
        private readonly ArmadorBoleta $armador,
    ) {}

    /** La facturación electrónica está activada y configurada. */
    public function habilitada(): bool
    {
        return $this->api->habilitado();
    }

    /**
     * Deja la boleta en cola. Se llama DENTRO de la transacción del checkout.
     *
     * Es lo único que el checkout escribe: así, pase lo que pase después
     * —incluso si el proceso muere justo al confirmar—, la boleta queda marcada
     * y el barrido del cron la recoge. Lo contrario (marcarla al emitir) dejaría
     * boletas sin comprobante y sin rastro de que les falta.
     */
    public function encolar(int $boletaId): void
    {
        Db::run("UPDATE boletas SET sunat_estado = 'pendiente' WHERE id = ? AND sunat_estado IS NULL", [$boletaId]);
    }

    /**
     * El cajero decidió cobrar SIN emitir comprobante.
     *
     * Se marca `omitido` y no se deja en NULL a propósito. NULL significa «esta
     * boleta es anterior a la facturación electrónica», y son cosas distintas:
     * una es historia, la otra es una decisión que alguien tomó hoy. Con el
     * estado puesto queda rastro, se ve en la pantalla de la boleta, y un
     * administrador puede emitirla después con `/boletas/sunat/reintentar` si
     * resulta que sí hacía falta.
     *
     * El barrido del cron NO lo toca: `omitido` no está en REINTENTABLES.
     */
    public function omitir(int $boletaId): void
    {
        Db::run("UPDATE boletas SET sunat_estado = 'omitido' WHERE id = ? AND sunat_estado IS NULL", [$boletaId]);
    }

    /**
     * Emite una boleta contra la API. Nunca lanza: el cobro ya está hecho.
     *
     * @return array<string, mixed> el estado SUNAT de la boleta tras el intento
     */
    public function emitir(int $boletaId): array
    {
        if (!$this->api->habilitado()) {
            return $this->estado($boletaId);
        }

        if (!$this->reclamar($boletaId)) {
            return $this->estado($boletaId);
        }

        $boleta = Db::one('SELECT * FROM boletas WHERE id = ?', [$boletaId]);

        if (!$boleta) {
            return [];
        }

        /*
         * Una boleta anulada en local nunca debió llegar aquí, pero puede pasar
         * si alguien anula el ingreso en los segundos que median entre el cobro
         * y el barrido. Emitirla sería crear un comprobante para revertirlo acto
         * seguido.
         */
        if (!empty($boleta['anulada'])) {
            $this->fallar($boletaId, 'error', 'La boleta se anuló antes de emitirse.');

            return $this->estado($boletaId);
        }

        try {
            $payload = $this->armador->armar($boleta);
        } catch (NoEmitible $e) {
            // Problema de datos: reintentarlo daría exactamente el mismo error.
            $this->fallar($boletaId, 'error', $e->getMessage());

            return $this->estado($boletaId);
        } catch (Throwable $e) {
            report($e);
            $this->fallar($boletaId, 'error', 'No se pudo preparar el comprobante: ' . $e->getMessage());

            return $this->estado($boletaId);
        }

        $respuesta = $this->api->crearBoleta($payload);

        if ($respuesta->ok) {
            $this->guardar($boletaId, $respuesta->datos);

            return $this->estado($boletaId);
        }

        return $this->tratarFallo($boletaId, $boleta, $payload, $respuesta);
    }

    /**
     * Barrido del cron: emite lo pendiente y refresca lo que sigue en vuelo.
     *
     * @return array{emitidas:int, refrescadas:int, fallidas:int, revisar:int, atascadas:int}
     */
    public function barrer(int $limite = 30): array
    {
        $resumen = ['emitidas' => 0, 'refrescadas' => 0, 'fallidas' => 0, 'revisar' => 0, 'atascadas' => 0];

        if (!$this->api->habilitado()) {
            return $resumen;
        }

        $maxIntentos = (int) config('facturacion.max_intentos', 8);

        $pendientes = Db::all("
            SELECT id FROM boletas
            WHERE sunat_id IS NULL
              AND anulada = 0
              AND sunat_estado IN ('pendiente', 'error')
              AND sunat_intentos < ?
            ORDER BY id
            LIMIT " . max(1, $limite), [$maxIntentos]);

        foreach ($pendientes as $fila) {
            $estado = $this->emitir((int) $fila['id']);

            // El comprobante existe o no existe; el estado SUNAT que tenga
            // después es asunto del refresco.
            $resumen[match (true) {
                !empty($estado['sunat_id'])                => 'emitidas',
                ($estado['sunat_estado'] ?? '') === 'revisar' => 'revisar',
                default                                    => 'fallidas',
            }]++;
        }

        /*
         * Las que ya están en SUNAT pero todavía no tienen veredicto. El envío
         * es asíncrono también del lado de la API, así que el `aceptado` llega
         * más tarde y solo se sabe preguntando.
         */
        $enVuelo = Db::all("
            SELECT id, sunat_id FROM boletas
            WHERE sunat_id IS NOT NULL
              AND sunat_estado IN ('pendiente', 'enviado')
            ORDER BY id
            LIMIT " . max(1, $limite));

        foreach ($enVuelo as $fila) {
            if ($this->refrescar((int) $fila['id'])) {
                $resumen['refrescadas']++;
            }
        }

        /*
         * Boletas que alguien reclamó y nunca soltó: el proceso murió entre el
         * UPDATE y la respuesta de la API. No se reintentan solas —puede que el
         * comprobante exista— pero tampoco pueden quedarse invisibles, porque
         * `reclamar()` no volverá a cogerlas nunca. Se cuentan para que el cron
         * las saque a la luz y una persona use `/boletas/sunat/reintentar`.
         */
        $resumen['atascadas'] = (int) Db::col("
            SELECT COUNT(*) FROM boletas
            WHERE sunat_estado = 'enviando'
              AND sunat_ultimo_intento_at < ?
        ", [date('Y-m-d H:i:s', time() - 600)]);

        return $resumen;
    }

    /**
     * Vuelve a preguntar a la API por una boleta ya emitida.
     *
     * No emite nada: solo actualiza el veredicto. Es lo que convierte un
     * `enviado` en `aceptado` sin arriesgar un duplicado.
     */
    public function refrescar(int $boletaId): bool
    {
        $boleta = Db::one('SELECT sunat_id FROM boletas WHERE id = ?', [$boletaId]);

        if (!$boleta || empty($boleta['sunat_id']) || !$this->api->habilitado()) {
            return false;
        }

        $respuesta = $this->api->consultarBoleta((int) $boleta['sunat_id']);

        if (!$respuesta->ok) {
            return false;
        }

        $this->guardar($boletaId, $respuesta->datos);

        return true;
    }

    /**
     * Intenta adoptar un comprobante que quizá ya exista, sin emitir nada.
     *
     * Es la salida del estado `revisar`. Sin esto, la única forma de sacar de
     * ahí una boleta sería volver a emitirla —y si el comprobante existía, eso
     * crea el duplicado que `revisar` estaba evitando—. Aquí solo se LEE.
     */
    public function conciliarPendiente(int $boletaId): bool
    {
        $boleta = Db::one('SELECT * FROM boletas WHERE id = ?', [$boletaId]);

        if (!$boleta || !empty($boleta['sunat_id']) || !$this->api->habilitado()) {
            return false;
        }

        try {
            $payload = $this->armador->armar($boleta);
        } catch (Throwable) {
            return false;
        }

        return $this->conciliar($boletaId, $boleta, $payload);
    }

    /** El estado SUNAT tal y como lo ve este sistema. */
    public function estado(int $boletaId): array
    {
        $fila = Db::one('
            SELECT id, sunat_id, sunat_serie, sunat_correlativo, sunat_numero, sunat_estado,
                   sunat_mensaje, sunat_hash, sunat_intentos, sunat_ultimo_intento_at, sunat_emitida_at
            FROM boletas WHERE id = ?
        ', [$boletaId]);

        return $fila ?? [];
    }

    /**
     * Toma posesión de la fila. Devuelve false si otro proceso se le adelantó.
     *
     * El `sunat_id IS NULL` es la guarda que de verdad importa: una boleta que
     * ya tiene comprobante no se vuelve a emitir jamás, esté en el estado que
     * esté.
     */
    private function reclamar(int $boletaId): bool
    {
        $marcadores = implode(',', array_fill(0, count(self::REINTENTABLES), '?'));

        $filas = Db::run("
            UPDATE boletas
            SET sunat_estado = 'enviando',
                sunat_intentos = sunat_intentos + 1,
                sunat_ultimo_intento_at = CURRENT_TIMESTAMP
            WHERE id = ?
              AND sunat_id IS NULL
              AND sunat_estado IN ($marcadores)
        ", [$boletaId, ...self::REINTENTABLES]);

        return $filas === 1;
    }

    /**
     * Decide qué hacer con un fallo, que es donde está todo el riesgo.
     */
    private function tratarFallo(int $boletaId, array $boleta, array $payload, RespuestaApi $respuesta): array
    {
        $detalle = $respuesta->detalle();

        /*
         * La petición salió y no sabemos si llegó a crear el comprobante. Antes
         * de reintentar hay que mirar: un duplicado en SUNAT cuesta mucho más
         * que una boleta que espera.
         */
        if ($this->esIncierto($respuesta)) {
            if ($this->conciliar($boletaId, $boleta, $payload)) {
                return $this->estado($boletaId);
            }

            $this->fallar($boletaId, 'revisar',
                'La API no respondió a tiempo y no se pudo confirmar si el comprobante se creó. '
                . 'Revísalo en el panel de facturación antes de reintentar. Detalle: ' . $detalle);

            return $this->estado($boletaId);
        }

        /*
         * `sunat_intentos` YA viene incrementado: lo subió `reclamar()` antes de
         * releer la fila. Sumarle uno aquí gastaría un intento de más y la
         * boleta se rendiría antes de lo configurado.
         */
        $agotado = (int) ($boleta['sunat_intentos'] ?? 0) >= (int) config('facturacion.max_intentos', 8);

        // Reintentable y con intentos por delante: vuelve a la cola.
        $estado = ($respuesta->reintentable && !$agotado) ? 'pendiente' : 'error';

        $this->fallar($boletaId, $estado, $detalle);

        return $this->estado($boletaId);
    }

    /**
     * ¿El fallo deja en duda si la API creó el comprobante?
     *
     * Un «no se pudo conectar» o un «no resuelve el DNS» son seguros: la
     * petición no llegó. Un timeout de lectura no lo es: salió, y lo que no
     * llegó fue la respuesta.
     */
    private function esIncierto(RespuestaApi $respuesta): bool
    {
        if ($respuesta->http !== 0) {
            return false;                                  // hubo respuesta HTTP
        }

        $mensaje = mb_strtolower($respuesta->mensaje);

        foreach (['timed out', 'timeout', 'tiempo de espera'] as $senal) {
            if (str_contains($mensaje, $senal)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Busca en la API un comprobante que se corresponda con esta boleta.
     *
     * Se filtra por la fecha de emisión del payload y se exige que coincidan
     * tres cosas: el importe, el documento del cliente y el momento de creación.
     *
     * La ventana de tiempo se mide contra AHORA, no contra `boletas.created_at`.
     * Y es deliberado: `created_at` es una marca de MySQL sin zona horaria,
     * mientras que la API devuelve ISO-8601 con desplazamiento. Compararlas
     * directamente restaría cinco horas de más —las de Lima frente a UTC— y la
     * conciliación no encontraría nunca nada. Como esto solo se ejecuta en el
     * mismo instante del intento fallido, «ahora» es la referencia correcta y
     * además es absoluta.
     */
    private function conciliar(int $boletaId, array $boleta, array $payload): bool
    {
        $respuesta = $this->api->buscarBoletas((string) $payload['fecha_emision']);

        if (!$respuesta->ok) {
            return false;
        }

        $total = round((float) $boleta['total'], 2);
        $documento = (string) $payload['cliente']['num_doc'];
        $ahora = time();

        $candidatas = $respuesta->datos['datos'] ?? [];

        foreach (is_array($candidatas) ? $candidatas : [] as $candidata) {
            if (!is_array($candidata)) {
                continue;
            }

            $importe = round((float) ($candidata['totales']['total'] ?? $candidata['mto_imp_venta'] ?? 0), 2);

            if (abs($importe - $total) >= 0.005) {
                continue;
            }

            // El documento del cliente descarta el cobro de la mesa de al lado
            // que casualmente sumó lo mismo. No es infalible —los consumidores
            // finales comparten «-»— pero suma a las otras dos condiciones.
            $suyo = (string) ($candidata['cliente']['num_doc'] ?? $candidata['client_num_doc'] ?? '');
            if ($suyo !== '' && $suyo !== $documento) {
                continue;
            }

            $creada = strtotime((string) ($candidata['creado_en'] ?? ''));

            // Diez minutos, contra el reloj de este servidor: cubre el desfase
            // entre las dos máquinas y el tiempo que estuvo colgada la petición.
            if ($creada === false || abs($creada - $ahora) > 600) {
                continue;
            }

            $this->guardar($boletaId, $candidata);

            return true;
        }

        return false;
    }

    /** Vuelca la respuesta de la API en las columnas `sunat_*`. */
    private function guardar(int $boletaId, array $datos): void
    {
        $sunat = is_array($datos['sunat'] ?? null) ? $datos['sunat'] : [];

        $estado = (string) ($sunat['estado'] ?? $datos['sunat_status'] ?? 'enviado');
        $mensaje = trim(implode(' ', array_filter([
            $sunat['codigo'] ?? null,
            $sunat['descripcion'] ?? null,
        ])));

        Db::run('
            UPDATE boletas
            SET sunat_id = ?,
                sunat_serie = ?,
                sunat_correlativo = ?,
                sunat_numero = ?,
                sunat_estado = ?,
                sunat_mensaje = ?,
                sunat_hash = ?,
                sunat_emitida_at = COALESCE(sunat_emitida_at, CURRENT_TIMESTAMP)
            WHERE id = ?
        ', [
            isset($datos['id']) ? (int) $datos['id'] : null,
            $this->recortar($datos['serie'] ?? null, 4),
            $this->recortar($datos['correlativo'] ?? null, 20),
            $this->recortar($datos['numero_completo'] ?? null, 40),
            $this->recortar($estado, 30),
            $mensaje !== '' ? $mensaje : null,
            $this->recortar($sunat['hash_cpe'] ?? null, 200),
            $boletaId,
        ]);
    }

    /**
     * Registra el fallo y libera la fila.
     *
     * MySQL no está en modo estricto: lo que no cabe se trunca en silencio (ver
     * CLAUDE.md). Los mensajes de la API pueden ser largos, así que se recortan
     * aquí, donde se ve, y no en la base, donde no.
     */
    private function fallar(int $boletaId, string $estado, string $mensaje): void
    {
        Db::run('UPDATE boletas SET sunat_estado = ?, sunat_mensaje = ? WHERE id = ?', [
            $estado,
            mb_substr($mensaje, 0, 2000),
            $boletaId,
        ]);
    }

    private function recortar(mixed $valor, int $largo): ?string
    {
        if ($valor === null || $valor === '') {
            return null;
        }

        return mb_substr((string) $valor, 0, $largo);
    }
}
