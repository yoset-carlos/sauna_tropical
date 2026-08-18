<?php
require 'backend/src/Utils/Database.php';

use App\Utils\Database;

header('Content-Type: text/plain');

try {
    $db = Database::getInstance();
    
    echo "Checking Active Ingresos:\n";
    $stmt = $db->query("SELECT * FROM ingresos WHERE estado = 'ACTIVO' LIMIT 1");
    $ingreso = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($ingreso) {
        print_r($ingreso);
        
        // Also check if there is an open session
        echo "\nChecking Open Session:\n";
        $stmtSesion = $db->query("SELECT * FROM sesiones_caja WHERE estado = 'ABIERTA' LIMIT 1");
        print_r($stmtSesion->fetch(PDO::FETCH_ASSOC));
    } else {
        echo "No ACTIVE ingresos found.\n";
    }

} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
