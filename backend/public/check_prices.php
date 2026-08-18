<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

echo "--- RECURSOS ---\n";
$stmt = $db->query("SELECT id, nombre, precio FROM recursos WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%'");
while ($r = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "[ID: {$r['id']}] {$r['nombre']}: S/ {$r['precio']}\n";
}

echo "\n--- PRODUCTOS (SERVICIOS) ---\n";
$stmt = $db->query("SELECT id, nombre, precio_venta FROM productos WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%'");
while ($p = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "[ID: {$p['id']}] {$p['nombre']}: S/ {$p['precio_venta']}\n";
}
