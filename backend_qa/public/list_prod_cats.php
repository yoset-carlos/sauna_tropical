<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

echo "--- PRODUCTOS RELACIONADOS ---\n";
$stmt = $db->query("SELECT id, nombre, categoria_id FROM productos WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR id IN (57, 531, 532)");
$prods = $stmt->fetchAll(PDO::FETCH_ASSOC);
foreach ($prods as $p) {
    echo "ID: {$p['id']} | Nombre: {$p['nombre']} | CatID: {$p['categoria_id']}\n";
}
echo "\n--- CATEGORIAS ---\n";
$stmt = $db->query("SELECT id, nombre FROM categorias");
foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $c) {
    echo "ID: {$c['id']} | Nombre: {$c['nombre']}\n";
}
