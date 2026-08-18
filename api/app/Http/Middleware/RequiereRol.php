<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Exceptions\ApiException;
use App\Support\Rol;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Exige que quien llama tenga alguno de los roles indicados.
 *
 * Uso:
 *
 *     Route::get('/algo', [Algo::class, 'metodo'])
 *         ->middleware(RequiereRol::class . ':ADMINISTRADOR');
 *
 * La comprobación en sí vive en `App\Support\Rol`, compartida con los
 * controladores que restringen según el estado de la fila —por ejemplo, editar
 * una boleta cuya caja ya se cerró—. Allí está explicado por qué el rol se
 * consulta en la base y no en el claim del token.
 *
 * ── Códigos de estado ───────────────────────────────────────────────────────
 *
 *   sin token          401 «No autenticado»
 *   token sin el rol   403 «No autorizado»
 *
 * Son los mismos que ya usan `Actor::id()` y el manejador de excepciones, así
 * que el frontend no necesita aprender nada nuevo.
 */
final class RequiereRol
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $usuarioId = auth('api')->id();

        if (!$usuarioId) {
            throw ApiException::make('No autenticado', 401);
        }

        if (!Rol::tiene($usuarioId, ...$roles)) {
            throw ApiException::make('No autorizado', 403);
        }

        return $next($request);
    }
}
