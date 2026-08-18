<?php

declare(strict_types=1);

namespace App\Support;

use App\Exceptions\ApiException;

/**
 * Identidad efectiva de quien ejecuta la acción.
 *
 * Hoy 84 de los 86 endpoints no validan token: la identidad sale del cuerpo de
 * la petición (`$input['usuario_id'] ?? 1`), que el frontend envía a mano. Es
 * inseguro, pero es el comportamiento actual y la migración debe preservarlo:
 * cambiarlo a la vez que se cambia de framework mezclaría dos riesgos distintos.
 *
 * Esta clase concentra ese patrón en UN punto. Cada `$input['usuario_id'] ?? 1`
 * del legacy se porta como `Actor::id($input)`. Cuando llegue el momento de
 * activar la autenticación de verdad, se cambia aquí y se despliega dominio por
 * dominio con `AUTH_ENFORCE`, sin volver a tocar cuarenta controladores.
 */
final class Actor
{
    /** Usuario por defecto del legacy cuando la petición no dice quién actúa. */
    private const USUARIO_POR_DEFECTO = 1;

    public static function id(array $input = []): int
    {
        if (config('legacy.auth.enforce')) {
            // Fase 12 en adelante: manda el token, no el cuerpo de la petición.
            $id = auth()->id();
            if (!$id) {
                throw ApiException::make('No autenticado', 401);
            }

            return (int) $id;
        }

        // Comportamiento actual. El `auth()->id()` intermedio solo entra en juego
        // cuando el cuerpo no trae `usuario_id`, que es justo donde el legacy
        // caía al 1: si con token disponible eso cambiara algún resultado, el
        // harness de contrato lo detectaría y habría que quitar ese término.
        return (int) ($input['usuario_id'] ?? auth()->id() ?? self::USUARIO_POR_DEFECTO);
    }
}
