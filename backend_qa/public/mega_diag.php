<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

echo "--- PRODUCTOS RELACIONADOS ---\n";
$stmt = $db->query("SELECT * FROM productos WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Persona%'");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));

echo "\n--- RECURSOS RELACIONADOS ---\n";
$stmt = $db->query("SELECT * FROM recursos WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%'");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));

echo "\n--- TABLA: tarifas ---\n";
$stmt = $db->query("SELECT * FROM tarifas");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
