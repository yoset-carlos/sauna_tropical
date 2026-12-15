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

        $extra = config('tenancy.enabled') ? ', version_acceso, temporal_emitida' : '';
        $user = Db::one('SELECT id, username, password_hash, nombre_completo, activo'.$extra.' FROM usuarios WHERE username = ?',
            [$username]);

        if (!$user || (isset($user['temporal_emitida']) && time() >= $user['temporal_emitida'] + 604800) || !password_verify($password, $user['password_hash'])) {
            throw ApiException::make('Credenciales inválidas', 401);
        }

        // 401 para credenciales malas y 403 para cuenta inactiva: la diferencia
        // permite averiguar qué usuarios existen. Se conserva.
        if (!$user['activo']) {
            throw ApiException::make('Cuenta inactiva', 403);
        }

        $roles = $this->rolesDe($user['id']);

        $ttl = (int) ($_ENV['JWT_ACCESS_TTL'] ?? 3600);
        $token = LegacyJwt::encode([
            ...(isset($user['version_acceso']) ? ['version' => (int) $user['version_acceso']] : []),
            ...(config('tenancy.enabled') ? ['sesiones'=>(int) ($request->attributes->get('alta')?->sesiones ?? 0)] : []),
            'sub'      => $user['id'],
            'username' => $user['username'],
            'roles'    => array_column($roles, 'nombre'),
        ], $ttl);

        return Legacy::success([
            'user' => [
                'id'              => $user['id'],
                'username'        => $user['username'],
                'nombre_completo' => $user['nombre_completo'],
            ],
            'roles'        => $roles,
            ... (isset($user['temporal_emitida']) ? ['primer_acceso' => true] : []),
            'access_token' => $token,
            'expires_in'   => $ttl,
        ]);
    }

    public function primerAcceso(Request $request): JsonResponse
    {
        abort_unless(config('tenancy.enabled'), 404);
        $user = auth('api')->user();
        abort_unless($user?->temporal_emitida !== null, 403);
        $password = $request->validate(['password' => 'required|string|min:10|max:72|confirmed'])['password'];
        abort_if(strlen($password) > 72 || password_verify($password, $user->password_hash), 422, 'Elija otra contraseña de hasta 72 bytes.');
        $hash = password_hash($password, PASSWORD_DEFAULT);
        $changed = \Illuminate\Support\Facades\DB::table('usuarios')->where('id', $user->id)
            ->where('activo', 1)->where('version_acceso', $user->version_acceso)
            ->where('temporal_emitida', '>', time() - 604800)
            ->update(['password_hash' => $hash, 'version_acceso' => $user->version_acceso + 1, 'temporal_emitida' => null]);
        abort_unless($changed, 409, 'Acceso vencido o reemplazado.');
        return Legacy::success(['actualizado' => true]);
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
