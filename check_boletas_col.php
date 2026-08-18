<?php
require 'backend/src/Utils/Database.php';

use App\Utils\Database;

header('Content-Type: text/plain');

try {
    $db = Database::getInstance();
    $stmt = $db->query("DESCRIBE boletas");
    $cols = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($cols as $col) {
        if ($col['Field'] === 'numero') {
            echo "Column 'numero' type is: " . $col['Type'] . "\n";
        }
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
