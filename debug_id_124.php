<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
try {
    $db = App\Utils\Database::getInstance();
    $stmt = $db->prepare("SELECT * FROM ingresos WHERE id = 124");
    $stmt->execute();
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    echo "--- INGRESO 124 ---\n";
    print_r($row);
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
