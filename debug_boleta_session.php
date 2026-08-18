<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
use App\Utils\Database;
use Dotenv\Dotenv;
$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();
$db = Database::getInstance();

echo "--- BOLETAS SESSION CHECK ---\n";

// Check columns in boletas
$cols = $db->query("DESCRIBE boletas")->fetchAll(PDO::FETCH_COLUMN);
if (in_array('sesion_caja_id', $cols)) {
    echo "Column 'sesion_caja_id' EXISTS in boletas table.\n";
    
    // Check boletas for today
    $today = date('Y-m-d');
    $sql = "SELECT id, ingreso_id, total, sesion_caja_id FROM boletas WHERE DATE(created_at) = '$today'";
    $rows = $db->query($sql)->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($rows, JSON_PRETTY_PRINT);
} else {
    echo "Column 'sesion_caja_id' DOES NOT EXIST in boletas table.\n";
}
