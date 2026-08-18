<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

echo "--- JACUZZIS ---\n";
$stmt = $db->query("SELECT id, nombre, precio FROM recursos WHERE nombre LIKE '%Jacuzzi%'");
while ($r = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "[ID: {$r['id']}] {$r['nombre']} - S/ {$r['precio']}\n";
}

$stmt = $db->query("SELECT id, nombre, precio_venta FROM productos WHERE nombre LIKE '%Jacuzzi%'");
while ($p = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "[ID: {$p['id']}] {$p['nombre']} - S/ {$p['precio_venta']}\n";
}
