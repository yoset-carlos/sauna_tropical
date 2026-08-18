<?php
// backend/src/Controllers/ReporteController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;

class ReporteController
{
    public function getVentasDiarias(): void
    {
        $inicio = ($_GET['inicio'] ?? date('Y-m-01')) . ' 00:00:00';
        $fin = ($_GET['fin'] ?? date('Y-m-d')) . ' 23:59:59';

        $db = Database::getInstance();
        
        // 1. Obtener Ventas por día (Boletas)
        $sqlVentas = "
            SELECT 
                DATE(created_at) as fecha,
                COUNT(*) as total_ingresos,
                SUM(total) as total_ventas,
                SUM(monto_efectivo) as total_efectivo,
                SUM(monto_yape) as total_yape,
                SUM(monto_plin) as total_plin,
                SUM(monto_transferencia) as total_transferencia,
                SUM(monto_tarjeta) as total_tarjeta,
                0 as otros_ingresos,
                0 as total_egresos
            FROM boletas
            WHERE created_at BETWEEN ? AND ?
            AND (anulada = 0 OR anulada IS NULL)
            GROUP BY DATE(created_at)
        ";

        // 2. Obtener Movimientos Manuales por día (Caja)
        $sqlMovs = "
            SELECT 
                DATE(created_at) as fecha,
                0 as total_ingresos,
                0 as total_ventas,
                0 as total_efectivo,
                0 as total_yape,
                0 as total_plin,
                0 as total_transferencia,
                0 as total_tarjeta,
                SUM(CASE WHEN tipo = 'INGRESO' THEN monto ELSE 0 END) as otros_ingresos,
                SUM(CASE WHEN tipo = 'EGRESO' THEN monto ELSE 0 END) as total_egresos
            FROM caja_movimientos
            WHERE created_at BETWEEN ? AND ?
            GROUP BY DATE(created_at)
        ";

        // Unimos y agrupamos para consolidar el reporte diario
        $stmt = $db->prepare("
            SELECT 
                fecha,
                SUM(total_ingresos) as total_transacciones,
                SUM(total_ventas) as total_ventas,
                SUM(total_efectivo) as total_efectivo,
                SUM(total_yape) as total_yape,
                SUM(total_plin) as total_plin,
                SUM(total_transferencia) as total_transferencia,
                SUM(total_tarjeta) as total_tarjeta,
                SUM(otros_ingresos) as otros_ingresos,
                SUM(total_egresos) as total_egresos,
                (SUM(total_efectivo) + SUM(total_yape) + SUM(otros_ingresos) - SUM(total_egresos)) as balance_neto
            FROM (
                ($sqlVentas)
                UNION ALL
                ($sqlMovs)
            ) as consolidado
            GROUP BY fecha
            ORDER BY fecha ASC
        ");

        $stmt->execute([$inicio, $fin, $inicio, $fin]);
        Response::success($stmt->fetchAll());
    }

    public function getProductosVendidos(): void
    {
        $inicio = ($_GET['inicio'] ?? date('Y-m-01')) . ' 00:00:00';
        $fin = ($_GET['fin'] ?? date('Y-m-d')) . ' 23:59:59';

        $db = Database::getInstance();
        $stmt = $db->prepare("
            SELECT 
                p.nombre,
                SUM(c.cantidad) as cantidad_vendida,
                SUM(c.total) as total_generado
            FROM consumos c
            JOIN productos p ON c.producto_id = p.id
            JOIN ingresos i ON c.ingreso_id = i.id
            JOIN boletas b ON i.id = b.ingreso_id
            WHERE b.created_at BETWEEN ? AND ?
            AND b.anulada = 0
            GROUP BY p.id, p.nombre
            ORDER BY total_generado DESC
            LIMIT 10
        ");
        $stmt->execute([$inicio, $fin]);
        Response::success($stmt->fetchAll());
    }

    public function getDetalleMovimientos(): void
    {
        $inicio = ($_GET['inicio'] ?? date('Y-m-01')) . ' 00:00:00';
        $fin = ($_GET['fin'] ?? date('Y-m-d')) . ' 23:59:59';

        $db = Database::getInstance();
        $stmt = $db->prepare("
            SELECT 
                b.id,
                b.ingreso_id,
                b.created_at as fecha,
                CONCAT(b.serie, '-', LPAD(b.numero, 8, '0')) as comprobante,
                b.cliente_nombre,
                b.metodo_pago,
                b.monto_efectivo,
                b.monto_yape,
                b.monto_plin,
                b.total
            FROM boletas b
            WHERE b.created_at BETWEEN ? AND ?
            AND b.anulada = 0
            ORDER BY b.created_at DESC
        ");
        $stmt->execute([$inicio, $fin]);
        Response::success($stmt->fetchAll());
    }

    public function getResumenMetodosPago(): void
    {
        $inicio = ($_GET['inicio'] ?? date('Y-m-01')) . ' 00:00:00';
        $fin = ($_GET['fin'] ?? date('Y-m-d')) . ' 23:59:59';

        $db = Database::getInstance();
        
        $stmt = $db->prepare("
            SELECT 
                SUM(monto_efectivo) as Efectivo,
                SUM(monto_yape) as Yape,
                SUM(monto_plin) as Plin,
                SUM(monto_transferencia) as Transferencia,
                SUM(monto_tarjeta) as Tarjeta
            FROM boletas
            WHERE created_at BETWEEN ? AND ?
            AND anulada = 0
        ");
        $stmt->execute([$inicio, $fin]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        $data = [];
        if ($row) {
            foreach ($row as $key => $val) {
                if ((float)$val > 0) {
                    $data[] = ['name' => $key, 'value' => (float)$val];
                }
            }
        }
        
        Response::success($data);
    }

    public function getGerencial(): void
    {
        $inicio = ($_GET['inicio'] ?? date('Y-m-01')) . ' 00:00:00';
        $fin = ($_GET['fin'] ?? date('Y-m-d')) . ' 23:59:59';

        $db = Database::getInstance();
        
        // 1. Dinero (Lo que de verdad importa)
        $stmtDinero = $db->prepare("
            SELECT 
                COALESCE(SUM(b.monto_efectivo), 0) as total_efectivo,
                COALESCE(SUM(b.monto_yape + b.monto_plin + b.monto_transferencia + b.monto_tarjeta), 0) as total_digital
            FROM boletas b
            WHERE b.created_at BETWEEN ? AND ? AND b.anulada = 0
        ");
        $stmtDinero->execute([$inicio, $fin]);
        $dinero = $stmtDinero->fetch(PDO::FETCH_ASSOC);

        $stmtGastos = $db->prepare("
            SELECT COALESCE(SUM(monto), 0) as gastos_urgencia 
            FROM caja_movimientos 
            WHERE created_at BETWEEN ? AND ? AND tipo = 'EGRESO'
        ");
        $stmtGastos->execute([$inicio, $fin]);
        $gastos = $stmtGastos->fetch(PDO::FETCH_ASSOC);

        // 2. Clientes (Horas pico)
        $stmtHoras = $db->prepare("
            SELECT HOUR(created_at) as hora, COUNT(*) as cantidad
            FROM ingresos
            WHERE created_at BETWEEN ? AND ? AND estado != 'ANULADO'
            GROUP BY HOUR(created_at)
            ORDER BY cantidad DESC
            LIMIT 1
        ");
        $stmtHoras->execute([$inicio, $fin]);
        $horaPico = $stmtHoras->fetch(PDO::FETCH_ASSOC);

        $stmtNuevos = $db->prepare("
            SELECT 
                COUNT(*) as total_clientes,
                SUM(CASE WHEN primer_ingreso >= ? THEN 1 ELSE 0 END) as clientes_nuevos
            FROM (
                SELECT cliente_id, MIN(created_at) as primer_ingreso
                FROM ingresos
                WHERE estado != 'ANULADO'
                GROUP BY cliente_id
            ) as t
            JOIN ingresos i ON t.cliente_id = i.cliente_id
            WHERE i.created_at BETWEEN ? AND ? AND i.estado != 'ANULADO'
        ");
        $stmtNuevos->execute([$inicio, $inicio, $fin]);
        $nuevos = $stmtNuevos->fetch(PDO::FETCH_ASSOC);

        // 3. Producto estrella
        $stmtEstrella = $db->prepare("
            SELECT p.nombre, p.tipo, SUM(c.total) as total_ganado
            FROM consumos c
            JOIN productos p ON c.producto_id = p.id
            JOIN ingresos i ON c.ingreso_id = i.id
            WHERE c.created_at BETWEEN ? AND ? AND i.estado != 'ANULADO'
            GROUP BY p.id, p.nombre, p.tipo
            ORDER BY total_ganado DESC
            LIMIT 1
        ");
        $stmtEstrella->execute([$inicio, $fin]);
        $estrella = $stmtEstrella->fetch(PDO::FETCH_ASSOC);

        Response::success([
            'dinero' => [
                'efectivo' => (float)$dinero['total_efectivo'],
                'digital' => (float)$dinero['total_digital'],
                'gastos' => (float)$gastos['gastos_urgencia'],
            ],
            'clientes' => [
                'hora_pico' => $horaPico ? $horaPico['hora'] . ':00' : 'S/D',
                'porcentaje_nuevos' => $nuevos && $nuevos['total_clientes'] > 0 
                    ? round(($nuevos['clientes_nuevos'] / $nuevos['total_clientes']) * 100) 
                    : 0
            ],
            'producto_estrella' => $estrella ? [
                'nombre' => $estrella['nombre'],
                'ganancia' => (float)$estrella['total_ganado']
            ] : null
        ]);
    }
}
