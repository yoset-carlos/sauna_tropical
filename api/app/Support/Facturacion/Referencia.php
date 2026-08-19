<?php

declare(strict_types=1);

namespace App\Support\Facturacion;

/**
 * La marca que identifica una venta del sauna dentro de la API de facturación.
 *
 * Viaja en el campo `observacion` de la boleta —un texto libre de hasta 500
 * caracteres que la API guarda tal cual— y existe para responder a una sola
 * pregunta, la que se hace después de un timeout: *«¿esta venta ya está
 * emitida ahí?»*.
 *
 * Sin ella, un corte de red que llegue después de que la API haya creado la
 * boleta deja al sauna sin saberlo. El reintento crearía una segunda boleta
 * para la misma venta, y dos boletas ante SUNAT por un mismo cobro no se
 * borran: se anulan, con su resumen de anulación y su rastro.
 */
final class Referencia
{
    private const PREFIJO = 'SAUNA-';

    public static function para(int $boletaId): string
    {
        return self::PREFIJO . $boletaId;
    }

    /** ¿La observación de un documento remoto corresponde a esta boleta? */
    public static function coincide(?string $observacion, int $boletaId): bool
    {
        return is_string($observacion) && trim($observacion) === self::para($boletaId);
    }
}
