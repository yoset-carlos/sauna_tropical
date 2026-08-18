<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

echo "--- TABLA: categorias ---\n";
$stmt = $db->query("SELECT id, nombre FROM categorias");
$cats = $stmt->fetchAll(PDO::FETCH_ASSOC);
foreach ($cats as $c) {
    echo "ID: {$c['id']} | Nombre: {$c['nombre']}\n";
}

echo "\n--- PRODUCTOS Y SUS CATEGORÍAS ---\n";
$stmt = $db->query("SELECT p.id, p.nombre, p.categoria_id, c.nombre as cat_nombre FROM productos p LEFT JOIN categorias c ON p.categoria_id = c.id WHERE p.nombre LIKE '%Ducha%' OR p.nombre LIKE '%Sillon%' OR p.nombre LIKE '%Persona%'");
$prods = $stmt->fetchAll(PDO::FETCH_ASSOC);
foreach ($prods as $p) {
    echo "ID: {$p['id']} | Nombre: {$p['nombre']} | CatID: {$p['categoria_id']} | CatNombre: {$p['cat_nombre']}\n";
}

echo "\n--- TARIFAS (Derecho de Ingreso) ---\n";
$stmt = $db->query("SELECT * FROM tarifas");
$tarifas = $stmt->fetchAll(PDO::FETCH_ASSOC);
foreach ($tarifas as $t) {
    echo "ID: {$t['id']} | Categoria: {$t['categoria']} | Precio: {$t['precio']}\n";
}
