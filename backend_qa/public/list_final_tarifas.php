<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

echo "--- LISTA DE CATEGORÍAS EN tarifas ---\n";
$stmt = $db->query("SELECT id, categoria, precio FROM tarifas");
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "ID: {$row['id']} | Cat: {$row['categoria']} | Precio: {$row['precio']}\n";
}
