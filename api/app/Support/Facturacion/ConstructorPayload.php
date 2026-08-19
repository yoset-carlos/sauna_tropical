<?php

declare(strict_types=1);

namespace App\Support\Facturacion;

use App\Support\Db;

/**
 * Traduce una venta del sauna al JSON que espera la API de facturación.
 *
 * ── Lo que NO se manda, y por qué ─────────────────────────────────────────
 *
 * Ni `tip_afe_igv` ni `tipo_operacion` ni `porcentaje_igv`. El emisor está en
 * NRUS y la API los deduce del régimen del tenant: inafecto `30` y operación
 * `0113`. Mandarlos a mano es el camino conocido al rechazo SUNAT 2020 («tipo
 * de afectación no corresponde al tipo de operación»), documentado en
 * `facturacion/03-NRUS.md`. Si algún día el sauna sale del NRUS, esto sigue
 * siendo correcto: la API volverá a poner `10` y 18% sola.
 *
 * ── El total declarado puede ser mayor que el cobrado ─────────────────────
 *
 * `boletas.total` es el **saldo** que se cobró en el mostrador: ya lleva
 * descontado el adelanto de la entrada (`ingresos.monto_pagado_inicio`). Pero
 * ese adelanto nunca tuvo comprobante propio, así que la boleta electrónica
 * declara **la venta entera**. Ocurre en torno al 1% de las cuentas (20 de
 * 1.607 medidas), y para eso está `boletas_sunat.total_enviado`: para poder
 * cuadrar las dos cifras después.
 *
 * ── El payload se construye UNA vez ───────────────────────────────────────
 *
 * Se guarda en `boletas_sunat.payload` y los reintentos reutilizan ese JSON.
 * Dos razones: el descuento del checkout **no se persiste en ninguna tabla**
 * —solo vive en la petición y acaba absorbido en `boletas.total`—, así que
 * media hora después ya no hay forma de reconstruirlo; y las tarifas pueden
 * cambiar entre el cobro y el reintento, con lo que reconstruir daría un
 * importe distinto del que se cobró.
 */
final class ConstructorPayload
{
    /**
     * @param  float  $descuento  El descuento aplicado en el checkout. Solo lo
     *                            conoce quien atiende la petición del cobro.
     * @return array{payload: array, total: float}
     */
    public static function paraBoleta(int $boletaId, float $descuento = 0.0): array
    {
        $cabecera = self::cabecera($boletaId);

        $lineas = LineasDeVenta::para($cabecera);

        $items = [];
        $totalItems = 0.0;

        foreach ($lineas as $linea) {
            $cantidad = (float) $linea['cantidad'];
            $precio   = round((float) $linea['precio'], 2);

            if ($cantidad <= 0) {
                continue;
            }

            $items[] = [
                'codigo'          => mb_substr((string) $linea['codigo'], 0, 30),
                'descripcion'     => self::descripcion((string) $linea['descripcion']),
                'unidad'          => $linea['unidad'],
                'cantidad'        => $cantidad,
                'precio_unitario' => $precio,
            ];

            $totalItems += $cantidad * $precio;
        }

        /*
         * La penalidad no tiene línea propia en el ticket —se suma al total y
         * ya está—, pero SUNAT exige que las líneas cuadren con el importe. Sin
         * esta línea la boleta saldría por menos de lo cobrado.
         */
        $penalidad = round((float) ($cabecera['penalidad'] ?? 0), 2);
        if ($penalidad > 0) {
            $items[] = [
                'codigo'          => 'RECARGO',
                'descripcion'     => 'RECARGO POR PENALIDAD',
                'unidad'          => 'ZZ',
                'cantidad'        => 1,
                'precio_unitario' => $penalidad,
            ];
            $totalItems += $penalidad;
        }

        if ($items === []) {
            throw new \RuntimeException("La boleta $boletaId no tiene ninguna línea que declarar.");
        }

        $payload = [
            'serie'          => (string) config('facturacion.serie'),
            'fecha_emision'  => self::fechaEmision($cabecera),
            'tipo_moneda'    => 'PEN',
            'forma_pago'     => 'Contado',
            // La marca que permite reconocer esta venta al reconciliar tras un
            // timeout. Ver `Referencia`.
            'observacion'    => Referencia::para($boletaId),
            'cliente'        => self::cliente($cabecera),
            'items'          => $items,
        ];

        if (config('facturacion.sucursal_id') !== null) {
            $payload['sucursal_id'] = (int) config('facturacion.sucursal_id');
        }

        $descuento = round(max(0.0, $descuento), 2);

        if ($descuento > 0) {
            /*
             * Cat. 53 código `02` — descuento global que afecta la base. Con
             * ítems inafectos de NRUS no hay base de IGV que afectar, así que
             * puede que SUNAT prefiera el `03`. Nunca se ha usado un descuento
             * en las 1.607 boletas medidas, así que este camino está sin
             * estrenar: **hay que validarlo contra beta antes de fiarse**.
             */
            $payload['descuentos_globales'] = [[
                'cod_tipo' => '02',
                'monto'    => $descuento,
            ]];
        }

        return [
            'payload' => $payload,
            'total'   => round($totalItems - $descuento, 2),
        ];
    }

