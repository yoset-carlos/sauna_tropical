<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$prods = $db->query("SELECT id, nombre, precio_venta, categoria_id, tipo, ubicacion FROM productos WHERE nombre LIKE '%Sauna%' OR nombre LIKE '%Jacuzzi%' OR nombre LIKE '%Sill\u00f3n%' OR nombre LIKE '%Ducha%' OR tipo = 'SERVICIO'")->fetchAll(PDO::FETCH_ASSOC);
echo json_encode($prods, JSON_PRETTY_PRINT);
