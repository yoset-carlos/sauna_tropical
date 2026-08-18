<?php
require 'backend/vendor/autoload.php';
require 'backend/src/Utils/Database.php';

use App\Utils\Database;
use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();

$db = Database::getInstance();

try {
    $stmt = $db->query("SELECT id, nombre FROM roles");
    $roles = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($roles as $r) {
        echo "ID: " . $r['id'] . " - Nombre: '" . $r['nombre'] . "'\n";
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
