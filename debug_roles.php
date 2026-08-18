<?php
require 'backend/vendor/autoload.php';
require 'backend/src/Utils/Database.php';

use App\Utils\Database;
use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();

$db = Database::getInstance();

echo "--- ROLES ---\n";
try {
    $stmt = $db->query("SELECT * FROM roles");
    $roles = $stmt->fetchAll(PDO::FETCH_ASSOC);
    print_r($roles);
    
    echo "\n--- USUARIOS ---\n";
    $stmt2 = $db->query("SELECT id, nombre, usuario, rol_id FROM usuarios");
    print_r($stmt2->fetchAll(PDO::FETCH_ASSOC));

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
