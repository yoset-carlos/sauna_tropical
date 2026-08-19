<?php

declare(strict_types=1);

namespace App\Support\Facturacion;

/**
 * El resultado de una llamada a la API de facturación.
 *
 * Existe para no tener que decidir en cada sitio si un `Throwable`, un 422 y un
 * timeout se tratan igual —no se tratan igual— y sobre todo para poder
 * distinguir el caso que hace daño de verdad:
 *
 *   - `ok`      → salió bien, `datos` trae la respuesta.
 *   - fallo     → no salió, y `ambiguo` dice si sabemos que NO se creó nada.
 *   - `ambiguo` → la petición expiró o el servidor devolvió un 5xx. El
 *                 documento **puede** haberse creado al otro lado. Reintentar a
 *                 ciegas duplicaría la boleta ante SUNAT, así que antes hay que
 *                 reconciliar por la marca `referencia`.
 *
 * Un 422 no es ambiguo: la API validó y rechazó, no creó nada. Un 401 tampoco.
 */
final class Respuesta
{
    private function __construct(
        public readonly bool $ok,
        public readonly array $datos,
        public readonly ?int $httpCode,
        public readonly ?string $error,
        public readonly bool $ambiguo,
    ) {}

    public static function exito(array $datos, int $httpCode): self
    {
        return new self(true, $datos, $httpCode, null, false);
    }

    /** Fallo del que sabemos que no dejó nada creado. */
    public static function fallo(string $error, ?int $httpCode = null): self
    {
        return new self(false, [], $httpCode, $error, false);
    }

    /** Fallo tras el cual el documento podría existir al otro lado. */
    public static function ambigua(string $error, ?int $httpCode = null): self
    {
        return new self(false, [], $httpCode, $error, true);
    }
}
