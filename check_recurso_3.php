<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
try {
    $db = App\Utils\Database::getInstance();
    $stmt = $db->query("SELECT * FROM recursos WHERE id = 3");
    print_r($stmt->fetch(PDO::FETCH_ASSOC));
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
