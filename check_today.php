<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
use App\Utils\Database;
use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();

$db = Database::getInstance();

echo "Ingresos de hoy por estado:\n";
$stmt = $db->query("
    SELECT estado, COUNT(*) as total 
    FROM ingresos 
    WHERE DATE(fecha_ingreso) = CURDATE() 
    GROUP BY estado
");

while ($row = $stmt->fetch()) {
    echo "  {$row['estado']}: {$row['total']}\n";
}

echo "\nIngresos FINALIZADOS de hoy:\n";
$stmt = $db->query("
    SELECT id, codigo, total, monto_efectivo, monto_yape, estado
    FROM ingresos 
    WHERE DATE(fecha_ingreso) = CURDATE() AND estado = 'FINALIZADO'
    ORDER BY id DESC
");

while ($row = $stmt->fetch()) {
    echo "  ID {$row['id']}: {$row['codigo']} - Total: S/{$row['total']}, Efectivo: S/{$row['monto_efectivo']}, Estado: {$row['estado']}\n";
}
