<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

echo "--- LISTA DE RECURSOS ---\n";
$stmt = $db->query("SELECT id, nombre, tipo, precio, activo FROM recursos ORDER BY id ASC");
while ($r = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "[ID: {$r['id']}] {$r['nombre']} ({$r['tipo']}) - S/ {$r['precio']} - Activo: {$r['activo']}\n";
}

echo "\n--- LISTA DE PRODUCTOS ---\n";
$stmt = $db->query("SELECT id, nombre, tipo, precio_venta, activo FROM productos ORDER BY id ASC");
while ($p = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "[ID: {$p['id']}] {$p['nombre']} ({$p['tipo']}) - S/ {$p['precio_venta']} - Activo: {$p['activo']}\n";
}
