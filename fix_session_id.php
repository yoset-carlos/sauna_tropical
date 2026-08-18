<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
use App\Utils\Database;
use Dotenv\Dotenv;
$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();
$db = Database::getInstance();

$sessionId = 4; // Currently open session
$today = date('Y-m-d');

echo "Linking orphans to Session ID: $sessionId\n";

// 1. Update Boletas
$sqlBoleta = "UPDATE boletas SET sesion_caja_id = ? WHERE DATE(created_at) = ? AND (sesion_caja_id IS NULL OR sesion_caja_id = 0)";
$stmt = $db->prepare($sqlBoleta);
$stmt->execute([$sessionId, $today]);
echo "Updated Boletas: " . $stmt->rowCount() . "\n";

// 2. Update Ingresos
$sqlIngreso = "UPDATE ingresos SET sesion_caja_id = ? WHERE DATE(fecha_ingreso) = ? AND (sesion_caja_id IS NULL OR sesion_caja_id = 0)";
$stmt = $db->prepare($sqlIngreso);
$stmt->execute([$sessionId, $today]);
echo "Updated Ingresos: " . $stmt->rowCount() . "\n";
