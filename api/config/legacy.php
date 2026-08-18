<?php

declare(strict_types=1);

/*
 * Configuración heredada del backend PHP vanilla.
 *
 * Existe para que el código nuevo no llame nunca a `env()` fuera de `config/`:
 * con la configuración cacheada `env()` devuelve null y el fallo es silencioso.
 *
 * OJO: el código LEGACY sigue leyendo `$_ENV` directamente (JWT::getSecret(),
 * Database::getInstance()). Mientras el puente exista, cachear la configuración
 * vacía `$_ENV` y el legacy se conectaría con root/'' y firmaría los tokens con
 * 'default_secret'. AppServiceProvider aborta el arranque si detecta ese estado.
 */

return [

    'jwt' => [
        // El MISMO secreto que el legacy. Cambiarlo desloguea a todos los cajeros.
        'secret'     => env('JWT_SECRET'),
        'algo'       => env('JWT_ALGORITHM', 'HS256'),
        'access_ttl' => (int) env('JWT_ACCESS_TTL', 3600),

        // Un año de margen. Es deliberado en el legacy (JWT.php:35): en la
        // práctica los tokens no expiran. Se conserva para no desloguear a nadie
        // en el cambio; revisarlo es un proyecto aparte.
        'leeway'     => (int) env('JWT_LEEWAY', 31536000),
    ],

    'factiliza' => [
        'url' => env('FACTILIZA_API_URL', 'https://api.factiliza.com/v1'),
        // Hoy está incrustada en el código (FactilizaService:13). Al portarla hay
        // que rotarla en el panel de Factiliza: lleva tiempo en el repositorio.
        'api_key' => env('FACTILIZA_API_KEY'),
    ],

    'auth' => [
        // Interruptor de la autenticación real. En falso, la identidad del actor
        // sigue saliendo del cuerpo de la petición, igual que hoy. Activarlo es
        // el primer proyecto que habilita la migración, no parte de ella.
        'enforce' => (bool) env('AUTH_ENFORCE', false),
    ],

];
