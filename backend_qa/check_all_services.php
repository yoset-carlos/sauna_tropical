<?php
require_once __DIR__ . '/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

echo "--- PRODUCTOS (TIPO SERVICIO) ---\n";
$stmt = $db->query("SELECT id, nombre, tipo, duracion_minutos FROM productos WHERE tipo = 'SERVICIO'");
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "ID: {$row['id']} | Nombre: '{$row['nombre']}' | Duracion: {$row['duracion_minutos']}\n";
}

echo "\n--- RECURSOS ---\n";
$stmt = $db->query("SELECT id, nombre, tipo, duracion_default FROM recursos");
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
     echo "ID: {$row['id']} | Nombre: '{$row['nombre']}' | Duracion: {$row['duracion_default']}\n";
}
