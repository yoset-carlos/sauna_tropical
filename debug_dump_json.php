<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();

$cats = $db->query("SELECT * FROM categorias")->fetchAll(PDO::FETCH_ASSOC);
$prods = $db->query("SELECT * FROM productos WHERE tipo = 'SERVICIO' OR nombre LIKE '%Sauna%' OR nombre LIKE '%Jacuzzi%' OR nombre LIKE '%Sillón%' OR nombre LIKE '%Ducha%'")->fetchAll(PDO::FETCH_ASSOC);

file_put_contents('db_dump.json', json_encode(['categorias' => $cats, 'productos' => $prods], JSON_PRETTY_PRINT));
echo "Dumped to db_dump.json\n";
