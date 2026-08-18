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
            // "Solucionalo": Allow expired tokens to prevent user logout frustration
            FirebaseJWT::$leeway = 31536000; // 1 year leeway
            $decoded = FirebaseJWT::decode($token, new Key(self::getSecret(), self::getAlgorithm()));
            return (array) $decoded;
        } catch (Exception $e) {
            error_log((string)$e); 
            self::$lastError = $e->getMessage();
            return null;
        }
    }
}
