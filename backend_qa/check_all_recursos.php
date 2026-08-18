<?php
require_once __DIR__ . '/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

echo "--- RECURSOS (COMPLETO) ---\n";
$stmt = $db->query("SELECT id, nombre, tipo, duracion_default FROM recursos");
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
     echo "ID: {$row['id']} | Nombre: '{$row['nombre']}' | Tipo: '{$row['tipo']}' | Duracion: {$row['duracion_default']}\n";
}
