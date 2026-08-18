<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

echo "--- COLUMNAS DE tarifas ---\n";
$stmt = $db->query("SHOW COLUMNS FROM tarifas");
$cols = $stmt->fetchAll(PDO::FETCH_ASSOC);
foreach ($cols as $c) {
    echo "- " . $c['Field'] . " (" . $c['Type'] . ")\n";
}

echo "\n--- CONTENIDO DE tarifas ---\n";
$stmt = $db->query("SELECT * FROM tarifas");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
