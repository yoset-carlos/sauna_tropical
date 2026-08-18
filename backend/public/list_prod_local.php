<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();
$stmt = $db->query("SELECT id, nombre, precio_venta FROM productos WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%'");
echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC), JSON_PRETTY_PRINT);
