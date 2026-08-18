<?php
// check_cocina.php
require_once __DIR__ . '/backend/src/Utils/Database.php';

try {
    $db = App\Utils\Database::getInstance();
    $stmt = $db->query("SELECT id, nombre, stock, tipo, ubicacion FROM productos WHERE ubicacion = 'COCINA' OR nombre LIKE '%Arroz%'");
    $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach($products as $p) {
        echo "{$p['id']} | {$p['nombre']} | stock:{$p['stock']} | type:{$p['tipo']} | loc:{$p['ubicacion']}\n";
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
