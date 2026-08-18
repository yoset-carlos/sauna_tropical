<?php
require_once __DIR__ . '/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

echo "--- RECURSOS FILTRADOS ---\n";
$stmt = $db->query("SELECT * FROM recursos WHERE tipo IN ('DUCHA', 'SILLON') OR nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%'");
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "ID: {$row['id']} | Nombre: '{$row['nombre']}' | Tipo: '{$row['tipo']}' | Duracion: {$row['duracion_default']}\n";
}

echo "\n--- PRODUCTOS FILTRADOS ---\n";
$stmt = $db->query("SELECT id, nombre, tipo, duracion_minutos FROM productos WHERE (tipo = 'SERVICIO' OR nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%')");
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "ID: {$row['id']} | Nombre: '{$row['nombre']}' | Tipo: '{$row['tipo']}' | Duracion: {$row['duracion_minutos']}\n";
}
