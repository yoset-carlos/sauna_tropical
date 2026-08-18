<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
try {
    $db = App\Utils\Database::getInstance();
    $stmt = $db->query("SHOW CREATE TABLE consumos");
    $create = $stmt->fetchColumn(1);
    file_put_contents('consumos_create.txt', $create);
    echo "Done. Results in consumos_create.txt\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
