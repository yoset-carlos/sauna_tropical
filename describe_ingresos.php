<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
try {
    $db = App\Utils\Database::getInstance();
    $stmt = $db->query("DESCRIBE ingresos");
    print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
