<?php
require 'backend/src/Utils/Database.php';

use App\Utils\Database;

header('Content-Type: text/plain');

try {
    $db = Database::getInstance();
    $usuario_id = 1;

    echo "=== DB STATE CHECK ===\n";
    
    // Check for ANY open session
    $stmt = $db->query("SELECT * FROM sesiones_caja WHERE estado = 'ABIERTA'");
    $sessions = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (count($sessions) > 0) {
        echo "OPEN SESSION FOUND:\n";
        print_r($sessions);
    } else {
        echo "NO OPEN SESSIONS FOUND IN DB.\n";
    }
    
    // Check the latest session created
    echo "\n=== LATEST SESSION ===\n";
    $stmt = $db->query("SELECT * FROM sesiones_caja ORDER BY id DESC LIMIT 1");
    print_r($stmt->fetch(PDO::FETCH_ASSOC));

} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
