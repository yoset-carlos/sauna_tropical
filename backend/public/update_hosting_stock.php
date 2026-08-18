<?php
/**
 * SCRIPT DE ACTUALIZACIÓN DE LÓGICA DE STOCK PARA HOSTING
 * Este script actualiza el archivo ConsumosController.php con la nueva lógica de stock infinito.
 */

$targetFile = __DIR__ . '/../src/Controllers/ConsumosController.php';

$newContent = <<<'PHP'
<?php
// backend/src/Controllers/ConsumosController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;

class ConsumosController
{
    public function store(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance();

        if ((empty($input['ingreso_id']) && empty($input['reserva_id'])) || empty($input['producto_id']) || empty($input['cantidad'])) {
            Response::error('Datos incompletos para el consumo (requiere ingreso_id o reserva_id)', 422);
        }

        try {
            $db->beginTransaction();

            // 1. Obtener datos del producto
            $stmtProd = $db->prepare("SELECT * FROM productos WHERE id = ?");
            $stmtProd->execute([$input['producto_id']]);
            $producto = $stmtProd->fetch();

            if (!$producto) {
                Response::error('Producto no encontrado', 404);
            }

            // 2. Determinar precio según tipo
            $precioUnitario = ($producto['tipo'] === 'ALQUILER') ? $producto['precio_alquiler'] : $producto['precio_venta'];

            // 3. Validar Stock (Solo para VENTA y ALQUILER en RECEPCION, excluyendo cat 3 y 13 que son ilimitados)
            if ($producto['tipo'] !== 'SERVICIO' && $producto['ubicacion'] === 'RECEPCION' && !in_array($producto['categoria_id'], [3, 13]) && $producto['stock'] < $input['cantidad']) {
                Response::error("Stock insuficiente para '{$producto['nombre']}'. Disponibles: {$producto['stock']}", 422);
            }

            $stmt = $db->prepare("
                INSERT INTO consumos (
                    ingreso_id, reserva_id, producto_id, tipo, cantidad, precio_unitario, estado_alquiler
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
            ");

            $stmt->execute([
                $input['ingreso_id'] ?? null,
                $input['reserva_id'] ?? null,
                $input['producto_id'],
                $producto['tipo'],
                $input['cantidad'],
                $precioUnitario,
                ($producto['tipo'] === 'ALQUILER') ? 'EN_USO' : null
            ]);

            $consumoId = $db->lastInsertId();

            // 4. Reducir stock del producto (solo para VENTA y ALQUILER en RECEPCION, no para SERVICIO ni COCINA)
            if ($producto['tipo'] !== 'SERVICIO' && $producto['ubicacion'] === 'RECEPCION') {
                $stmtStock = $db->prepare("
                    UPDATE productos 
                    SET stock = stock - ? 
                    WHERE id = ?
                ");
                $stmtStock->execute([
                    $input['cantidad'],
                    $input['producto_id']
                ]);
            }

            // 5. Si es servicio con tiempo, crear registro en servicios_activos
            if ($producto['tipo'] === 'SERVICIO') {
                $recursoId = $input['recurso_id'] ?? null;
                $stmtServicio = $db->prepare("
                    INSERT INTO servicios_activos (
                        consumo_id, recurso_id, ingreso_id, hora_inicio, hora_fin_estimada, duracion_original, estado
                    ) VALUES (?, ?, ?, NULL, NULL, ?, 'PENDIENTE')
                ");
                
                $duracion = $input['duracion_minutos'] ?? $producto['duracion_minutos'] ?? 60;

                $stmtServicio->execute([
                    $consumoId,
                    $recursoId,
                    $input['ingreso_id'] ?? null,
                    $duracion
                ]);
                
                if (empty($input['ingreso_id']) && !empty($input['reserva_id'])) {
                    $db->prepare("UPDATE servicios_activos SET reserva_id = ? WHERE consumo_id = ?")
                       ->execute([$input['reserva_id'], $consumoId]);
                }
            }
 
            if (!empty($input['ingreso_id'])) {
                $this->updateIngresoTotals($input['ingreso_id']);
            }
 
            $db->commit();
            Response::success(['id' => (int)$consumoId], 201);
 
        } catch (\Exception $e) {
            $db->rollBack();
            Response::error('Error al registrar consumo', 500, $e->getMessage());
        }
    }

    public function iniciarServicio(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        if (empty($input['consumo_id'])) {
            Response::error('ID de consumo requerido', 422);
        }

        $db = Database::getInstance();
        try {
            $db->beginTransaction();

            $stmt = $db->prepare("SELECT * FROM servicios_activos WHERE consumo_id = ?");
            $stmt->execute([$input['consumo_id']]);
            $servicio = $stmt->fetch();

            if (!$servicio) Response::error('Servicio no encontrado', 404);
            if ($servicio['estado'] !== 'PENDIENTE') Response::error('El servicio no está pendiente', 400);

            $duracion = $servicio['duracion_original'];

            $stmtUpd = $db->prepare("
                UPDATE servicios_activos 
                SET estado = 'EN_CURSO', 
                    hora_inicio = NOW(), 
                    hora_fin_estimada = DATE_ADD(NOW(), INTERVAL ? MINUTE)
                WHERE consumo_id = ?
            ");
            $stmtUpd->execute([$duracion, $input['consumo_id']]);

            $db->commit();
            Response::success(['message' => 'Servicio iniciado correctamente']);
        } catch (\Exception $e) {
            $db->rollBack();
            Response::error('Error al iniciar servicio', 500, $e->getMessage());
        }
    }

    public function listByReserva(): void
    {
        $reservaId = $_GET['reserva_id'] ?? null;
        if (!$reservaId) Response::error('ID de reserva requerido', 422);

        $db = Database::getInstance();
        $stmt = $db->prepare("
            SELECT c.*, p.nombre as producto_nombre 
            FROM consumos c
            JOIN productos p ON c.producto_id = p.id
            WHERE c.reserva_id = ?
        ");
        $stmt->execute([$reservaId]);
        Response::success($stmt->fetchAll());
    }

    public function listByIngreso(): void
    {
        $ingresoId = $_GET['ingreso_id'] ?? null;
        if (!$ingresoId) Response::error('ID de ingreso requerido', 422);

        $db = Database::getInstance();
        $stmt = $db->prepare("
            SELECT c.*, p.nombre as producto_nombre 
            FROM consumos c
            JOIN productos p ON c.producto_id = p.id
            WHERE c.ingreso_id = ?
        ");
        $stmt->execute([$ingresoId]);
        Response::success($stmt->fetchAll());
    }

    public function getTimer(): void
    {
        $id = $_GET['id'] ?? null;
        if (!$id) Response::error('ID de consumo requerido', 422);

        $status = \App\Services\TimerService::getTimerStatus((int)$id);
        if (!$status) Response::error('Timer no encontrado', 404);

        Response::success($status);
    }

    public function listTimersByIngreso(): void
    {
        $ingresoId = $_GET['ingreso_id'] ?? null;
        if (!$ingresoId) Response::error('ID de ingreso requerido', 422);

        $timers = \App\Services\TimerService::getActiveTimersByIngreso((int)$ingresoId);
        Response::success($timers);
    }

    public function extender(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        if (empty($input['consumo_id']) || empty($input['minutos'])) {
            Response::error('Datos incompletos', 422);
        }

        $success = \App\Services\TimerService::extenderTiempo(
            (int)$input['consumo_id'],
            (int)$input['minutos'],
            (float)($input['costo'] ?? 0)
        );

        if ($success) {
            Response::success(['message' => 'Tiempo extendido correctamente']);
        } else {
            Response::error('Error al extender tiempo', 500);
        }
    }

    public function getAllActiveTimers(): void
    {
        $timers = \App\Services\TimerService::getAllActiveTimers();
        Response::success($timers);
    }

    public function devolver(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (empty($input['consumo_id']) || empty($input['estado'])) {
            Response::error('ID de consumo y estado requeridos', 422);
        }

        $nuevoEstado = $input['estado']; 
        if (!in_array($nuevoEstado, ['DEVUELTO', 'PERDIDO'])) {
            Response::error('Estado inválido. Use DEVUELTO o PERDIDO', 400);
        }

        $db = Database::getInstance();
        
        try {
            $db->beginTransaction();

            $stmt = $db->prepare("SELECT * FROM consumos WHERE id = ?");
            $stmt->execute([$input['consumo_id']]);
            $consumo = $stmt->fetch();

            if (!$consumo) {
                Response::error('Consumo no encontrado', 404);
            }

            if ($consumo['tipo'] !== 'ALQUILER') {
                Response::error('Este item no es un alquiler', 400);
            }
            
            $stmtUpd = $db->prepare("UPDATE consumos SET estado_alquiler = ? WHERE id = ?");
            $stmtUpd->execute([$nuevoEstado, $input['consumo_id']]);

            $db->commit();
            Response::success(['message' => 'Item actualizado a ' . $nuevoEstado]);

        } catch (\Exception $e) {
            $db->rollBack();
            Response::error('Error al procesar devolución', 500, $e->getMessage());
        }
    }

    public function destroy(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $id = $input['id'] ?? $_GET['id'] ?? null;
        
        if (!$id && preg_match('/\/consumos\/(\d+)/', $_SERVER['REQUEST_URI'], $matches)) {
            $id = $matches[1];
        }

        if (!$id) {
            Response::error('ID de consumo requerido', 422);
        }

        $db = Database::getInstance();
        
        try {
            $db->beginTransaction();

            $stmt = $db->prepare("SELECT * FROM consumos WHERE id = ?");
            $stmt->execute([$id]);
            $consumo = $stmt->fetch();

            if (!$consumo) {
                Response::error('Consumo no encontrado', 404);
            }

            $ingresoId = $consumo['ingreso_id'];

            if ($consumo['tipo'] === 'SERVICIO') {
                $stmtDelServ = $db->prepare("DELETE FROM servicios_activos WHERE consumo_id = ?");
                $stmtDelServ->execute([$id]);
            }

            if ($consumo['tipo'] !== 'SERVICIO') {
                $stmtRestoreStock = $db->prepare("
                    UPDATE productos 
                    SET stock = stock + ? 
                    WHERE id = ?
                ");
                $stmtRestoreStock->execute([
                    $consumo['cantidad'],
                    $consumo['producto_id']
                ]);
            }

            $stmtDel = $db->prepare("DELETE FROM consumos WHERE id = ?");
            $stmtDel->execute([$id]);

            if (!empty($ingresoId)) {
                $this->updateIngresoTotals($ingresoId);
            }

            $db->commit();
            Response::success(['message' => 'Consumo eliminado correctamente']);

        } catch (\Exception $e) {
            $db->rollBack();
            Response::error('Error al eliminar consumo', 500, $e->getMessage());
        }
    }

    public function updateIngresoTotals(int $ingresoId): void
    {
        $db = Database::getInstance();
        
        $stmt = $db->prepare("
            SELECT tipo, SUM(cantidad * precio_unitario) as subtotal
            FROM consumos
            WHERE ingreso_id = ?
            GROUP BY tipo
        ");
        $stmt->execute([$ingresoId]);
        $res = $stmt->fetchAll();

        $subConsumos = 0;
        $subServicios = 0;

        foreach ($res as $row) {
            if ($row['tipo'] === 'VENTA' || $row['tipo'] === 'ALQUILER') {
                $subConsumos += (float)$row['subtotal'];
            } else {
                $subServicios += (float)$row['subtotal'];
            }
        }

        $stmtUpd = $db->prepare("
            UPDATE ingresos 
            SET subtotal_consumos = ?, subtotal_servicios = ?
            WHERE id = ?
        ");
        $stmtUpd->execute([$subConsumos, $subServicios, $ingresoId]);
    }
}
PHP;

if (file_put_contents($targetFile, $newContent)) {
    echo "<h1>✅ Actualización Exitosa</h1>";
    echo "<p>El archivo <b>ConsumosController.php</b> ha sido actualizado con la nueva lógica de stock ilimitado.</p>";
    echo "<p>Recuerda eliminar este script por seguridad.</p>";
} else {
    echo "<h1>❌ Error en la Actualización</h1>";
    echo "<p>No se pudo escribir en el archivo. Verifica los permisos de escritura en la carpeta src/Controllers.</p>";
}
?>
