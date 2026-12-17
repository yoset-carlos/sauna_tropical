<?php
// backend/src/Utils/JWT.php
namespace App\Utils;

use Firebase\JWT\JWT as FirebaseJWT;
use Firebase\JWT\Key;
use Exception;

class JWT
{
    private static function getSecret(): string
    {
        return $_ENV['JWT_SECRET'] ?? 'default_secret';
    }

    private static function getAlgorithm(): string
    {
        return $_ENV['JWT_ALGORITHM'] ?? 'HS256';
    }

    public static function encode(array $payload, int $expirySeconds = 3600): string
    {
        $payload['iat'] = time();
        $payload['exp'] = time() + $expirySeconds;

        return FirebaseJWT::encode($payload, self::getSecret(), self::getAlgorithm());
    }

    public static $lastError = null;

    public static function decode(string $token): ?array
    {
        try {
            // La expiración se aplica sin margen adicional.
            FirebaseJWT::$leeway = 0;
            $decoded = FirebaseJWT::decode($token, new Key(self::getSecret(), self::getAlgorithm()));
            $claims = (array) $decoded;
            if (empty($claims['exp']) || empty($claims['sub']) || empty($claims['jti'])) {
                return null;
            }
            $session = \App\Support\Db::one('SELECT token_id FROM sesiones_usuario WHERE usuario_id = ?', [$claims['sub']]);
            if (!$session || !hash_equals($session['token_id'], (string) $claims['jti'])) {
                return null;
            }
            return $claims;
        } catch (Exception $e) {
            error_log((string)$e); 
            self::$lastError = $e->getMessage();
            return null;
        }
    }
}
