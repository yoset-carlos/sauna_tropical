<?php

use App\Exceptions\ApiException;
use App\Support\Legacy;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Support\Env;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/*
 * OBLIGATORIO. Sin esto la API falla con 500 bajo peticiones concurrentes.
 *
 * Laravel añade `PutenvAdapter` a los adaptadores de phpdotenv; el legacy, que
 * usa `Dotenv::createImmutable()` a secas, no lo hace. La diferencia importa en
 * SAPIs con hilos (Apache mpm_winnt): `putenv()` escribe en el entorno del
 * PROCESO, compartido por todos los hilos. Entonces, a mitad de la petición del
 * hilo B, el repositorio inmutable pregunta «¿ya existe DB_DATABASE?», el
 * adaptador putenv responde que sí —lo puso el hilo A— y phpdotenv se salta la
 * escritura en `$_ENV`. El hilo B se queda con `$_ENV` vacío.
 *
 * Para el puente legacy eso es grave: lee `$_ENV` directamente, así que se
 * conectaría con root/'' y firmaría los tokens con 'default_secret'. Hoy no pasa
 * porque el guardián de AppServiceProvider lo detiene con un 500 ruidoso.
 *
 * Se reproduce con 20 peticiones a /health: en serie salen 20 doscientos; en
 * paralelo, más de la mitad son 500. El harness A/B NO puede verlo, porque
 * ejecuta los casos de uno en uno. Lo encontró el smoke en navegador.
 */
Env::disablePutenv();

// El servidor integrado puede omitir E en variables_order. Leer únicamente
// el entorno local del proceso de desarrollo, sin escribir con putenv().
if (PHP_SAPI === 'cli-server' && getenv('TENANCY_ENABLED', true) !== false) {
    foreach ([
        'TENANCY_ENABLED', 'TENANCY_CENTRAL_DOMAIN', 'TENANCY_CENTRAL_DATABASE',
        'TENANCY_DB_PREFIX', 'TENANCY_FRONTEND_PORT', 'APP_ENV', 'DB_HOST', 'DB_PORT', 'DB_SOCKET',
        'DB_USERNAME', 'DB_PASSWORD', 'FACTURACION_HABILITADO', 'JWT_SECRET',
    ] as $key) {
        $value = getenv($key, true);
        if ($value !== false) {
            $_ENV[$key] = $value;
        }
    }
}

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        // SIN prefijo `/api`: las URLs que consume el frontend no cambian.
        api: __DIR__ . '/../routes/api.php',
        apiPrefix: '',
        commands: __DIR__ . '/../routes/console.php',
        // `web:` NO se registra. Ese grupo trae sesión y CSRF, que romperían
        // todos los POST de una API sin estado.
        // `health:` tampoco: el contrato ya define su propio /health.
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // El legacy nunca recortó cadenas ni convirtió "" en null. Mantener
        // estos middlewares cambiaría los datos que llegan a los controladores.
        $middleware->remove([
            \Illuminate\Foundation\Http\Middleware\TrimStrings::class,
            \Illuminate\Foundation\Http\Middleware\ConvertEmptyStringsToNull::class,
        ]);

        // Sin `throttleApi()`: el frontend consulta los temporizadores cada pocos
        // segundos y el legacy no limita el ritmo. Añadirlo rompería esa pantalla.

        // El legacy emite las cabeceras CORS en TODA respuesta, no solo en el
        // preflight como manda la especificación. Se replica para no ir aceptando
        // la desviación endpoint por endpoint según avance la migración.
        $middleware->append(\App\Http\Middleware\CabecerasCorsLegacy::class);
        $middleware->append(\App\Http\Middleware\LocalPorDominio::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Los errores de negocio son flujo esperado, no incidencias que reportar.
        $exceptions->dontReport([ApiException::class]);

        // La API es 100% JSON: nunca devolver la página HTML de error de Laravel.
        $exceptions->shouldRenderJsonWhen(fn (): bool => true);

        $exceptions->render(function (Throwable $e, $request) {

            if ($e instanceof ApiException) {
                return Legacy::error($e->getMessage(), $e->status, $e->details);
            }

            if ($e instanceof ValidationException) {
                // El legacy no tenía validación de Laravel; se traduce al sobre
                // con el primer mensaje, que es lo que el frontend muestra.
                return Legacy::error($e->validator->errors()->first(), 422, $e->errors());
            }

            if ($e instanceof ModelNotFoundException) {
                return Legacy::error('Recurso no encontrado', 404);
            }

            // CRÍTICO: el router legacy es una cadena de if/elseif que exige
            // coincidencia de URI **y** método, así que ante un verbo equivocado
            // responde 404, no 405. Laravel devolvería 405 y rompería la paridad.
            if ($e instanceof NotFoundHttpException || $e instanceof MethodNotAllowedHttpException) {
                return Legacy::error('Recurso no encontrado', 404);
            }

            if ($e instanceof AuthenticationException) {
                return Legacy::error('No autenticado', 401);
            }

            if ($e instanceof AuthorizationException) {
                return Legacy::error('No autorizado', 403);
            }

            if ($e instanceof HttpExceptionInterface) {
                return Legacy::error($e->getMessage() ?: 'Error', $e->getStatusCode());
            }

            report($e);

            // Desviación deliberada: el legacy, con display_errors=1, escupía el
            // fatal error de PHP en HTML. Aquí se devuelve JSON, que es lo que el
            // interceptor de axios ya sabe tratar. El mensaje solo se filtra al
            // cliente en depuración.
            return Legacy::error(
                config('app.debug') ? $e->getMessage() : 'Error interno del servidor',
                500
            );
        });
    })->create();
