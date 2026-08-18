<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();
$stmt = $db->query("SHOW COLUMNS FROM productos");
$columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
foreach ($columns as $column) {
    echo "Field: {$column['Field']}, Type: {$column['Type']}\n";
}
