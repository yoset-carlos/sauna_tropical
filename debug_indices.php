<?php
require 'backend/src/Utils/Database.php';
use App\Utils\Database;

echo "=== CLIENTES TABLE INDICES ===\n";
try {
    $db = Database::getInstance();
    $stmt = $db->query("SHOW INDEX FROM clientes");
    $indices = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($indices as $idx) {
        if ($idx['Non_unique'] == 0) {
            echo "UNIQUE KEY: " . $idx['Key_name'] . " ON COLUMN: " . $idx['Column_name'] . "\n";
        }
    }
} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage();
}
