<?php
require 'backend/src/Utils/Database.php';
use App\Utils\Database;

echo "=== MANUAL LOGIC TEST ===\n";

try {
    $db = Database::getInstance();
    $usuario_id = 1;
    
    // 1. Session Actual logic
    $stmt = $db->prepare("SELECT * FROM sesiones_caja WHERE usuario_id = ? AND estado = 'ABIERTA'");
    $stmt->execute([$usuario_id]);
    $sesion = $stmt->fetch(PDO::FETCH_ASSOC);
    
    echo "SESSION DATA:\n";
    echo json_encode($sesion, JSON_PRETTY_PRINT);
    echo "\n";
    
    // 2. Movimientos logic
    $fecha = date('Y-m-d');
    $sql = "
            SELECT 
                b.id,
                CONCAT(b.serie, '-', LPAD(b.numero, 8, '0')) as codigo,
                b.created_at as fecha_hora,
                b.monto_efectivo,
                b.monto_yape,
                b.total,
                b.cliente_nombre
            FROM boletas b
            WHERE DATE(b.created_at) = ?
            ORDER BY b.created_at DESC
    ";
    $stmt = $db->prepare($sql);
    $stmt->execute([$fecha]);
    $movs = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo "MOVIMIENTOS DATA:\n";
    echo json_encode($movs, JSON_PRETTY_PRINT);
    echo "\n";

} catch (Exception $e) {
    echo "ERR: " . $e->getMessage();
}
