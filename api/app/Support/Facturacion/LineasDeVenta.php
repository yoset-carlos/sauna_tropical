<?php

declare(strict_types=1);

namespace App\Support\Facturacion;

use App\Support\Db;
use App\Support\TarifaColumnas;

/**
 * El desglose de una venta: accesos, consumos, servicios y pérdidas.
 *
 * Vive aquí porque lo usan dos sitios que **tienen que coincidir**: el ticket
 * que se imprime (`BoletasController::getBoletaDetail`) y la boleta que se
 * declara a SUNAT (`ConstructorPayload`). Si divergen, el papel que se lleva el
 * cliente no dice lo mismo que el XML firmado, y esa diferencia solo se
 * descubre en una fiscalización.
 *
 * ── El contrato de `getBoletaDetail` no se toca ───────────────────────────
 *
 * Ese endpoint está cubierto por cuatro casos del harness, así que su respuesta
 * debe salir byte a byte como salía. Por eso este método devuelve una fila
 * MÁS RICA —con `codigo`, `unidad` y `es_perdida` siempre presentes— y es el
 * controlador quien la proyecta a las tres claves históricas. Los valores y sus
 * tipos se conservan tal cual: `cantidad` y `precio` de los consumos siguen
 * siendo las cadenas que devuelve PDO, no floats, porque así viajaban antes.
 */
final class LineasDeVenta
{
    /**
     * @param  array<string,mixed>  $cabecera  Fila de `boletas` unida a `ingresos`,
     *                                         tal como la arma `getBoletaDetail`.
     * @return list<array<string,mixed>>
     */
    public static function para(array $cabecera): array
    {
        return array_merge(
            self::accesos($cabecera),
            self::consumos($cabecera),
            self::perdidas($cabecera),
        );
    }

    /**
     * Una línea por categoría de tarifa con personas dentro.
     *
     * Ojo con las columnas: son ocho, no cinco, y dos llevan el nombre
     * corrompido (`cantidad_adolecentes`, `cantidad_se_ores`). `TarifaColumnas`
     * es quien sabe traducir cada categoría a la suya; a mano se pierden los
     * adolescentes de la columna con errata.
     */
    private static function accesos(array $cabecera): array
    {
        $lineas = [];

        foreach (Db::all('SELECT categoria, precio FROM tarifas WHERE activo = 1') as $tarifa) {
            $columna = TarifaColumnas::paraCategoria($tarifa['categoria']);
            $cantidad = (int) ($cabecera[$columna] ?? 0);

            if ($cantidad > 0) {
                $lineas[] = [
                    'descripcion' => 'ACCESO ' . strtoupper($tarifa['categoria']),
                    'cantidad'    => $cantidad,
                    'precio'      => (float) $tarifa['precio'],
                    'codigo'      => 'ACCESO-' . self::codigo($tarifa['categoria']),
                    'unidad'      => 'ZZ',
                    'es_perdida'  => false,
                ];
            }
        }

        /*
         * Sin ninguna categoría reconocida pero con importe de acceso cobrado,
         * queda una sola línea genérica. Pasa con ingresos antiguos cuyas
         * columnas `cantidad_*` están a cero.
         */
        if ($lineas === [] && ($cabecera['subtotal_acceso'] ?? 0) > 0) {
            return [[
                'descripcion' => 'Acceso Local',
                'cantidad'    => 1,
                'precio'      => (float) $cabecera['subtotal_acceso'],
                'codigo'      => 'ACCESO',
                'unidad'      => 'ZZ',
                'es_perdida'  => false,
            ]];
        }

        return $lineas;
    }

    /** Bebidas, alquileres y servicios de la cuenta. */
    private static function consumos(array $cabecera): array
    {
        /*
         * El sufijo « (Servicio)» lo ponía un `CONCAT` de MySQL. Se hace en PHP
         * —misma cadena, carácter por carácter— porque las pruebas montan el
         * esquema sobre sqlite, que no tiene esa función. `productos.nombre` es
         * NOT NULL, así que no hay que replicar el `CONCAT(NULL) = NULL` de
         * MySQL.
         */
        $filas = Db::all('
            SELECT p.nombre,
                   co.cantidad,
                   co.precio_unitario as precio,
                   co.producto_id,
                   co.tipo as tipo_consumo
            FROM consumos co
            JOIN productos p ON co.producto_id = p.id
            WHERE co.ingreso_id = ?
        ', [$cabecera['ingreso_id']]);

        $lineas = [];

        foreach ($filas as $fila) {
            $lineas[] = [
                'descripcion' => $fila['tipo_consumo'] === 'SERVICIO'
                    ? $fila['nombre'] . ' (Servicio)'
                    : $fila['nombre'],
                'cantidad'    => $fila['cantidad'],
                'precio'      => $fila['precio'],
                'codigo'      => 'PROD-' . $fila['producto_id'],
                // Un servicio no se entrega en unidades: en el catálogo
                // UN/CEFACT eso es `ZZ`. Un alquiler sí es una prenda física.
                'unidad'      => $fila['tipo_consumo'] === 'SERVICIO' ? 'ZZ' : 'NIU',
                'es_perdida'  => false,
            ];
        }

        return $lineas;
    }

    /** Toallas y llaves que el cliente no devolvió y se le cobran. */
    private static function perdidas(array $cabecera): array
    {
        if (empty($cabecera['detalle_perdidas'])) {
            return [];
        }

        $perdidas = json_decode((string) $cabecera['detalle_perdidas'], true);

        if (!is_array($perdidas)) {
            return [];
        }

        $lineas = [];

        foreach ($perdidas as $perdido) {
            $lineas[] = [
                'descripcion' => '⚠️ PÉRDIDA: ' . ($perdido['nombre'] ?? 'Item perdido'),
                'cantidad'    => (int) ($perdido['cantidad'] ?? 1),
                'precio'      => (float) ($perdido['precio_unitario'] ?? 0),
                'codigo'      => 'PERDIDA',
                'unidad'      => 'NIU',
                'es_perdida'  => true,
            ];
        }

        return $lineas;
    }

    /**
     * «Niños» → `NINOS`. Para el campo `codigo`, que SUNAT limita a 30.
     *
     * Las vocales acentuadas y la `ñ` se traducen a mano en vez de dejárselo a
     * `iconv('ASCII//TRANSLIT')`: su resultado depende de la locale del sistema
     * y en este servidor convertía «Niños» en `NI-NOS`.
     */
    private static function codigo(string $categoria): string
    {
        $ascii = strtr($categoria, [
            'á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n',
            'Á' => 'A', 'É' => 'E', 'Í' => 'I', 'Ó' => 'O', 'Ú' => 'U', 'Ü' => 'U', 'Ñ' => 'N',
        ]);

        $limpio = strtoupper((string) preg_replace('/[^A-Za-z0-9]+/', '-', $ascii));

        return trim($limpio, '-') ?: 'GENERAL';
    }
}
