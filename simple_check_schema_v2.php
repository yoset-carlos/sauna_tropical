<?php
require 'backend/src/Utils/Database.php';

use App\Utils\Database;

try {
    $db = Database::getInstance();
    $stmt = $db->query("DESCRIBE sesiones_caja");
    print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
