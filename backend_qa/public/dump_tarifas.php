<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

echo "--- ESTRUCTURA DE tarifas ---\n";
$stmt = $db->query("DESCRIBE tarifas");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));

echo "\n--- CONTENIDO DE tarifas ---\n";
$stmt = $db->query("SELECT * FROM tarifas");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
