<?php
// backend/src/Controllers/ProductoController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;
use Exception;

class ProductoController
{
    public function index(): void
    {
        $db = Database::getInstance();
        $stmt = $db->query("
            SELECT p.*, c.nombre as categoria_nombre 
            FROM productos p
            LEFT JOIN categorias_producto c ON p.categoria_id = c.id
            WHERE p.activo = 1
            ORDER BY p.nombre ASC
        ");
        Response::success($stmt->fetchAll());
    }

    public function getCategorias(): void
    {
        $db = Database::getInstance();
        $stmt = $db->query("SELECT * FROM categorias_producto WHERE activo = 1 ORDER BY nombre ASC");
        Response::success($stmt->fetchAll());
    }

    public function store(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance();

        if (empty($input['nombre']) || empty($input['tipo'])) {
            Response::error('Nombre y tipo son requeridos', 400);
            return;
        }

        try {
            file_put_contents(__DIR__ . '/../../producto_input.log', print_r($input, true));
            $stmt = $db->prepare("
                INSERT INTO productos (
                    codigo, nombre, categoria_id, tipo, ubicacion, unidad_medida, descripcion, 
                    precio_venta, precio_alquiler, stock, stock_minimo, activo, duracion_minutos
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
            ");

            $stmt->execute([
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
                !empty($input['duracion_minutos']) ? $input['duracion_minutos'] : null
            ]);

            Response::success(['id' => $db->lastInsertId()], 'Producto creado correctamente');
        } catch (Exception $e) {
            file_put_contents(__DIR__ . '/../../producto_error.log', date('Y-m-d H:i:s') . " - Error creating product: " . $e->getMessage() . "\n", FILE_APPEND);
            Response::error('Error al crear producto: ' . $e->getMessage());
        }
    }

    public function update(): void
    {
        $id = $_GET['id'] ?? null;
        if (!$id) {
            Response::error('ID de producto requerido', 400);
            return;
        }

        $input = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance();

        try {
            // 1. Get current product to compare stock if tracking history
            $stmtCurrent = $db->prepare("SELECT stock FROM productos WHERE id = ?");
            $stmtCurrent->execute([$id]);
            $currentData = $stmtCurrent->fetch();
            $stockAnterior = (float)($currentData['stock'] ?? 0);
            $nuevoStock = (float)($input['stock'] ?? 0);

            $stmt = $db->prepare("
                UPDATE productos SET 
                    codigo = ?, nombre = ?, categoria_id = ?, tipo = ?, ubicacion = ?, unidad_medida = ?,
                    descripcion = ?, precio_venta = ?, precio_alquiler = ?, 
                    stock = ?, stock_minimo = ?, activo = ?, duracion_minutos = ?
                WHERE id = ?
            ");

            $stmt->execute([
                !empty($input['codigo']) ? $input['codigo'] : null,
                $input['nombre'],
                !empty($input['categoria_id']) ? $input['categoria_id'] : null,
                $input['tipo'],
                $input['ubicacion'] ?? 'RECEPCION',
                $input['unidad_medida'] ?? 'UND',
                $input['descripcion'] ?? null,
                !empty($input['precio_venta']) ? $input['precio_venta'] : 0,
                !empty($input['precio_alquiler']) ? $input['precio_alquiler'] : 0,
                $nuevoStock,
                !empty($input['stock_minimo']) ? $input['stock_minimo'] : 5,
                $input['activo'] ?? 1,
                !empty($input['duracion_minutos']) ? $input['duracion_minutos'] : null,
                $id
            ]);

            // 2. If stock changed, record it in history
            if ($stockAnterior != $nuevoStock) {
                $stmtHist = $db->prepare("
                    INSERT INTO historial_stock (
                        producto_id, tipo_movimiento, cantidad, stock_anterior, 
                        stock_actual, motivo, usuario_id
                    ) VALUES (?, 'AJUSTE_MANUAL', ?, ?, ?, 'Actualizacion manual desde formulario', ?)
                ");
                $stmtHist->execute([
                    $id,
                    abs($nuevoStock - $stockAnterior),
                    $stockAnterior,
                    $nuevoStock,
                    $input['usuario_id'] ?? 1
                ]);
            }

            Response::success(null, 'Producto actualizado correctamente');
        } catch (Exception $e) {
            Response::error('Error al actualizar producto: ' . $e->getMessage());
        }
    }

    public function ajustarStock(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance();

        if (empty($input['producto_id']) || !isset($input['cantidad']) || empty($input['tipo_movimiento'])) {
            Response::error('Datos de ajuste incompletos', 400);
            return;
        }

        try {
            $db->beginTransaction();

            // 1. Obtener stock actual
            $stmtProd = $db->prepare("SELECT stock FROM productos WHERE id = ? FOR UPDATE");
            $stmtProd->execute([$input['producto_id']]);
            $producto = $stmtProd->fetch();

            if (!$producto) {
                throw new Exception("Producto no encontrado");
            }

            $stockAnterior = (int)$producto['stock'];
            $cantidad = (int)$input['cantidad'];
            
            // 2. Calcular nuevo stock
            $nuevoStock = ($input['tipo_movimiento'] === 'INGRESO' || ($input['tipo_movimiento'] === 'AJUSTE_MANUAL' && $input['accion'] === 'SUMAR')) 
                ? $stockAnterior + $cantidad 
                : $stockAnterior - $cantidad;

            if ($nuevoStock < 0) {
                throw new Exception("El stock resultante no puede ser negativo");
            }

            // 3. Actualizar stock en productos
            $stmtUpd = $db->prepare("UPDATE productos SET stock = ? WHERE id = ?");
            $stmtUpd->execute([$nuevoStock, $input['producto_id']]);

            // 4. Registrar en historial
            $stmtHist = $db->prepare("
                INSERT INTO historial_stock (
                    producto_id, tipo_movimiento, cantidad, stock_anterior, 
                    stock_actual, motivo, usuario_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            $stmtHist->execute([
                $input['producto_id'],
                $input['tipo_movimiento'],
                $cantidad,
                $stockAnterior,
                $nuevoStock,
                $input['motivo'] ?? 'Ajuste manual',
                $input['usuario_id'] ?? 1
            ]);

            $db->commit();
            Response::success(['nuevo_stock' => $nuevoStock], 'Stock ajustado correctamente');
        } catch (Exception $e) {
            $db->rollBack();
            Response::error('Error al ajustar stock: ' . $e->getMessage());
        }
    }

    public function getAlertasStock(): void
    {
        $db = Database::getInstance();
        $stmt = $db->query("
            SELECT id, nombre, stock, stock_minimo 
            FROM productos 
            WHERE stock <= stock_minimo AND activo = 1 AND tipo NOT IN ('SERVICIO', 'ALQUILER') AND categoria_id != 4
        ");
        Response::success($stmt->fetchAll());
    }

    public function delete(): void
    {
        $id = $_GET['id'] ?? null;
        if (!$id) {
            Response::error('ID de producto requerido', 400);
            return;
        }

        $db = Database::getInstance();
        try {
            $stmt = $db->prepare("UPDATE productos SET activo = 0 WHERE id = ?");
            $stmt->execute([$id]);
            Response::success(null, 'Producto eliminado correctamente');
        } catch (Exception $e) {
            Response::error('Error al eliminar producto: ' . $e->getMessage());
        }
    }
}
