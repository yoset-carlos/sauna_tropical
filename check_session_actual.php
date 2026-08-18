<?php
require 'backend/src/Utils/Database.php';

use App\Utils\Database;

// Mock session actual
echo "=== CHECKING SESSION ACTUAL ===\n";
try {
    $db = Database::getInstance();
    $usuario_id = 1;
    
    $stmt = $db->prepare("SELECT * FROM sesiones_caja WHERE usuario_id = ? AND estado = 'ABIERTA'");
    $stmt->execute([$usuario_id]);
    $sesion = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($sesion) {
        echo "FOUND OPEN SESSION: ID {$sesion['id']}\n";
        print_r($sesion);
    } else {
        echo "NO OPEN SESSION FOUND.\n";
    }
} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage();
}
