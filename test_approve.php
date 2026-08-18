<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();

// 1. Create a dummy request
$db->exec("INSERT INTO solicitudes_ajustes (motivo, solicitante_id, monto, tipo, estado) VALUES ('Prueba', 1, 10, 'salida', 'PENDIENTE')");
$id = $db->lastInsertId();
echo "Request created: $id\n";

// 2. Try to approve it
try {
    $stmt = $db->prepare("
        UPDATE solicitudes_ajustes 
        SET estado = 'APROBADA', 
            resuelto_por = ?,
            resuelto_at = NOW(),
            vista_por_solicitante = 0
        WHERE id = ? AND estado = 'PENDIENTE'
    ");
    $stmt->execute([1, $id]);
    echo "Rows updated: " . $stmt->rowCount() . "\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}

// 3. Clean up
$db->exec("DELETE FROM solicitudes_ajustes WHERE id = $id");
echo "Cleaned up\n";
