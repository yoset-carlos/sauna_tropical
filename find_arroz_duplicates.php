<?php
// find_arroz_duplicates.php
require_once __DIR__ . '/backend/src/Utils/Database.php';

try {
    $db = App\Utils\Database::getInstance();
    $stmt = $db->query("SELECT id, nombre, stock, ubicacion FROM productos WHERE nombre LIKE '%Arroz%'");
    $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
    $out = "";
    foreach($products as $p) {
        $out .= "ID:{$p['id']} | Name:{$p['nombre']} | Loc:{$p['ubicacion']}\n";
    }
    file_put_contents('product_list.txt', $out);
    echo "Done. Results in product_list.txt\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
