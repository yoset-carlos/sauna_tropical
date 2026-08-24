<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Support\Actor;
use App\Support\Db;
use App\Support\Legacy;
use App\Support\Sunat\Ajustes;
use App\Support\Sunat\ClienteApi;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Throwable;

/**
 * El apartado de facturación electrónica de Administración.
 *
 * Aquí se ponen la Base URL, la API Key y el API Secret, se comprueba contra
 * qué emisor se va a emitir, y se enciende o apaga la emisión.
 *
 * ── LAS DOS REGLAS QUE NO SE NEGOCIAN ────────────────────────────────────────
 *
 * 1. **El `api_secret` no sale del servidor.** Ni siquiera hacia este panel.
 *    `GET /facturacion/config` devuelve `tiene_secreto: true` y nada más. Es la
 *    misma regla por la que el PDF del comprobante se descarga por este backend
 *    en vez de darle la URL de la API al navegador. La propia API de
 *    facturación hace lo mismo: guarda el secreto como hash y no lo enseña dos
 *    veces (`23-Credenciales.md`).
 *
 * 2. **Encender la emisión exige una prueba correcta hecha AQUÍ.** No un
 *    booleano que manda el navegador: `guardar()` vuelve a llamar a
 *    `GET /empresa` con las credenciales que se están guardando y se niega si
 *    falla. Encender contra el emisor equivocado significa emitir comprobantes
 *    sin validez fiscal a nombre de otra empresa, y un comprobante ante SUNAT no
 *    se borra.
 *
 * El rol lo exigen las rutas (`RequiereRol:ADMINISTRADOR`).
 */
class FacturacionConfigController extends Controller
{
    /** Formatos que admite la API para el PDF. Misma lista que `sunatPdf()`. */
    private const FORMATOS = ['a4', 'a5', 'ticket-80', 'ticket-58'];

    /**
     * GET /facturacion/config
     *
     * Devuelve además el ORIGEN de cada valor. Sin eso, un administrador que ve
     * una URL en pantalla no puede saber si es la que él guardó o la que sigue
     * viniendo del `.env`, y son cosas distintas el día que algo no cuadra.
     */
    public function ver(): JsonResponse
    {
        $fila = Ajustes::fila();

        if ($fila === null) {
            throw ApiException::make(
                'La tabla de configuración no existe. Ejecuta `php artisan migrate` en el servidor.',
                409
            );
        }

        Ajustes::aplicar();

        return Legacy::success([
            'url'         => (string) config('facturacion.url'),
            'api_key'     => $this->enmascarar((string) config('facturacion.api_key')),
            'serie'       => (string) config('facturacion.serie'),
            'formato_pdf' => (string) config('facturacion.formato_pdf'),
            'habilitado'  => (bool) config('facturacion.habilitado'),
            'timeout'     => (int) config('facturacion.timeout'),
            'timeout_pdf' => (int) config('facturacion.timeout_pdf'),

            'tiene_secreto'     => !empty(config('facturacion.api_secret')),
            'secreto_ilegible'  => Ajustes::secretoIlegible($fila),

            // De dónde sale lo que se está usando: 'base' o 'env'.
            'origen' => [
                'url'         => $this->origen($fila, 'url'),
                'api_key'     => $this->origen($fila, 'api_key'),
                'api_secret'  => $this->origen($fila, 'api_secret_cifrado'),
                'serie'       => $this->origen($fila, 'serie'),
                'formato_pdf' => $this->origen($fila, 'formato_pdf'),
                'habilitado'  => $this->origen($fila, 'habilitado'),
            ],

            'ultima_prueba' => $fila['probado_at'] === null ? null : [
                'fecha'        => $fila['probado_at'],
                'ruc'          => $fila['probado_ruc'],
                'razon_social' => $fila['probado_razon_social'],
                'entorno'      => $fila['probado_entorno'],
            ],

            // Con qué RUC se compara el del emisor. Sale de `configuracion`,
            // que es lo que el ticket imprime.
            'ruc_empresa' => $this->rucDeLaEmpresa(),
        ]);
    }

