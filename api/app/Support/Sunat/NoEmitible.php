<?php

declare(strict_types=1);

namespace App\Support\Sunat;

use RuntimeException;

/**
 * La boleta no puede convertirse en un comprobante electrónico válido.
 *
 * Es un problema de DATOS, no de comunicación: falta el DNI de una boleta de más
 * de S/ 700, el importe es cero, el ingreso no existe. Reintentarlo no arregla
 * nada, así que el emisor la marca como `error` y para, en vez de dejarla dando
 * vueltas en la cola del cron.
 */
final class NoEmitible extends RuntimeException
{
}
