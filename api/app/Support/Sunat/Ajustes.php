<?php

declare(strict_types=1);

namespace App\Support\Sunat;

use App\Support\Db;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Schema;
use Throwable;

/*
 * VIVE EN App\Support, NO en App\Services. Ver `app/Support/README.md`.
 */

/**
 * Funde la configuración guardada en la base sobre la del `.env`.
 *
 * ── Por qué así y no leyendo la tabla en cada sitio ──────────────────────────
 *
 * Hay diecisiete lecturas de `config('facturacion.*')` repartidas por
 * `ClienteApi`, `EmisorBoletas`, `ArmadorBoleta` y `BoletasController`.
 * Cambiarlas todas por un objeto de ajustes habría sido diecisiete
 * oportunidades de equivocarse en el código que emite comprobantes fiscales, y
 * habría roto de paso las dieciséis pruebas que fijan la configuración con
 * `config([...])`.
 *
 * En vez de eso, esto sobreescribe el repositorio de configuración una vez, y
 * todo lo demás sigue leyendo `config()` sin enterarse.
 *
 * ── Cuándo se aplica ─────────────────────────────────────────────────────────
 *
 * Al resolver `ClienteApi` o `EmisorBoletas` del contenedor, no en el arranque:
 * ver `AppServiceProvider::register()`. Una consulta en cada petición saldría
 * carísima en `GET /timers/*`, que el frontend llama en bucle y no tiene nada
 * que ver con la facturación.
 *
 * ── Vacío significa «lo que diga el .env» ────────────────────────────────────
 *
 * Una columna a NULL no sobreescribe nada. Eso es lo que hace que la migración
 * no cambie el comportamiento de nadie hasta que alguien guarde, que vaciar la
 * fila devuelva el sistema al `.env`, y que un despliegue sin la tabla —la QA
 * del harness, SQLite en las pruebas— funcione igual que siempre.
 */
final class Ajustes
{
    /** Una vez por petición. La fila no puede cambiar a media petición. */
    private static bool $aplicados = false;

    /** Columna de la tabla → clave de `config/facturacion.php`. */
    private const TEXTOS = [
        'url'         => 'facturacion.url',
        'api_key'     => 'facturacion.api_key',
        'serie'       => 'facturacion.serie',
        'formato_pdf' => 'facturacion.formato_pdf',
    ];

    private const ENTEROS = [
        'timeout'     => 'facturacion.timeout',
        'timeout_pdf' => 'facturacion.timeout_pdf',
    ];

    public static function aplicar(): void
    {
        if (self::$aplicados) {
            return;
        }

        self::$aplicados = true;

        $fila = self::fila();

        if ($fila === null) {
            return;
        }

        foreach (self::TEXTOS as $columna => $clave) {
            $valor = trim((string) ($fila[$columna] ?? ''));

            if ($valor !== '') {
                // La URL se guarda sin barra final, igual que hace
                // `config/facturacion.php` con la del entorno.
                config([$clave => $clave === 'facturacion.url' ? rtrim($valor, '/') : $valor]);
            }
        }

        foreach (self::ENTEROS as $columna => $clave) {
            if (($fila[$columna] ?? null) !== null) {
                config([$clave => (int) $fila[$columna]]);
            }
        }

        if (($fila['habilitado'] ?? null) !== null) {
            config(['facturacion.habilitado' => (bool) $fila['habilitado']]);
        }

        $secreto = self::descifrarSecreto($fila['api_secret_cifrado'] ?? null);

        if ($secreto !== null) {
            config(['facturacion.api_secret' => $secreto]);
        }
    }

    /**
     * La fila cruda, o null si no hay tabla ni base.
     *
     * Pública porque el panel de administración necesita los valores TAL Y COMO
     * están guardados —para distinguir lo que manda la base de lo que sigue
     * viniendo del `.env`—, y no los ya fundidos en `config()`.
     */
    public static function fila(): ?array
    {
        try {
            if (!Schema::hasTable('facturacion_config')) {
                return null;
            }

            return Db::one('SELECT * FROM facturacion_config WHERE id = 1');
        } catch (Throwable $e) {
            // Sin base de datos la aplicación tiene que seguir arrancando: la
            // facturación es un añadido, no un requisito para cobrar.
            report($e);

            return null;
        }
    }

    /**
     * Descifra el secreto guardado.
     *
     * Devuelve null —y por tanto se sigue usando el del `.env`— si no hay nada
     * guardado o si el descifrado falla. Lo segundo pasa cuando cambia la
     * `APP_KEY`: el secreto es irrecuperable y hay que volver a introducirlo,
     * que es justo lo que el panel enseña cuando `secretoIlegible()` es cierto.
     */
    public static function descifrarSecreto(?string $cifrado): ?string
    {
        if ($cifrado === null || $cifrado === '') {
            return null;
        }

        try {
            $claro = Crypt::decryptString($cifrado);
        } catch (Throwable $e) {
            report($e);

            return null;
        }

        return $claro !== '' ? $claro : null;
    }

    /** Hay un secreto guardado pero no se puede leer. */
    public static function secretoIlegible(?array $fila): bool
    {
        $cifrado = $fila['api_secret_cifrado'] ?? null;

        return !empty($cifrado) && self::descifrarSecreto($cifrado) === null;
    }

    /**
     * Olvida lo aplicado.
     *
     * La usa el panel después de guardar —para que la comprobación de conexión
     * de esa misma petición trabaje con lo recién escrito— y las pruebas entre
     * casos.
     */
    public static function olvidar(): void
    {
        self::$aplicados = false;
    }
}
