<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Support\Db;
use App\Support\Legacy;
use App\Utils\JWT as LegacyJwt;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Login por usuario y contraseña. Es la única forma de entrar al sistema.
 *
 * El token se acuña con `App\Utils\JWT`, la clase del legacy, y no con un paquete
 * de Laravel: es lo que mantiene compatibles los tokens entre los dos sistemas
 * mientras convivan. El guard de la fase A2 valida con la misma clase.
 *
 * ── El login por PIN se RETIRÓ [D-15] ───────────────────────────────────────
 *
 * `POST /auth/login-pin` existía y ninguna pantalla lo llamaba. Su problema de
 * fondo era de diseño, no de implementación: no recibía usuario, solo 4 dígitos,
 * así que probaba el PIN contra TODOS los empleados activos y se quedaba con el
 * primero que casara. Con dos PIN iguales entrabas con la identidad del otro.
 *
 * Se retiró junto al fichaje de personal, que era su único uso real y que nunca
 * llegó a usarse: 0 empleados con PIN y 0 marcaciones en seis meses de datos.
 * Si algún día se quiere login rápido, la forma correcta es que el PIN CONFIRME
 * una identidad ya elegida (lista de personal con foto → PIN), no que la adivine.
 */
final class AuthController extends Controller
{
    /** POST /auth/login */
    public function login(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);

        $username = $input['username'] ?? '';
        $password = $input['password'] ?? '';

        if (empty($username) || empty($password)) {
            throw ApiException::make('Usuario y contraseña son requeridos', 422);
        }

        $user = Db::one('SELECT id, username, password_hash, nombre_completo, activo FROM usuarios WHERE username = ?',
            [$username]);

        if (!$user || !password_verify($password, $user['password_hash'])) {
            throw ApiException::make('Credenciales inválidas', 401);
        }

        // 401 para credenciales malas y 403 para cuenta inactiva: la diferencia
        // permite averiguar qué usuarios existen. Se conserva.
        if (!$user['activo']) {
            throw ApiException::make('Cuenta inactiva', 403);
        }

        $roles = $this->rolesDe($user['id']);

        $ttl = 12 * 60 * 60;
        $sessionId = bin2hex(random_bytes(32));
        $token = LegacyJwt::encode([
            'jti'      => $sessionId,
            'sub'      => $user['id'],
            'username' => $user['username'],
            'roles'    => array_column($roles, 'nombre'),
        ], $ttl);

        // Reemplazar la sesión activa de la cuenta, sea cual sea el rol
        // seleccionado en el frontend.
        \Illuminate\Support\Facades\DB::transaction(function () use ($user, $sessionId): void {
            \Illuminate\Support\Facades\DB::table('sesiones_usuario')->updateOrInsert(
                ['usuario_id' => $user['id']],
                ['token_id' => $sessionId]
            );
        });

        return Legacy::success([
            'user' => [
                'id'              => $user['id'],
                'username'        => $user['username'],
                'nombre_completo' => $user['nombre_completo'],
            ],
            'roles'        => $roles,
            'access_token' => $token,
            'expires_in'   => $ttl,
        ]);
    }

    /** Roles activos del usuario, en el orden que devuelva el join. */
    private function rolesDe(mixed $usuarioId): array
    {
        return Db::all('
            SELECT r.id, r.nombre
            FROM roles r
            JOIN usuario_roles ur ON r.id = ur.rol_id
            WHERE ur.usuario_id = ? AND r.activo = 1
        ', [$usuarioId]);
    }
}
