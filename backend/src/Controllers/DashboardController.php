<?php
// backend/src/Controllers/DashboardController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;

class DashboardController
{
    public function getMetrics(): void
    {
        // 0. Set local timezone for Peru
        date_default_timezone_set('America/Lima');
        
        $db = Database::getInstance();
        $today = date('Y-m-d');

        // 0b. Obtener sesión de caja actualmente abierta
        $stmtSesionActiva = $db->query("
            SELECT id, monto_inicial 
            FROM sesiones_caja 
            WHERE estado = 'ABIERTA' 
            ORDER BY id DESC LIMIT 1
        ");
        $sesionActiva = $stmtSesionActiva->fetch();
        $sesionActivaId = $sesionActiva ? (int)$sesionActiva['id'] : null;
        $cajaAbierta = $sesionActiva ? true : false;
        $montoInicial = $sesionActiva ? (float)$sesionActiva['monto_inicial'] : 0;

        // 1. Ingresos de la sesión activa por método de pago
        if ($sesionActivaId) {
            $stmtCaja = $db->prepare("
                SELECT 
                    COALESCE(SUM(monto_efectivo), 0) as efectivo,
                    COALESCE(SUM(monto_yape), 0) as yape,
                    COALESCE(SUM(monto_plin), 0) as plin,
                    COALESCE(SUM(monto_transferencia), 0) as transferencia,
                    COALESCE(SUM(monto_tarjeta), 0) as tarjeta,
                    COUNT(*) as total_transacciones
                FROM boletas 
                WHERE sesion_caja_id = ? AND (anulada = 0 OR anulada IS NULL)
            ");
            $stmtCaja->execute([$sesionActivaId]);
            $caja = $stmtCaja->fetch();
        } else {
            $caja = ['efectivo' => 0, 'yape' => 0, 'plin' => 0, 'transferencia' => 0, 'tarjeta' => 0, 'total_transacciones' => 0];
        }

        $stmtServicios = $db->query("
            SELECT COUNT(*) as activos 
            FROM servicios_activos 
            WHERE estado IN ('EN_CURSO', 'POR_VENCER', 'VENCIDO', 'PENDIENTE')
            AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
        ");
        $servicios = $stmtServicios->fetch();

        $stmtCuentas = $db->query("
            SELECT 
                COUNT(*) as cuentas,
                SUM(total_personas) as personas
            FROM ingresos 
            WHERE estado = 'ACTIVO'
            AND fecha_ingreso >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
        ");
        $cuentas = $stmtCuentas->fetch();

        // 4. Alertas de stock bajo - Lista detallada
        $stmtStock = $db->query("
            SELECT COUNT(*) as bajo_stock
            FROM productos
            WHERE stock <= stock_minimo AND activo = 1 AND tipo IN ('VENTA', 'ALQUILER')
        ");
        $stock = $stmtStock->fetch();

        // 4b. Obtener productos con stock bajo (detalles)
        $stmtStockDetalle = $db->query("
            SELECT id, nombre, stock, stock_minimo, tipo, ubicacion
            FROM productos
            WHERE stock <= stock_minimo AND activo = 1 AND tipo IN ('VENTA', 'ALQUILER')
            ORDER BY stock ASC
            LIMIT 10
        ");
        $productosStockBajo = $stmtStockDetalle->fetchAll();

        // 5. Solicitudes de ajuste pendientes
        $stmtSolicitudes = $db->query("
            SELECT 
                sa.id,
                sa.ingreso_id,
                sa.motivo,
                sa.created_at,
                COALESCE(c.nombre_completo, 'Ajuste de Caja') as cliente_nombre,
                COALESCE(i.total, sa.monto) as monto,
                u.nombre_completo as solicitante_nombre,
                COALESCE(sa.tipo, 'salida') as tipo
            FROM solicitudes_ajustes sa
            LEFT JOIN ingresos i ON sa.ingreso_id = i.id
            LEFT JOIN clientes c ON i.cliente_id = c.id
            LEFT JOIN usuarios u ON sa.solicitante_id = u.id
            WHERE sa.estado = 'PENDIENTE'
            ORDER BY sa.created_at DESC
            LIMIT 10
        ");
        $solicitudesPendientes = $stmtSolicitudes->fetchAll();

        // 6. Datos para gráfico de servicios hoy (por tipo)
        $stmtChart = $db->prepare("
            SELECT r.tipo, COUNT(*) as cantidad
            FROM servicios_activos sa
            JOIN recursos r ON sa.recurso_id = r.id
            WHERE DATE(sa.created_at) = ?
            GROUP BY r.tipo
        ");
        $stmtChart->execute([$today]);
        $chartData = $stmtChart->fetchAll();

        // 7. Totales de la sesión activa para el gráfico de barras del Dashboard
        if ($sesionActivaId) {
            $stmtTotales = $db->prepare("
                SELECT 
                    COALESCE(SUM(CASE WHEN total > 0 THEN total ELSE 0 END), 0) as total_ventas
                FROM boletas 
                WHERE sesion_caja_id = ? AND (anulada = 0 OR anulada IS NULL)
            ");
            $stmtTotales->execute([$sesionActivaId]);
            $totalVentasReal = (float)$stmtTotales->fetchColumn();
        } else {
            $totalVentasReal = 0;
        }

        // 8. Total Caja = total de boletas de la sesión activa
        $totalRealHoy = $totalVentasReal;

        // 10. Desglose detallado para el gráfico del Dashboard (por sesión activa)
        if ($sesionActivaId) {
            $stmtDesglose = $db->prepare("
                SELECT 
                    COALESCE(SUM(i.subtotal_acceso), 0) as entradas,
                    COALESCE(SUM(i.subtotal_servicios), 0) as servicios,
                    COALESCE(SUM(i.subtotal_consumos), 0) as productos
                FROM ingresos i
                JOIN boletas b ON i.id = b.ingreso_id
                WHERE b.sesion_caja_id = ? AND b.anulada = 0
            ");
            $stmtDesglose->execute([$sesionActivaId]);
            $desglose = $stmtDesglose->fetch();
        } else {
            $desglose = ['entradas' => 0, 'servicios' => 0, 'productos' => 0];
        }

        Response::success([
            'metrics' => [
                'ingresos_hoy' => [
                    'efectivo' => (float)($caja['efectivo'] ?? 0),
                    'yape' => (float)($caja['yape'] ?? 0),
                    'plin' => (float)($caja['plin'] ?? 0),
                    'transferencia' => (float)($caja['transferencia'] ?? 0),
                    'tarjeta' => (float)($caja['tarjeta'] ?? 0),
                    'total' => (float)$totalRealHoy
                ],
                'servicios_activos' => (int)($servicios['activos'] ?? 0),
                'cuentas_activas' => (int)($cuentas['cuentas'] ?? 0),
                'personas_dentro' => (int)($cuentas['personas'] ?? 0),
                'alertas_stock' => (int)($stock['bajo_stock'] ?? 0),
                'productos_stock_bajo' => $productosStockBajo,
                'solicitudes_pendientes' => $solicitudesPendientes,
                'ingresos_entradas' => (float)$desglose['entradas'],
                'ingresos_servicios' => (float)$desglose['servicios'],
                'ventas_productos' => (float)$desglose['productos'],
                'total_caja' => (float)$totalRealHoy,
                'caja_abierta' => $cajaAbierta,
                'monto_inicial' => $montoInicial
            ],
            'chart_data' => $chartData
        ]);
    }
}
