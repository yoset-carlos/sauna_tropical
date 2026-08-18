<?php
// check_all_products.php
require_once __DIR__ . '/backend/src/Utils/Database.php';

try {
    $db = App\Utils\Database::getInstance();
    $stmt = $db->query("SELECT id, nombre, stock, tipo, ubicacion, activo FROM productos LIMIT 20");
    $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($products, JSON_PRETTY_PRINT);
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
