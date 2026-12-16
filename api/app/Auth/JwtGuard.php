<?php

declare(strict_types=1);

namespace App\Auth;

use App\Utils\JWT as LegacyJwt;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Contracts\Auth\Guard;
use Illuminate\Contracts\Auth\UserProvider;
use Illuminate\Http\Request;

/**
 * Guard que valida los tokens EXISTENTES del sistema legacy.
 *
 * Envuelve `App\Utils\JWT` sin tocarlo, en lugar de instalar tymon/jwt-auth o
 * Sanctum. El motivo es concreto: esas librerías imponen sus propios claims y su
 * propio formato, así que los tokens que ya viven en el `localStorage` de los
 * cajeros dejarían de validar y **todo el mundo se desconectaría el día del
 * despliegue**. Con el mismo secreto, el mismo algoritmo y el mismo margen, los
 * tokens viejos siguen siendo válidos y los nuevos son indistinguibles.
 *
 * Hereda también el margen de un año de `JWT.php`: en la práctica los tokens no
 * expiran. Es deliberado en el legacy y revisarlo es un proyecto aparte.
 *
 * En la fase A2 este guard NO rechaza a nadie: se limita a resolver el usuario
 * cuando hay token. La autorización real se activa con `AUTH_ENFORCE`.
 */
final class JwtGuard implements Guard
{
    private ?Authenticatable $usuario = null;
    private bool $resuelto = false;

    public function __construct(
        private UserProvider $provider,
        private Request $request,
    ) {}

    public function user(): ?Authenticatable
    {
        if ($this->resuelto) {
            return $this->usuario;
        }
        $this->resuelto = true;

        $token = $this->extraerToken();
        if ($token === null) {
            return null;
        }

        $claims = LegacyJwt::decode($token);
        if (!$claims || empty($claims['sub'])) {
            return null;
        }

        $user = $this->provider->retrieveById($claims['sub']);
        if (config('tenancy.enabled') && (!$user || !$user->activo
            || (int) ($this->request->attributes->get('alta')?->sesiones ?? 0) !== ($claims['sesiones'] ?? 0)
            || (int) $user->version_acceso !== ($claims['version'] ?? 0)
            || ($user->temporal_emitida !== null && time() >= ($user->temporal_vence ?? $user->temporal_emitida + 604800)))) {
            return null;
        }
        if (config('tenancy.enabled') && (!$user->sesion_actual || $user->sesion_actual !== ($claims['sid'] ?? null))) {
            if ($user->sesion_actual && isset($claims['sid'])) {
                $this->request->attributes->set('sesion_reemplazada', true);
            }
            return null;
        }
        return $this->usuario = $user;
    }

    /**
     * Busca el token en el MISMO orden de cuatro pasos que
     * `SolicitudAjusteController::getUserIdFromToken()`, único sitio del legacy
     * que autentica.
     *
     * Los cuatro son necesarios: el frontend manda a la vez `Authorization` y
     * `X-Auth-Token` porque Apache en cPanel puede eliminar el primero, y hay
     * llamadas que envían el token en el cuerpo o en la query. Aceptar solo la
     * cabecera —lo que haría `auth:sanctum`— rompería esas rutas.
     */
    private function extraerToken(): ?string
    {
        // 1. Authorization: Bearer <token>, y el caso degenerado sin el prefijo.
        $auth = $this->request->header('Authorization')
            ?? $_SERVER['HTTP_AUTHORIZATION']
            ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
            ?? '';

        if (preg_match('/Bearer\s+(.*)$/i', (string) $auth, $m)) {
            return $m[1];
        }
        if (!empty($auth)) {
            return (string) $auth;
        }

        // 2. X-Auth-Token: respaldo por si Apache eliminó la cabecera anterior.
        if ($t = $this->request->header('X-Auth-Token')) {
            return $t;
        }

        // 3. Cuerpo de la petición.
        $cuerpo = json_decode($this->request->getContent(), true);
        if (is_array($cuerpo) && !empty($cuerpo['token'])) {
            return (string) $cuerpo['token'];
        }

        // 4. Parámetro de query.
        $q = $this->request->query('token');

        return is_string($q) && $q !== '' ? $q : null;
    }

    public function check(): bool
    {
        return $this->user() !== null;
    }

    public function guest(): bool
    {
        return !$this->check();
    }

    public function id(): int|string|null
    {
        return $this->user()?->getAuthIdentifier();
    }

    public function validate(array $credentials = []): bool
    {
        if (empty($credentials['token'])) {
            return false;
        }

        $claims = LegacyJwt::decode($credentials['token']);

        return (bool) ($claims['sub'] ?? false);
    }

    public function hasUser(): bool
    {
        return $this->usuario !== null;
    }

    public function setUser(Authenticatable $user): void
    {
        $this->usuario = $user;
        $this->resuelto = true;
    }
}
