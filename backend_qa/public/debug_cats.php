<?php
require __DIR__ . '/../src/Utils/Database.php';
require __DIR__ . '/../src/Utils/Response.php';

use App\Utils\Database;

try {
    $db = Database::getInstance();
    $stmt = $db->query("SELECT * FROM categorias_producto");
    $categorias = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo "<h1>Categorias dump:</h1>";
    echo "<pre>";
    print_r($categorias);
    echo "</pre>";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
