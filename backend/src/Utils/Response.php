<?php
// backend/src/Utils/Response.php
namespace App\Utils;

class Response
{
    public static function json(bool $success, $data = null, ?string $message = null, int $code = 200, array $meta = []): void
    {
        // Asegurar que el código sea un entero válido para http_response_code
        $httpCode = is_int($code) ? $code : 200;
        if ($httpCode < 100 || $httpCode > 599) $httpCode = 200;

        http_response_code($httpCode);
        header('Content-Type: application/json');
        
        // Evitar caché de navegadores en todas las respuestas de la API
        header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
        header('Cache-Control: post-check=0, pre-check=0', false);
        header('Pragma: no-cache');

        $response = [
            'success' => $success,
            'meta' => array_merge([
                'timestamp' => date('c'),
                'requestId' => uniqid()
            ], $meta)
        ];

        if ($success) {
            $response['data'] = $data;
            if ($message) {
                $response['message'] = $message;
            }
        } else {
            $response['error'] = [
                'code' => self::getErrorCode($httpCode),
                'message' => $message ?? 'Ocurrió un error inesperado',
            ];
            if ($data) {
                $response['error']['details'] = $data;
            }
        }

        echo json_encode($response);
        exit;
    }

    public static function success($data = null, $messageOrCode = 200, array $meta = []): void
    {
        $message = is_string($messageOrCode) ? $messageOrCode : null;
        $code = is_int($messageOrCode) ? $messageOrCode : 201; // Default to 201 if it was a message, or 200? Let's use 200.
        if (is_string($messageOrCode)) $code = 200; 

        self::json(true, $data, $message, $code, $meta);
    }

    public static function error(string $message, int $code = 400, $details = null): void
    {
        self::json(false, $details, $message, $code);
    }

    private static function getErrorCode(int $code): string
    {
        return match ($code) {
            401 => 'UNAUTHORIZED',
            403 => 'FORBIDDEN',
            404 => 'NOT_FOUND',
            422 => 'VALIDATION_ERROR',
            500 => 'SERVER_ERROR',
            default => 'ERROR'
        };
    }
}
