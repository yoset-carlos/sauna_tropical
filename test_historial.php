<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

echo "--- TESTING getHistorial QUERY ---\n";
try {
    $stmt = $db->query("
        SELECT 
            s.id,
            s.usuario_id,
            s.monto_inicial,
            s.monto_final,
            s.diferencia,
            s.estado,
            s.notas_apertura,
            s.notas_cierre,
            u.username as username_apertura,
            u.username as username_cierre,
            (SELECT COUNT(*) FROM boletas b WHERE b.sesion_caja_id = s.id AND (b.anulada = 0 OR b.anulada IS NULL)) as total_ventas_count,
            (SELECT COUNT(*) FROM caja_movimientos m WHERE m.sesion_caja_id = s.id AND m.tipo = 'EGRESO') as total_egresos_count,
            CASE 
                WHEN s.fecha_apertura IS NULL OR s.fecha_apertura = '0000-00-00 00:00:00' 
                THEN NULL 
                ELSE DATE_FORMAT(s.fecha_apertura, '%Y-%m-%d %H:%i:%s') 
            END as fecha_apertura,
            CASE 
                WHEN s.fecha_cierre IS NULL OR s.fecha_cierre = '0000-00-00 00:00:00' 
                THEN NULL 
                ELSE DATE_FORMAT(s.fecha_cierre, '%Y-%m-%d %H:%i:%s') 
            END as fecha_cierre
        FROM sesiones_caja s
        LEFT JOIN usuarios u ON s.usuario_id = u.id
        ORDER BY s.id DESC
        LIMIT 50
    ");
    $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo "SUCCESS! Found " . count($results) . " sessions.\n";
    foreach ($results as $r) {
        echo "S-{$r['id']} | {$r['estado']} | Ventas: {$r['total_ventas_count']} | Egresos: {$r['total_egresos_count']} | Abre: {$r['fecha_apertura']} | Cierra: {$r['fecha_cierre']} | Final: {$r['monto_final']}\n";
    }
} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}
