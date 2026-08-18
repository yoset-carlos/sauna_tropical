<?php
require 'backend/src/Utils/Database.php';

use App\Utils\Database;

try {
    $db = Database::getInstance();
    $usuario_id = 1;
    
    // Force close everything
    $sql = "UPDATE sesiones_caja SET estado = 'CERRADA', fecha_cierre = NOW(), notas_cierre = 'Force closed by debug' WHERE usuario_id = ? AND estado = 'ABIERTA'";
    $stmt = $db->prepare($sql);
    $stmt->execute([$usuario_id]);
    
    echo "Force closed " . $stmt->rowCount() . " sessions for user $usuario_id.\n";
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