    /**
     * POST /facturacion/probar
     *
     * Prueba sin guardar nada. Si el cuerpo trae credenciales, se prueban esas;
     * si no, las que ya estén en uso. Así se puede comprobar unas nuevas antes
     * de comprometerse con ellas.
     */
    public function probar(Request $request): JsonResponse
    {
        $input = $this->cuerpo($request);

        return Legacy::success($this->comprobarEmisor(
            url: isset($input['url']) ? $this->validarUrl((string) $input['url']) : null,
            apiKey: isset($input['api_key']) ? trim((string) $input['api_key']) : null,
            apiSecret: isset($input['api_secret']) ? trim((string) $input['api_secret']) : null,
        ));
    }

    /**
     * POST /facturacion/config
     *
     * Un cuerpo parcial actualiza solo lo que trae. El `api_secret` vacío o
     * ausente NO borra el guardado: el campo del panel llega vacío siempre que
     * no se quiera cambiar, y borrarlo por omisión dejaría la caja sin emitir
     * al primer despiste.
     */
    public function guardar(Request $request): JsonResponse
    {
        $fila = Ajustes::fila();

        if ($fila === null) {
            throw ApiException::make(
                'La tabla de configuración no existe. Ejecuta `php artisan migrate` en el servidor.',
                409
            );
        }

        $input = $this->cuerpo($request);
        $cambios = [];

        if (array_key_exists('url', $input)) {
            $cambios['url'] = $this->validarUrl((string) $input['url']);
        }

        if (array_key_exists('api_key', $input)) {
            $clave = trim((string) $input['api_key']);

            if ($clave === '') {
                throw ApiException::make('La API Key no puede quedar vacía.', 422);
            }

            $cambios['api_key'] = $clave;
        }

        // Vacío = no tocar. Ver la cabecera del método.
        $secretoNuevo = trim((string) ($input['api_secret'] ?? ''));

        if ($secretoNuevo !== '') {
            $cambios['api_secret_cifrado'] = Crypt::encryptString($secretoNuevo);
        }

        if (array_key_exists('serie', $input)) {
            $cambios['serie'] = $this->validarSerie((string) $input['serie']);
        }

        if (array_key_exists('formato_pdf', $input)) {
            $formato = trim((string) $input['formato_pdf']);

            if (!in_array($formato, self::FORMATOS, true)) {
                throw ApiException::make(
                    'Formato de PDF no válido. Usa uno de: ' . implode(', ', self::FORMATOS) . '.',
                    422
                );
            }

            $cambios['formato_pdf'] = $formato;
        }

        if (array_key_exists('timeout', $input)) {
            $cambios['timeout'] = $this->validarSegundos((int) $input['timeout'], 3, 60, 'del cobro');
        }

        if (array_key_exists('timeout_pdf', $input)) {
            $cambios['timeout_pdf'] = $this->validarSegundos((int) $input['timeout_pdf'], 5, 120, 'del PDF');
        }

        $enciende = array_key_exists('habilitado', $input) && (bool) $input['habilitado'];
        $prueba = null;

        if ($enciende) {
            /*
             * La guarda. Se prueba con lo que va a quedar guardado —lo que llega
             * fundido con lo que ya había—, no con lo que hay en uso ahora
             * mismo: si no, cambiar las credenciales y encender en el mismo
             * gesto probaría las viejas.
             */
            $prueba = $this->comprobarEmisor(
                url: $cambios['url'] ?? null,
                apiKey: $cambios['api_key'] ?? null,
                apiSecret: $secretoNuevo !== '' ? $secretoNuevo : null,
            );

            if (!$prueba['ok']) {
                throw ApiException::make(
                    'No se puede activar la emisión: ' . $prueba['mensaje'],
                    422
                );
            }

            if ($prueba['avisos'] !== [] && !($input['confirmar'] ?? false)) {
                throw ApiException::make(
                    'La conexión funciona, pero hay avisos que confirmar: '
                    . implode(' ', $prueba['avisos']),
                    409
                );
            }

            $cambios['probado_at'] = date('Y-m-d H:i:s');
            $cambios['probado_ruc'] = $prueba['ruc'];
            $cambios['probado_razon_social'] = $prueba['razon_social'];
            $cambios['probado_entorno'] = $prueba['entorno'];
        }

        if (array_key_exists('habilitado', $input)) {
            $cambios['habilitado'] = $enciende ? 1 : 0;
        }

        if ($cambios === []) {
            throw ApiException::make('No hay nada que guardar.', 422);
        }

        $cambios['actualizado_por'] = Actor::autenticado();

        $columnas = implode(', ', array_map(static fn (string $c): string => "$c = ?", array_keys($cambios)));

        try {
            Db::run("UPDATE facturacion_config SET $columnas WHERE id = 1", array_values($cambios));
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al guardar la configuración', 500, $e->getMessage());
        }

        // Lo recién guardado tiene que mandar ya en esta misma respuesta.
        Ajustes::olvidar();

        return Legacy::success([
            'message' => 'Configuración guardada',
            'prueba'  => $prueba,
        ]);
    }

