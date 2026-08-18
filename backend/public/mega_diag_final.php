<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

echo "--- PRODUCTOS DETALLE ---\n";
$stmt = $db->query("SELECT id, nombre, tipo, precio_venta, recurso_id FROM productos WHERE (nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%') AND activo = 1");
$res = $stmt->fetchAll(PDO::FETCH_ASSOC);
foreach ($res as $r) {
    echo "ID: {$r['id']}, Nombre: {$r['nombre']}, Tipo: {$r['tipo']}, Precio: {$r['precio_venta']}, RecursoID: {$r['recurso_id']}\n";
}

echo "\n--- RECURSOS DETALLE ---\n";
$stmt = $db->query("SELECT id, nombre, tipo, precio FROM recursos WHERE (nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%') AND activo = 1");
$res = $stmt->fetchAll(PDO::FETCH_ASSOC);
foreach ($res as $r) {
    echo "ID: {$r['id']}, Nombre: {$r['nombre']}, Tipo: {$r['tipo']}, Precio: {$r['precio']}\n";
}

echo "\n--- TARIFAS DETALLE ---\n";
$stmt = $db->query("SELECT * FROM tarifas WHERE activo = 1");
$res = $stmt->fetchAll(PDO::FETCH_ASSOC);
foreach ($res as $r) {
    echo "ID: {$r['id']}, Categoria: {$r['categoria']}, Precio: {$r['precio']}, RecursoID: " . ($r['recurso_id'] ?? 'NULL') . "\n";
}
