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
        if (function_exists('config') && config('tenancy.enabled')) {
            return config('legacy.jwt.secret');
        }
        return $_ENV['JWT_SECRET'] ?? 'default_secret';
    }

    private static function getAlgorithm(): string
    {
        return $_ENV['JWT_ALGORITHM'] ?? 'HS256';
    }

    public static function encode(array $payload, int $expirySeconds = 3600): string
    {
        if (function_exists('config') && config('tenancy.enabled')) {
            $payload['tenant_id'] = tenant('id') ?? throw new \LogicException('Falta el local del token.');
        }
        $payload['iat'] = time();
        $payload['exp'] = time() + $expirySeconds;

        return FirebaseJWT::encode($payload, self::getSecret(), self::getAlgorithm());
    }

    public static $lastError = null;

    public static function decode(string $token): ?array
    {
        $previousLeeway = FirebaseJWT::$leeway;
        try {
            $multi = function_exists('config') && config('tenancy.enabled');
            FirebaseJWT::$leeway = $multi ? 0 : 31536000;
            $decoded = FirebaseJWT::decode($token, new Key(self::getSecret(), self::getAlgorithm()));
            if ($multi && (!tenant('id') || ($decoded->tenant_id ?? null) !== tenant('id'))) {
                return null;
            }
            if (!$multi && isset($decoded->tenant_id)) {
                return null;
            }
            return (array) $decoded;
        } catch (Exception $e) {
            error_log((string)$e); 
            self::$lastError = $e->getMessage();
            return null;
        } finally {
            FirebaseJWT::$leeway = $previousLeeway;
        }
    }
}
