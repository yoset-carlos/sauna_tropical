<?php

namespace App\Http\Middleware;

use App\Exceptions\ApiException;
use Closure;
use Illuminate\Http\Request;

final class ValidarSesion
{
    public function handle(Request $request, Closure $next)
    {
        if ($request->isMethod('OPTIONS') || $request->is('auth/login', 'health')) {
            return $next($request);
        }
        if (!auth('api')->check()) {
            throw ApiException::make('Sesion vencida o iniciada en otro dispositivo', 401);
        }
        return $next($request);
    }
}
