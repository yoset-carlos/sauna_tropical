<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

function dumpTable($db, $tableName) {
    echo "--- $tableName ---\n";
    $stmt = $db->query("SELECT * FROM $tableName");
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($rows as $row) {
        echo json_encode($row) . "\n";
    }
    echo "\n";
}

dumpTable($db, 'recursos');
dumpTable($db, 'productos');
