<?php
require_once __DIR__ . '/backend/vendor/autoload.php';

use App\Utils\Database;
use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();

$db = Database::getInstance();

echo "Current Server Time: " . date('Y-m-d H:i:s') . "\n";
echo "Database Time (NOW): " . $db->query("SELECT NOW()")->fetchColumn() . "\n";

echo "\n--- INGRESOS (Last 10) ---\n";
$stmt = $db->query("SELECT id, fecha_ingreso, estado, total, metodo_pago FROM ingresos ORDER BY id DESC LIMIT 10");
$ingresos = $stmt->fetchAll(PDO::FETCH_ASSOC);
print_r($ingresos);

echo "\n--- INGRESOS TODAY (FINALIZADO) ---\n";
$stmt = $db->query("SELECT COUNT(*) FROM ingresos WHERE DATE(fecha_ingreso) = CURDATE() AND estado = 'FINALIZADO'");
echo "Count: " . $stmt->fetchColumn() . "\n";

echo "\n--- CONSUMOS (Last 5) ---\n";
$stmt = $db->query("SELECT * FROM consumos ORDER BY id DESC LIMIT 5");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));

