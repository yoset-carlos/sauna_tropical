<?php
require 'backend/src/Utils/Database.php';
use App\Utils\Database;

try {
    $db = Database::getInstance();
    $stmt = $db->query("SHOW COLUMNS FROM boletas");
    $cols = $stmt->fetchAll(PDO::FETCH_COLUMN);
    echo "Columns: " . implode(', ', $cols);
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
