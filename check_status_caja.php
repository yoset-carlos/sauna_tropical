<?php
require 'backend/src/Utils/Database.php';

use App\Utils\Database;

header('Content-Type: text/plain');

try {
    $db = Database::getInstance();
    $usuario_id = 1;
    
    echo "=== CHECKING OPEN SESSIONS FOR USER $usuario_id ===\n";
    $stmt = $db->prepare("SELECT id, usuario_id, estado, created_at, fecha_apertura FROM sesiones_caja WHERE usuario_id = ? AND estado = 'ABIERTA'");
    $stmt->execute([$usuario_id]);
    $sessions = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (count($sessions) > 0) {
        echo "FOUND " . count($sessions) . " OPEN SESSION(S):\n";
        print_r($sessions);
    } else {
        echo "NO OPEN SESSIONS FOUND.\n";
    }
    
    echo "\n=== RECENT SESSIONS ===\n";
    $stmt = $db->query("SELECT id, usuario_id, estado, created_at FROM sesiones_caja ORDER BY id DESC LIMIT 5");
    print_r($stmt->fetchAll(PDO::FETCH_ASSOC));

} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
