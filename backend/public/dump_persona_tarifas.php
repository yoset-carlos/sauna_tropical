<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

echo "--- BUSCANDO TARIFAS POR PERSONA ---\n";
$stmt = $db->query("SELECT * FROM tarifas WHERE categoria LIKE '%PERSONA%'");
$res = $stmt->fetchAll(PDO::FETCH_ASSOC);
foreach ($res as $r) {
    echo "ID: {$r['id']}, Categoria: {$r['categoria']}, Precio: {$r['precio']}, RecursoID: " . ($r['recurso_id'] ?? 'NULL') . "\n";
}

echo "\n--- BUSCANDO TODOS LOS PRODUCTOS TIPO SERVICIO ---\n";
$stmt = $db->query("SELECT id, nombre, tipo FROM productos WHERE tipo = 'SERVICIO'");
$res = $stmt->fetchAll(PDO::FETCH_ASSOC);
foreach ($res as $r) {
    echo "ID: {$r['id']}, Nombre: {$r['nombre']}, Tipo: {$r['tipo']}\n";
}
