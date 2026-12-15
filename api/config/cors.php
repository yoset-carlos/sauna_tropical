<?php

declare(strict_types=1);

/*
 * CORS equivalente al del legacy (backend/public/index.php:21-23).
 *
 * En producción la SPA y la API comparten origen, así que esto solo importa en
 * desarrollo con Vite. Aun así `X-Auth-Token` es obligatorio: el frontend lo
 * envía SIEMPRE como respaldo porque el Apache de cPanel puede eliminar la
 * cabecera Authorization (ver frontend/src/api/axios.config.ts:18). Sin él, el
 * preflight del navegador rechaza la petición.
 */

return [

    // En multitenancy el preflight debe esperar a la resolución del dominio.
    'paths' => env('TENANCY_ENABLED', false) ? [] : ['*'],

    'allowed_methods' => ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],

    'allowed_origins' => env('TENANCY_ENABLED', false) ? [] : ['*'],

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Auth-Token'],

    'exposed_headers' => [],

    'max_age' => 0,

    // Obligatoriamente false: con `allowed_origins => ['*']` el navegador
    // rechaza las credenciales.
    'supports_credentials' => false,

];
