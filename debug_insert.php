<?php
require 'backend/src/Utils/Database.php';
use App\Utils\Database;

$dni = '76161770';
$nombre = 'TEST MANUAL';
$email = 'cliente@ejemplo.com';

echo "=== ATTEMPTING INSERT ===\n";
try {
    $db = Database::getInstance();
    $stmt = $db->prepare("INSERT INTO clientes (dni, nombre_completo, email, es_academia) VALUES (?, ?, ?, 0)");
    $stmt->execute([$dni, $nombre, $email]);
    echo "INSERT SUCCESS! ID: " . $db->lastInsertId() . "\n";
} catch (PDOException $e) {
    echo "INSERT FAILED: " . $e->getMessage() . "\n";
    echo "Code: " . $e->getCode() . "\n";
}
