<?php
require 'backend/src/Utils/Database.php';

use App\Utils\Database;

echo "=== MANUAL SQL TEST ===\n";

try {
    $db = Database::getInstance();
    $fecha = date('Y-m-d');
    
    echo "Querying for date: $fecha\n";
    
    // The query I put in CajaController
    $sql = "
            SELECT 
                b.id,
                CONCAT(b.serie, '-', LPAD(b.numero, 8, '0')) as codigo,
                b.created_at as fecha_hora,
                b.monto_efectivo,
                b.monto_yape,
                b.total,
                c.nombre_completo as cliente_nombre
            FROM boletas b
            LEFT JOIN clientes c ON b.cliente_id = c.id
            WHERE DATE(b.created_at) = ?
            ORDER BY b.created_at DESC
    ";
    
    $stmt = $db->prepare($sql);
    $stmt->execute([$fecha]);
    $res = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo "Result (JSON):\n";
    echo json_encode($res, JSON_PRETTY_PRINT);

} catch (Exception $e) {
    echo "SQL ERROR: " . $e->getMessage();
}