    /**
     * GET /facturacion/diagnostico — cómo va la emisión.
     *
     * Junta lo local (la cola de este sistema) con lo remoto (el circuit breaker
     * de SUNAT y el consumo del plan). Las dos consultas remotas se hacen por
     * separado y un fallo en una no tumba la otra: si la API no responde, eso ES
     * el diagnóstico.
     */
    public function diagnostico(): JsonResponse
    {
        $cola = [];

        try {
            foreach (Db::all("
                SELECT COALESCE(sunat_estado, 'sin_estado') AS estado, COUNT(*) AS total
                FROM boletas
                WHERE anulada = 0
                GROUP BY sunat_estado
            ") as $fila) {
                $cola[(string) $fila['estado']] = (int) $fila['total'];
            }
        } catch (Throwable) {
            // Sin las columnas `sunat_*` no hay cola que contar. Ver
            // `BoletasController::sunatListado()`.
            $cola = [];
        }

        $cliente = app(ClienteApi::class);

        return Legacy::success([
            'habilitada' => (bool) config('facturacion.habilitado'),
            'cola'       => $cola,
            'sunat'      => $this->remoto(static function () use ($cliente): ?array {
                $r = $cliente->estadoSunat();

                // `/sunat/estado` cuelga la carga de `sunat`, no de `datos`;
                // `interpretar()` la deja tal cual bajo esa clave.
                return $r->ok ? ($r->datos['sunat'] ?? $r->datos) : null;
            }),
            'plan' => $this->remoto(function () use ($cliente): ?array {
                $r = $cliente->usoPlan();

                return $r->ok ? $this->normalizarPlan($r->datos) : null;
            }),
        ]);
    }

    // ─────────────────────────── Piezas internas ───────────────────────────

    /**
     * Aplana el consumo del plan a una sola forma.
     *
     * MEDIDO el 2026-08-21: la API **no** responde lo que documenta
     * `01-Configuracion.md` (`documentos_usados`, `limite_mensual`,
     * `porcentaje`, `resetea_en`). Lo que llega de verdad es
     * `{plan: {slug,…}, usage: {documents_month: {current, limit, unlimited}, …}}`.
     *
     * Se admiten las dos: la documentada por si algún día es cierta, y la real
     * porque es la que hay. Lo que la pantalla recibe no depende de cuál sea.
     */
    private function normalizarPlan(array $datos): array
    {
        $mes = $datos['usage']['documents_month'] ?? [];

        return [
            'plan'              => (string) ($datos['plan']['slug'] ?? $datos['plan'] ?? ''),
            'documentos_usados' => (int) ($mes['current'] ?? $datos['documentos_usados'] ?? 0),
            'limite_mensual'    => isset($mes['limit']) || isset($datos['limite_mensual'])
                ? (int) ($mes['limit'] ?? $datos['limite_mensual'])
                : null,
            'ilimitado'         => (bool) ($mes['unlimited'] ?? false),
            'resetea_en'        => isset($datos['resetea_en']) ? (string) $datos['resetea_en'] : null,
        ];
    }

    /**
     * Llama a `GET /empresa` y traduce la respuesta a algo que la pantalla pueda
     * pintar, avisos incluidos.
     *
     * Los parámetros a null significan «usa lo que ya está configurado». Cuando
     * vienen, se aplican SOLO durante esta comprobación: `config()` es de la
     * petición, no se guarda nada.
     */
    private function comprobarEmisor(?string $url, ?string $apiKey, ?string $apiSecret): array
    {
        Ajustes::aplicar();

        if ($url !== null) {
            config(['facturacion.url' => $url]);
        }
        if ($apiKey !== null && $apiKey !== '') {
            config(['facturacion.api_key' => $apiKey]);
        }
        if ($apiSecret !== null && $apiSecret !== '') {
            config(['facturacion.api_secret' => $apiSecret]);
        }

        if (empty(config('facturacion.api_key')) || empty(config('facturacion.api_secret'))) {
            return [
                'ok'      => false,
                'mensaje' => 'Faltan la API Key o el API Secret.',
                'avisos'  => [],
            ];
        }

        $respuesta = app(ClienteApi::class)->consultarEmpresa();

        if (!$respuesta->ok) {
            return [
                'ok'      => false,
                'mensaje' => $respuesta->detalle(),
                'avisos'  => [],
            ];
        }

        $datos = $respuesta->datos;
        $ruc = isset($datos['ruc']) ? (string) $datos['ruc'] : '';
        $entorno = isset($datos['entorno']) ? (string) $datos['entorno'] : '';
        $rucEmpresa = $this->rucDeLaEmpresa();

        $avisos = [];

        if ($entorno !== 'production') {
            $avisos[] = "El emisor está en entorno «{$entorno}»: los comprobantes que emita NO tienen validez fiscal.";
        }

        if ($rucEmpresa !== '' && $ruc !== '' && $ruc !== $rucEmpresa) {
            $avisos[] = "El RUC del emisor ({$ruc}) no es el de la empresa ({$rucEmpresa}): las boletas saldrían a nombre de otro.";
        }

        if (($datos['is_active'] ?? true) === false) {
            $avisos[] = 'La cuenta de la API figura como inactiva.';
        }

        return [
            'ok'           => true,
            'mensaje'      => 'Conexión correcta.',
            'ruc'          => $ruc,
            'razon_social' => isset($datos['razon_social']) ? (string) $datos['razon_social'] : '',
            'entorno'      => $entorno,
            'plan'         => isset($datos['plan']) ? (string) $datos['plan'] : '',
            'avisos'       => $avisos,
        ];
    }

    /** El RUC que imprime el ticket, de la tabla `configuracion`. */
    private function rucDeLaEmpresa(): string
    {
        try {
            return trim((string) (Db::one(
                "SELECT valor FROM configuracion WHERE codigo = 'EMPRESA_RUC'"
            )['valor'] ?? ''));
        } catch (Throwable) {
            return '';
        }
    }

    /**
     * Enmascara la API Key dejando los cuatro últimos.
     *
     * La documentación de la API dice que la key es pública y se puede ver
     * (`23-Credenciales.md`), pero enseñarla entera en una pantalla que alguien
     * puede tener abierta no aporta nada: con los cuatro últimos se distingue
     * una credencial de otra, que es para lo que se mira.
     */
    private function enmascarar(string $clave): string
    {
        if ($clave === '') {
            return '';
        }

        return str_repeat('•', 20) . substr($clave, -4);
    }

    /** 'base' si la columna tiene valor, 'env' si manda el entorno. */
    private function origen(array $fila, string $columna): string
    {
        $valor = $fila[$columna] ?? null;

        return $valor === null || $valor === '' ? 'env' : 'base';
    }

    private function validarUrl(string $url): string
    {
        $url = rtrim(trim($url), '/');

        if (!filter_var($url, FILTER_VALIDATE_URL) || !str_starts_with($url, 'https://')) {
            throw ApiException::make('La Base URL tiene que ser una dirección https válida.', 422);
        }

        return $url;
    }

    /** `B` + 3 dígitos, o 4 dígitos. Lo exige la API (ver `05-Boletas.md`). */
    private function validarSerie(string $serie): string
    {
        $serie = strtoupper(trim($serie));

        if (!preg_match('/^(B\d{3}|\d{4})$/', $serie)) {
            throw ApiException::make(
                'La serie de una boleta tiene que ser «B» y tres dígitos (B001) o cuatro dígitos.',
                422
            );
        }

        return $serie;
    }

    private function validarSegundos(int $valor, int $min, int $max, string $cual): int
    {
        if ($valor < $min || $valor > $max) {
            throw ApiException::make("El margen $cual tiene que estar entre $min y $max segundos.", 422);
        }

        return $valor;
    }

    /** Una consulta remota que no puede tumbar el diagnóstico entero. */
    private function remoto(callable $consulta): ?array
    {
        try {
            return $consulta();
        } catch (Throwable $e) {
            report($e);

            return null;
        }
    }

    /** @return array<string, mixed> */
    private function cuerpo(Request $request): array
    {
        $input = json_decode($request->getContent(), true);

        return is_array($input) ? $input : [];
    }
}
