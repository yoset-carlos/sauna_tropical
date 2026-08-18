<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
use App\Utils\Database;
use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();

$db = Database::getInstance();

// Actualizar ingresos con estado NULL
$count1 = $db->exec("UPDATE ingresos SET estado = 'ACTIVO' WHERE estado IS NULL AND fecha_salida IS NULL");
echo "Ingresos actualizados a ACTIVO: $count1\n";

$count2 = $db->exec("UPDATE ingresos SET estado = 'FINALIZADO' WHERE estado IS NULL AND fecha_salida IS NOT NULL");
echo "Ingresos actualizados a FINALIZADO: $count2\n";

echo "\nNuevo estado de ingresos de hoy:\n";
$stmt = $db->query("
    SELECT estado, COUNT(*) as total 
    FROM ingresos 
    WHERE DATE(fecha_ingreso) = CURDATE() 
    GROUP BY estado
");

while ($row = $stmt->fetch()) {
    echo "  {$row['estado']}: {$row['total']}\n";
}
