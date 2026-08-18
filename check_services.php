<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
try {
    $db = App\Utils\Database::getInstance();
    $stmt = $db->query("SELECT COUNT(*) FROM consumos WHERE tipo = 'SERVICIO'");
    echo "Total SERVICIO consumos: " . $stmt->fetchColumn() . "\n";
    
    $stmt2 = $db->query("SELECT * FROM consumos WHERE tipo = 'SERVICIO' ORDER BY id DESC LIMIT 5");
    print_r($stmt2->fetchAll(PDO::FETCH_ASSOC));
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
