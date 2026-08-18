<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();

echo "CATEGORIAS:\n";
$cats = $db->query("SELECT * FROM categorias")->fetchAll(PDO::FETCH_ASSOC);
foreach ($cats as $cat) {
    echo "ID: {$cat['id']} | Nombre: {$cat['nombre']} | Ubicacion: " . ($cat['ubicacion'] ?? 'NULL') . "\n";
}

echo "\nPRODUCTOS SERVICIOS/TIMERS:\n";
$prods = $db->query("SELECT * FROM productos WHERE tipo = 'SERVICIO' OR nombre LIKE '%Sauna%' OR nombre LIKE '%Jacuzzi%' OR nombre LIKE '%Sillón%' OR nombre LIKE '%Ducha%'")->fetchAll(PDO::FETCH_ASSOC);
foreach ($prods as $p) {
    echo "ID: {$p['id']} | Nombre: {$p['nombre']} | Precio: {$p['precio_venta']} | CatID: {$p['categoria_id']} | Tipo: {$p['tipo']}\n";
}
