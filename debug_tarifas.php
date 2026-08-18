<?php
require 'backend/src/Utils/Database.php';
use App\Utils\Database;

echo "=== TARIFAS VIGENTES ===\n";
try {
    $db = Database::getInstance();
    $stmt = $db->query("SELECT id, categoria, precio FROM tarifas WHERE activo = 1");
    $tarifas = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($tarifas as $t) {
        echo "ID: " . $t['id'] . " | CAT: ['" . $t['categoria'] . "'] | PRECIO: " . $t['precio'] . "\n";
    }
} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage();
}
