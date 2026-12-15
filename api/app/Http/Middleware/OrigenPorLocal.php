<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class OrigenPorLocal
{
    public function handle(Request $request, Closure $next): Response
    {
        if (!config('tenancy.enabled')) {
            return $next($request);
        }

        $origin = $request->headers->get('Origin');
        $allowed = [$request->getSchemeAndHttpHost()];
        $port = config('tenancy.frontend_port');
        if (app()->environment('local', 'testing') && $port >= 1 && $port <= 65535) {
            $allowed[] = $request->getScheme().'://'.$request->getHost().':'.$port;
        }
        if ($origin !== null && !in_array($origin, $allowed, true)) {
            return response()->json(['message' => 'Origen no autorizado.'], 403, ['Vary' => 'Origin']);
        }

        $response = $next($request);
        $response->setVary('Origin', false);
        if ($origin !== null && $request->attributes->get('dominio_verificado')) {
            $response->headers->set('Access-Control-Allow-Origin', $origin);
        }

        return $response;
    }

    // LocalPorDominio llama este método solo después de verificar el ámbito de la ruta.
    public static function verificar(Request $request): ?Response
    {
        if (!$request->isMethod('OPTIONS')) {
            $request->attributes->set('dominio_verificado', true);
            return null;
        }

        $methods = config('cors.allowed_methods');
        $headers = config('cors.allowed_headers');
        $requested = array_filter(array_map('trim', explode(',', strtolower(
            (string) $request->headers->get('Access-Control-Request-Headers')
        ))));
        if (!$request->headers->has('Origin')
            || !in_array($request->headers->get('Access-Control-Request-Method'), $methods, true)
            || array_diff($requested, array_map('strtolower', $headers))) {
            return response()->json(['message' => 'Solicitud CORS inválida.'], 403);
        }

        $request->attributes->set('dominio_verificado', true);

        return response()->noContent(204, [
            'Access-Control-Allow-Methods' => implode(', ', $methods),
            'Access-Control-Allow-Headers' => implode(', ', $headers),
            'Vary' => 'Access-Control-Request-Method, Access-Control-Request-Headers',
        ]);
    }
}
