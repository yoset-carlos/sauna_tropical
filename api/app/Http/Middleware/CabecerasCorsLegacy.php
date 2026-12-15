<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Emite las cabeceras CORS exactamente como el front controller legacy.
 *
 * El legacy las escribe SIEMPRE, en toda respuesta (`backend/public/index.php`,
 * cabecera del fichero), mientras que
 * `HandleCors` de Laravel sigue la especificación y solo añade
 * `Access-Control-Allow-Methods` y `-Allow-Headers` en la respuesta al preflight.
 * En una petición simple, Laravel emite únicamente `-Allow-Origin`.
 *
 * La diferencia es inocua para un navegador —esas dos cabeceras solo se leen en el
 * preflight—, pero rompe la paridad byte a byte que persigue la migración, y lo
 * haría en TODOS los endpoints según se vayan migrando. Sale más barato replicar
 * el comportamiento del legacy que ir aceptando la desviación caso por caso.
 *
 * `X-Auth-Token` es imprescindible en `-Allow-Headers`: el frontend la envía
 * siempre como respaldo, porque Apache en cPanel puede eliminar `Authorization`.
 */
final class CabecerasCorsLegacy
{
    public function handle(Request $request, Closure $next): Response
    {
        if (config('tenancy.enabled')) {
            return app(OrigenPorLocal::class)->handle($request, $next);
        }

        // El legacy corta el preflight con un 200 de cuerpo vacío, no con el 204
        // que devolvería HandleCors.
        if ($request->getMethod() === 'OPTIONS') {
            return $this->aplicar(response('', 200));
        }

        return $this->aplicar($next($request));
    }

    private function aplicar(Response $respuesta): Response
    {
        $respuesta->headers->set('Access-Control-Allow-Origin', '*');
        $respuesta->headers->set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        $respuesta->headers->set(
            'Access-Control-Allow-Headers',
            'Content-Type, Authorization, X-Requested-With, X-Auth-Token'
        );

        return $respuesta;
    }
}
