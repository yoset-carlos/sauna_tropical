<?php
require 'backend/src/Utils/Database.php';

use App\Utils\Database;

header('Content-Type: text/plain');

try {
    $db = Database::getInstance();
    
    echo "Checking ALL Ingresos:\n";
    $stmt = $db->query("SELECT id, estado, created_at FROM ingresos ORDER BY id DESC LIMIT 10");
    print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
    
    echo "\nTotal Ingresos: " . $db->query("SELECT COUNT(*) FROM ingresos")->fetchColumn() . "\n";
    
    echo "\nChecking Boletas Table Schema:\n";
    $stmt = $db->query("DESCRIBE boletas");
    foreach($stmt->fetchAll(PDO::FETCH_ASSOC) as $col) {
        echo "{$col['Field']} ({$col['Type']})\n";
    }

} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
