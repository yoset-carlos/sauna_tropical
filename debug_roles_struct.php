<?php
require 'backend/vendor/autoload.php';
require 'backend/src/Utils/Database.php';

use App\Utils\Database;
use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();

$db = Database::getInstance();

echo "--- ESTRUCTURA TABLA ROLES ---\n";
try {
    $stmt = $db->query("DESCRIBE roles");
    $cols = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($cols as $c) {
        echo $c['Field'] . " (" . $c['Type'] . ")\n";
    }
    
    echo "\n--- DATOS DE ROLES ---\n";
    $stmt2 = $db->query("SELECT * FROM roles");
    print_r($stmt2->fetchAll(PDO::FETCH_ASSOC));

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