    /**
     * La misma unión que usa el ticket: `boletas` con su `ingresos`.
     *
     * Se piden columnas concretas en vez de `b.*, i.*` a propósito: las dos
     * tablas comparten media docena de nombres (`id`, `created_at`,
     * `metodo_pago`…) y con el asterisco gana la última, que es justo la trampa
     * documentada en `getBoletaDetail`.
     */
    private static function cabecera(int $boletaId): array
    {
        $cabecera = Db::one('
            SELECT b.id            as boleta_id_real,
                   b.ingreso_id,
                   b.cliente_nombre, b.cliente_dni,
                   b.detalle_perdidas,
                   b.created_at    as emitida_en,
                   i.*
            FROM boletas b
            JOIN ingresos i ON b.ingreso_id = i.id
            WHERE b.id = ?
        ', [$boletaId]);

        if (!$cabecera) {
            throw new \RuntimeException("No existe la boleta $boletaId.");
        }

        return $cabecera;
    }

    /**
     * Cliente identificado si hay un DNI creíble; si no, «CLIENTES VARIOS».
     *
     * SUNAT obliga a identificar al cliente por encima de S/ 700. Ninguna de
     * las 1.607 boletas medidas llega ahí —la mayor es de S/ 294,50— así que
     * el caso no se fuerza: si algún día pasa y no hay DNI, SUNAT rechazará y
     * la boleta quedará marcada como RECHAZADA con el motivo, que es
     * información más útil que un DNI inventado.
     */
    private static function cliente(array $cabecera): array
    {
        $dni = preg_replace('/\D/', '', (string) ($cabecera['cliente_dni'] ?? ''));
        $nombre = trim((string) ($cabecera['cliente_nombre'] ?? ''));

        if (strlen((string) $dni) === 8 && $nombre !== '' && strcasecmp($nombre, 'Cliente General') !== 0) {
            return [
                'tipo_doc'     => '1',
                'num_doc'      => $dni,
                'razon_social' => self::descripcion($nombre, 100),
            ];
        }

        return [
            'tipo_doc'     => '0',
            'num_doc'      => '-',
            'razon_social' => 'CLIENTES VARIOS',
        ];
    }

    /**
     * La fecha con la que se declara la venta.
     *
     * Es la del cobro, no la de hoy: una boleta que se quedó pendiente por una
     * caída y se emite al día siguiente debe seguir declarando el día en que se
     * cobró el dinero.
     */
    private static function fechaEmision(array $cabecera): string
    {
        $fecha = (string) ($cabecera['emitida_en'] ?? '');

        // Las fechas `0000-00-00` existen en los datos antiguos.
        if ($fecha === '' || str_starts_with($fecha, '0000')) {
            return date('Y-m-d');
        }

        return date('Y-m-d', strtotime($fecha));
    }

    /**
     * Limpia una descripción antes de mandarla al XML.
     *
     * Tres cosas, y las tres se ven en los datos reales:
     *
     *   1. **Fuera emojis.** Las pérdidas llegan como `⚠️ PÉRDIDA: TOALLA`, y un
     *      pictograma en un comprobante fiscal no pinta nada.
     *   2. **Todo en mayúsculas, con `mb_strtoupper`.** El ticket usa
     *      `strtoupper`, que trabaja byte a byte y deja «ACCESO NIñOS» a medio
     *      convertir porque la `ñ` ocupa dos bytes en UTF-8. Aquí se hace bien.
     *      Que un comprobante peruano vaya en mayúsculas es además lo normal.
     *   3. Espacios colapsados y recorte al límite del campo.
     */
    private static function descripcion(string $texto, int $limite = 250): string
    {
        // Símbolos, pictogramas y variation selectors fuera; acentos y ñ se quedan.
        $limpio = (string) preg_replace('/[\x{1F000}-\x{1FAFF}\x{2600}-\x{27BF}\x{FE0F}\x{2B00}-\x{2BFF}]/u', '', $texto);
        $limpio = (string) preg_replace('/\s+/u', ' ', $limpio);
        $limpio = mb_strtoupper(trim($limpio), 'UTF-8');

        return $limpio === '' ? 'ITEM' : mb_substr($limpio, 0, $limite);
    }
}
