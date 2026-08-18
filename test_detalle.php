<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

// Simulate the getDetalleSesion query
$sesionId = 11; // Use a session that has sales

try {
    // 1. Session data
    $stmt = $db->prepare("
        SELECT s.*, u.username as username_apertura, u.nombre_completo as nombre_apertura
        FROM sesiones_caja s
        LEFT JOIN usuarios u ON s.usuario_id = u.id
        WHERE s.id = ?
    ");
    $stmt->execute([$sesionId]);
    $sesion = $stmt->fetch(PDO::FETCH_ASSOC);
    echo "1. Session: " . ($sesion ? "FOUND (ID: {$sesion['id']})" : "NOT FOUND") . "\n";

    // 2. Sales
    $stmtVentas = $db->prepare("
        SELECT 
            COALESCE(SUM(monto_efectivo), 0) as total_efectivo,
            COALESCE(SUM(monto_yape), 0) as total_yape,
            COALESCE(SUM(total), 0) as total_ventas,
            COUNT(*) as cantidad_ventas
        FROM boletas 
        WHERE sesion_caja_id = ? AND (anulada = 0 OR anulada IS NULL)
    ");
    $stmtVentas->execute([$sesionId]);
    $ventas = $stmtVentas->fetch(PDO::FETCH_ASSOC);
    echo "2. Ventas: {$ventas['cantidad_ventas']} boletas, Total: {$ventas['total_ventas']}\n";

    // 3. Movimientos
    $stmtMovs = $db->prepare("
        SELECT 
            COALESCE(SUM(CASE WHEN tipo = 'INGRESO' THEN monto ELSE 0 END), 0) as ingresos_manuales,
            COALESCE(SUM(CASE WHEN tipo = 'EGRESO' THEN monto ELSE 0 END), 0) as egresos_manuales
        FROM caja_movimientos
        WHERE sesion_caja_id = ?
    ");
    $stmtMovs->execute([$sesionId]);
    $movs = $stmtMovs->fetch(PDO::FETCH_ASSOC);
    echo "3. Movimientos: Ing: {$movs['ingresos_manuales']}, Egr: {$movs['egresos_manuales']}\n";

    // 4. Detail
    $stmtDetalle = $db->prepare("
        SELECT 
            b.id, 'VENTA' as tipo_movimiento,
            CONCAT(b.serie, '-', LPAD(b.numero, 8, '0')) as codigo,
            b.created_at as fecha_hora, b.total as monto,
            b.monto_efectivo, b.monto_yape,
            COALESCE(b.cliente_nombre, 'Cliente General') as descripcion,
            'INGRESO' as tipo_flujo
        FROM boletas b
        WHERE b.sesion_caja_id = ? AND (b.anulada = 0 OR b.anulada IS NULL)
        UNION ALL
        SELECT 
            cm.id, cm.tipo as tipo_movimiento,
            CONCAT('MOV-', LPAD(cm.id, 6, '0')) as codigo,
            cm.created_at as fecha_hora, cm.monto,
            CASE WHEN cm.tipo = 'INGRESO' THEN cm.monto ELSE 0 END as monto_efectivo,
            0 as monto_yape,
            cm.concepto as descripcion,
            cm.tipo as tipo_flujo
        FROM caja_movimientos cm
        WHERE cm.sesion_caja_id = ?
        ORDER BY fecha_hora ASC
    ");
    $stmtDetalle->execute([$sesionId, $sesionId]);
    $detalle = $stmtDetalle->fetchAll(PDO::FETCH_ASSOC);
    echo "4. Detalle: " . count($detalle) . " movimientos\n";

    echo "\nALL QUERIES PASSED!\n";
} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
    echo "Line: " . $e->getLine() . "\n";
}
