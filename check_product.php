<?php
// check_product.php
require_once __DIR__ . '/backend/src/Utils/Database.php';

try {
    $db = App\Utils\Database::getInstance();
    $stmt = $db->prepare("SELECT id, nombre, stock, tipo, activo FROM productos WHERE nombre LIKE ?");
    $stmt->execute(['%Arroz%']);
    $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($products, JSON_PRETTY_PRINT);
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
