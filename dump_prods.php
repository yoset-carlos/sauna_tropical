<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$cats = $db->query("SELECT * FROM categorias WHERE id = 3 OR nombre LIKE '%Servicio%'")->fetchAll(PDO::FETCH_ASSOC);
echo "CATEGORIAS:\n";
print_r($cats);
$prods = $db->query("SELECT * FROM productos WHERE tipo = 'SERVICIO' OR categoria_id IN (SELECT id FROM categorias WHERE nombre LIKE '%Servicio%')")->fetchAll(PDO::FETCH_ASSOC);
echo "\nPRODUCTOS:\n";
print_r($prods);
