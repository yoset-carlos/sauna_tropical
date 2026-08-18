<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Support\Actor;
use App\Support\Db;
use App\Support\Legacy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

/*
 * No importar `Illuminate\Support\Facades\DB`: chocaría con `App\Support\Db`
 * porque PHP no distingue mayúsculas en los nombres de clase.
 */

/**
 * Inventario: productos, stock e historial de movimientos.
 *
 * Aquí conviven varias definiciones incompatibles de la misma idea, y se
 * conservan todas porque cambiar cualquiera altera saldos de inventario:
 *
 *   - "stock bajo" en `getAlertasStock()`: excluye SERVICIO, ALQUILER y la
 *     categoría 4, mientras que `DashboardController` usa `tipo IN (VENTA,
 *     ALQUILER)`. Dos endpoints, dos respuestas distintas para la misma pregunta.
 *   - `ajustarStock()` es el ÚNICO camino que bloquea la fila (`FOR UPDATE`) y
 *     prohíbe stock negativo. `update()` escribe el stock directamente, sin
 *     bloqueo ni validación, así que puede pisar un descuento concurrente.
 *
 * Ver el landmine D-4 en HALLAZGOS.md.
 */
final class ProductoController extends Controller
{
    /** GET /productos */
    public function index(): JsonResponse
    {
        return Legacy::success(Db::all("
            SELECT p.*, c.nombre as categoria_nombre
            FROM productos p
            LEFT JOIN categorias_producto c ON p.categoria_id = c.id
            WHERE p.activo = 1
            ORDER BY p.nombre ASC
        "));
    }

    /** GET /productos/alertas */
    public function alertas(): JsonResponse
    {
        return Legacy::success(Db::all("
            SELECT id, nombre, stock, stock_minimo
            FROM productos
            WHERE stock <= stock_minimo AND activo = 1 AND tipo NOT IN ('SERVICIO', 'ALQUILER') AND categoria_id != 4
        "));
    }

    /** POST /productos */
    public function store(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true) ?: [];

        if (empty($input['nombre']) || empty($input['tipo'])) {
            // 400, no 422: el legacy usa `Response::error(..., 400)` aquí.
            throw ApiException::make('Nombre y tipo son requeridos', 400);
        }

        /*
         * DESVIACIÓN DELIBERADA: no se portan los dos volcados de depuración.
         *
         * El legacy escribe `backend/producto_input.log` con un print_r del
         * cuerpo en CADA alta de producto (sin FILE_APPEND, así que se pisa a sí
         * mismo), y `producto_error.log` cuando falla. Es depuración olvidada que
         * escribe a disco en cada petición. Se elimina, igual que se hizo con el
         * debug_log.txt de ClientesController en la fase A4.
         */

        try {
            $id = Db::insert("
                INSERT INTO productos (
                    codigo, nombre, categoria_id, tipo, ubicacion, unidad_medida, descripcion,
                    precio_venta, precio_alquiler, stock, stock_minimo, activo, duracion_minutos
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
            ", [
                !empty($input['codigo']) ? $input['codigo'] : null,
                $input['nombre'],
                !empty($input['categoria_id']) ? $input['categoria_id'] : null,
                $input['tipo'],
                $input['ubicacion'] ?? 'RECEPCION',
                $input['unidad_medida'] ?? 'UND',
                $input['descripcion'] ?? null,
                !empty($input['precio_venta']) ? $input['precio_venta'] : 0,
                !empty($input['precio_alquiler']) ? $input['precio_alquiler'] : 0,
                !empty($input['stock']) ? $input['stock'] : 0,
                !empty($input['stock_minimo']) ? $input['stock_minimo'] : 5,
                !empty($input['duracion_minutos']) ? $input['duracion_minutos'] : null,
            ]);

            // `id` sale como CADENA, igual que `PDO::lastInsertId()`.
            return Legacy::success(['id' => $id], 'Producto creado correctamente');
        } catch (Throwable $e) {
            report($e);
            // Sin estado explícito: el legacy cae al 400 por defecto de error().
            throw ApiException::make('Error al crear producto: ' . $e->getMessage());
        }
    }

    /** POST /productos/update?id=N */
    public function update(Request $request): JsonResponse
    {
        $id = $request->query('id');
        if (!$id) {
            throw ApiException::make('ID de producto requerido', 400);
        }

        $input = json_decode($request->getContent(), true) ?: [];

        try {
            // OJO: el legacy NO comprueba que el producto exista. Con un id
            // inexistente el UPDATE no afecta a ninguna fila y aun así responde
            // 200 «Producto actualizado correctamente». Se conserva.
            $actual = Db::one('SELECT stock FROM productos WHERE id = ?', [$id]);
            $stockAnterior = (float) ($actual['stock'] ?? 0);
            $nuevoStock    = (float) ($input['stock'] ?? 0);

            Db::run("
                UPDATE productos SET
                    codigo = ?, nombre = ?, categoria_id = ?, tipo = ?, ubicacion = ?, unidad_medida = ?,
                    descripcion = ?, precio_venta = ?, precio_alquiler = ?,
                    stock = ?, stock_minimo = ?, activo = ?, duracion_minutos = ?
                WHERE id = ?
            ", [
                !empty($input['codigo']) ? $input['codigo'] : null,
                $input['nombre'] ?? null,
                !empty($input['categoria_id']) ? $input['categoria_id'] : null,
                $input['tipo'] ?? null,
                $input['ubicacion'] ?? 'RECEPCION',
                $input['unidad_medida'] ?? 'UND',
                $input['descripcion'] ?? null,
                !empty($input['precio_venta']) ? $input['precio_venta'] : 0,
                !empty($input['precio_alquiler']) ? $input['precio_alquiler'] : 0,
                $nuevoStock,
                !empty($input['stock_minimo']) ? $input['stock_minimo'] : 5,
                $input['activo'] ?? 1,
                !empty($input['duracion_minutos']) ? $input['duracion_minutos'] : null,
                $id,
            ]);

            if ($stockAnterior != $nuevoStock) {
                Db::insert("
                    INSERT INTO historial_stock (
                        producto_id, tipo_movimiento, cantidad, stock_anterior,
                        stock_actual, motivo, usuario_id
                    ) VALUES (?, 'AJUSTE_MANUAL', ?, ?, ?, 'Actualizacion manual desde formulario', ?)
                ", [
                    $id,
                    abs($nuevoStock - $stockAnterior),
                    $stockAnterior,
                    $nuevoStock,
                    Actor::id($input),
                ]);
            }

            return Legacy::success(null, 'Producto actualizado correctamente');
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al actualizar producto: ' . $e->getMessage());
        }
    }

    /** POST /productos/ajuste-stock */
    public function ajustarStock(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true) ?: [];

        if (empty($input['producto_id']) || !isset($input['cantidad']) || empty($input['tipo_movimiento'])) {
            throw ApiException::make('Datos de ajuste incompletos', 400);
        }

        try {
            $nuevoStock = \Illuminate\Support\Facades\DB::transaction(function () use ($input) {
                // Único punto del sistema que bloquea la fila antes de tocar stock.
                $producto = Db::one('SELECT stock FROM productos WHERE id = ? FOR UPDATE', [$input['producto_id']]);

                if (!$producto) {
                    throw new \RuntimeException('Producto no encontrado');
                }

                $stockAnterior = (int) $producto['stock'];
                $cantidad      = (int) $input['cantidad'];

                // El `$input['accion']` solo se evalúa si el tipo es AJUSTE_MANUAL,
                // por el cortocircuito del &&. Si falta ahí, el legacy avisa.
                $suma = $input['tipo_movimiento'] === 'INGRESO'
                    || ($input['tipo_movimiento'] === 'AJUSTE_MANUAL' && ($input['accion'] ?? null) === 'SUMAR');

                $nuevo = $suma ? $stockAnterior + $cantidad : $stockAnterior - $cantidad;

                if ($nuevo < 0) {
                    throw new \RuntimeException('El stock resultante no puede ser negativo');
                }

                Db::run('UPDATE productos SET stock = ? WHERE id = ?', [$nuevo, $input['producto_id']]);

                Db::insert("
                    INSERT INTO historial_stock (
                        producto_id, tipo_movimiento, cantidad, stock_anterior,
                        stock_actual, motivo, usuario_id
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                ", [
                    $input['producto_id'],
                    $input['tipo_movimiento'],
                    $cantidad,
                    $stockAnterior,
                    $nuevo,
                    $input['motivo'] ?? 'Ajuste manual',
                    Actor::id($input),
                ]);

                return $nuevo;
            }, 1);
        } catch (Throwable $e) {
            // El legacy envuelve TODO fallo en este mensaje y estado 400,
            // incluidos «Producto no encontrado» y el stock negativo.
            throw ApiException::make('Error al ajustar stock: ' . $e->getMessage());
        }

        return Legacy::success(['nuevo_stock' => $nuevoStock], 'Stock ajustado correctamente');
    }

    /** POST|DELETE /productos/delete?id=N — borrado lógico. */
    public function delete(Request $request): JsonResponse
    {
        $id = $request->query('id');
        if (!$id) {
            throw ApiException::make('ID de producto requerido', 400);
        }

        try {
            Db::run('UPDATE productos SET activo = 0 WHERE id = ?', [$id]);

            return Legacy::success(null, 'Producto eliminado correctamente');
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al eliminar producto: ' . $e->getMessage());
        }
    }
}
