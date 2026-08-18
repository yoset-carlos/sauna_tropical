<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\JsonResponse;

/**
 * Sobre de respuesta del sistema legacy.
 *
 * Réplica exacta de `App\Utils\Response` del backend PHP vanilla. El frontend lee
 * `res.data.data` en unos ochenta sitios y nunca mira `success` ni `meta`, así que
 * la forma exterior es contrato duro: no se «mejora» ni se normaliza.
 *
 * Se mantienen a propósito rarezas del original:
 *   - `error()` responde 400 por defecto, no 500;
 *   - `success()` devuelve 201 cuando el segundo argumento no es ni int ni string;
 *   - `json_encode` sin flags, de modo que las barras salen como `\/` y los
 *     acentos como `ó`.
 *
 * Única desviación conocida y aceptada: Symfony reserializa `Cache-Control`
 * ordenado y descarta el segundo header `post-check=0, pre-check=0` del legacy
 * (un apaño para IE6). El harness de contrato lo compara como conjunto de
 * directivas por ese motivo.
 */
final class Legacy
{
    public static function json(
        bool $success,
        mixed $data = null,
        ?string $message = null,
        int $code = 200,
        array $meta = []
    ): JsonResponse {
        // El legacy normaliza códigos fuera de rango a 200 en vez de reventar.
        $http = ($code < 100 || $code > 599) ? 200 : $code;

        // El ORDEN de las claves importa: el harness compara el JSON serializado.
        $payload = [
            'success' => $success,
            'meta'    => array_merge([
                'timestamp' => date('c'),
                'requestId' => uniqid(),
            ], $meta),
        ];

        if ($success) {
            $payload['data'] = $data;
            // `if ($message)`, no `!== null`: una cadena vacía no añade la clave.
            if ($message) {
                $payload['message'] = $message;
            }
        } else {
            $payload['error'] = [
                'code'    => self::codigoDeError($http),
                'message' => $message ?? 'Ocurrió un error inesperado',
            ];
            if ($data) {
                $payload['error']['details'] = $data;
            }
        }

        return response()->json($payload, $http, [
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
            'Pragma'        => 'no-cache',
        ]);
    }

    /**
     * @param string|int|mixed $messageOrCode Cadena → mensaje y estado 200.
     *                                        Entero → ese estado, sin mensaje.
     *                                        Cualquier otra cosa → 201 (rareza del legacy).
     */
    public static function success(mixed $data = null, mixed $messageOrCode = 200, array $meta = []): JsonResponse
    {
        $message = is_string($messageOrCode) ? $messageOrCode : null;
        $code    = is_int($messageOrCode) ? $messageOrCode : 201;
        if (is_string($messageOrCode)) {
            $code = 200;
        }

        return self::json(true, $data, $message, $code, $meta);
    }

    public static function error(string $message, int $code = 400, mixed $details = null): JsonResponse
    {
        return self::json(false, $details, $message, $code);
    }

    private static function codigoDeError(int $code): string
    {
        return match ($code) {
            401 => 'UNAUTHORIZED',
            403 => 'FORBIDDEN',
            404 => 'NOT_FOUND',
            422 => 'VALIDATION_ERROR',
            500 => 'SERVER_ERROR',
            default => 'ERROR',
        };
    }
}
