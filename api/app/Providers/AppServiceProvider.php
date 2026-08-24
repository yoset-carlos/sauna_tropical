<?php

declare(strict_types=1);

namespace App\Providers;

use App\Auth\JwtGuard;
use App\Support\Sunat\Ajustes;
use App\Support\Sunat\ClienteApi;
use App\Support\Sunat\EmisorBoletas;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\ServiceProvider;
use RuntimeException;

class AppServiceProvider extends ServiceProvider
{
    /** Zona horaria de la que depende todo el dominio. */
    private const ZONA_ESPERADA = 'America/Lima';

    public function register(): void
    {
        $this->configuracionDeFacturacionDesdeLaBase();
    }

    /**
     * Deja que la configuración guardada en `facturacion_config` pise a la del
     * `.env`, justo antes de que alguien vaya a usar la API de facturación.
     *
     * Aquí y no en `boot()` a propósito: una consulta en cada arranque se
     * pagaría también en `GET /timers/*`, que el frontend llama en bucle y es el
     * endpoint más solicitado del sistema. Enganchado a la resolución de estas
     * dos clases, la consulta ocurre en un cobro, en el panel y en el cron
     * `sunat:emitir` — y en ningún otro sitio.
     *
     * `Ajustes::aplicar()` se protege sola si no hay tabla ni base.
     */
    private function configuracionDeFacturacionDesdeLaBase(): void
    {
        $this->app->resolving(ClienteApi::class, static fn () => Ajustes::aplicar());
        $this->app->resolving(EmisorBoletas::class, static fn () => Ajustes::aplicar());
    }

    public function boot(): void
    {
        $this->verificarZonaHoraria();
        $this->verificarSecretoEnEntorno();
        $this->registrarGuardJwt();
    }

    /** Registra el driver `jwt` que usa el guard `api` de config/auth.php. */
    private function registrarGuardJwt(): void
    {
        Auth::extend('jwt', fn ($app, $name, array $config) => new JwtGuard(
            Auth::createUserProvider($config['provider']),
            $app['request']
        ));
    }

    /**
     * Aborta si la zona horaria efectiva no es la esperada.
     *
     * Con UTC la aplicación arranca sin quejarse y todo *parece* funcionar: los
     * temporizadores de sauna terminan 5 horas tarde, las ventanas de 24 h de los
     * listados se desplazan y `meta.timestamp` cambia de valor. Fallar en el
     * arranque es infinitamente preferible a operar desfasado sin saberlo.
     */
    private function verificarZonaHoraria(): void
    {
        $actual = date_default_timezone_get();
        if ($actual === self::ZONA_ESPERADA) {
            return;
        }

        throw new RuntimeException(sprintf(
            'FATAL: la zona horaria de PHP es "%s" y se esperaba "%s". '
            . 'Revisa APP_TIMEZONE en .env y config/app.php. '
            . 'Con la zona equivocada los temporizadores terminan 5 horas tarde.',
            $actual,
            self::ZONA_ESPERADA
        ));
    }

    /**
     * Aborta si `$_ENV` está vacío en una petición HTTP.
     *
     * ── OJO: esta guarda cambió de motivo en la fase 12 ──────────────────────
     *
     * Nació para proteger al puente legacy, que leía `$_ENV` directamente. Al
     * retirar el puente comprobaba `is_file(legacy/front.php)` y, al no
     * encontrarlo, se desactivaba sola con el comentario «el código nuevo ya no
     * depende de $_ENV».
     *
     * Eso **dejó de ser cierto en la fase A11**. `App\Utils\JWT` —la clase del
     * legacy que se conservó a propósito para que los tokens sigan siendo
     * compatibles— lee el secreto así:
     *
     *     return $_ENV['JWT_SECRET'] ?? 'default_secret';
     *
     * y hoy la usan `AuthController` (acuña), `JwtGuard` (valida) y
     * `SolicitudAjusteController`. Si `$_ENV` llega vacío, la API firma y valida
     * con `'default_secret'` sin quejarse: los tokens en circulación dejan de
     * valer y **todo el mundo se desconecta**, que es justo el desastre que esta
     * guarda existe para evitar.
     *
     * Por eso ya no depende de que exista el puente: se comprueba siempre.
     *
     * `DB_DATABASE` sale de la comprobación porque la base sí va por `config()`,
     * que sobrevive al cacheo. El secreto no.
     *
     * Las dos formas conocidas de llegar aquí, y la segunda ya ocurrió:
     *   1. `LoadEnvironmentVariables` no lee el `.env` si existe
     *      `bootstrap/cache/config.php`.
     *   2. Sin `Env::disablePutenv()`, el adaptador putenv de phpdotenv filtra
     *      variables entre hilos y el repositorio inmutable se salta `$_ENV`.
     *      Solo pasa con peticiones concurrentes (ver bootstrap/app.php).
     */
    private function verificarSecretoEnEntorno(): void
    {
        // En consola no aplica: las variables del shell llegan a $_SERVER pero no
        // a $_ENV, lo que daría un falso positivo en cada `artisan`.
        if ($this->app->runningInConsole()) {
            return;
        }

        if (!empty($_ENV['JWT_SECRET'])) {
            return;
        }

        throw new RuntimeException(
            'FATAL: $_ENV no tiene JWT_SECRET. `App\Utils\JWT` lo lee directamente '
            . 'para firmar y validar tokens, así que la API estaría usando '
            . '"default_secret" y desconectaría a todos los usuarios. Dos causas '
            . 'conocidas: (1) hay configuración cacheada — ejecuta '
            . '`php artisan config:clear`; (2) falta `Env::disablePutenv()` en '
            . 'bootstrap/app.php, que solo se manifiesta con peticiones concurrentes.'
        );
    }
}
