<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
use App\Utils\Database;
use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();

$db = Database::getInstance();

// Check estado of ingreso 3
$stmt = $db->query("SELECT id, codigo, estado, total, monto_efectivo, monto_yape, fecha_ingreso, fecha_salida FROM ingresos WHERE id = 3");
$ingreso = $stmt->fetch();

echo "Ingreso ID 3:\n";
print_r($ingreso);

echo "\n\nTodos los ingresos de hoy:\n";
$stmt = $db->query("SELECT id, codigo, estado, total FROM ingresos WHERE DATE(fecha_ingreso) = CURDATE()");
$ingresos = $stmt->fetchAll();
print_r($ingresos);

echo "\n\nIngresos FINALIZADOS de hoy:\n";
$stmt = $db->query("SELECT id, codigo, estado, total FROM ingresos WHERE DATE(fecha_ingreso) = CURDATE() AND estado = 'FINALIZADO'");
$finalizados = $stmt->fetchAll();
print_r($finalizados);
