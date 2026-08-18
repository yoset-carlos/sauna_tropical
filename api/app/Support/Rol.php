<?php

declare(strict_types=1);

namespace App\Support;

/**
 * Comprobación de roles, en un solo sitio.
 *
 * La usan el middleware `RequiereRol` —cuando la restricción depende de la
 * ruta— y los controladores —cuando depende del estado de la fila, como editar
 * una boleta de una caja ya cerrada—.
 *
 * ── Por qué se consulta la BASE y no el token ───────────────────────────────
 *
 * El JWT lleva un claim `roles` con lo que el usuario tenía **al acuñarse**, y
 * `App\Utils\JWT` aplica un margen de un año, así que en la práctica los tokens
 * no caducan. A alguien a quien se le retire el rol le seguiría valiendo su
 * token viejo durante meses.
 *
 * Solo cuentan los roles ACTIVOS, igual que hace `AuthController` al construir
 * el claim: en los datos reales `GERENTE` está con `activo = 0`.
 */
final class Rol
{
    public static function tiene(int|string|null $usuarioId, string ...$roles): bool
    {
        if (!$usuarioId || $roles === []) {
            return false;
        }

        $marcadores = implode(',', array_fill(0, count($roles), '?'));

        return (int) Db::col("
            SELECT COUNT(*)
            FROM usuario_roles ur
            JOIN roles r ON r.id = ur.rol_id
            WHERE ur.usuario_id = ?
              AND r.activo = 1
              AND r.nombre IN ($marcadores)
        ", [$usuarioId, ...$roles]) > 0;
    }
}
