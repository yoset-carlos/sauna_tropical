<?php
require_once __DIR__ . '/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

echo "--- PRODUCTOS ---\n";
$stmt = $db->query("SELECT nombre, duracion_minutos FROM productos WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%'");
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "{$row['nombre']}: {$row['duracion_minutos']}\n";
}

echo "\n--- RECURSOS ---\n";
$stmt = $db->query("SELECT nombre, duracion_default FROM recursos WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%'");
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "{$row['nombre']}: {$row['duracion_default']}\n";
}
