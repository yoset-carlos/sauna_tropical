<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
use App\Utils\Database;
use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();

$db = Database::getInstance();

echo "=== VERIFICANDO DATOS PARA REPORTES ===\n\n";

// Check ingresos finalizados
echo "Ingresos FINALIZADOS hoy:\n";
$stmt = $db->query("
    SELECT id, codigo, estado, total, monto_efectivo, monto_yape, fecha_ingreso 
    FROM ingresos 
    WHERE DATE(fecha_ingreso) = CURDATE()
    ORDER BY fecha_ingreso DESC
");
$ingresos = $stmt->fetchAll();
if (empty($ingresos)) {
    echo "  No hay ingresos registrados hoy.\n";
} else {
    foreach ($ingresos as $ing) {
        echo "  ID: {$ing['id']}, Código: {$ing['codigo']}, Estado: {$ing['estado']}, Total: {$ing['total']}, Efectivo: {$ing['monto_efectivo']}, Yape: {$ing['monto_yape']}, Fecha: {$ing['fecha_ingreso']}\n";
    }
}

echo "\n";

// Check boletas
echo "Boletas generadas hoy:\n";
$stmt = $db->query("
    SELECT id, serie, numero, total, metodo_pago, created_at 
    FROM boletas 
    WHERE DATE(created_at) = CURDATE()
    ORDER BY created_at DESC
");
$boletas = $stmt->fetchAll();
if (empty($boletas)) {
    echo "  No hay boletas generadas hoy.\n";
} else {
    foreach ($boletas as $bol) {
        echo "  ID: {$bol['id']}, Serie-Numero: {$bol['serie']}-{$bol['numero']}, Total: {$bol['total']}, Método: {$bol['metodo_pago']}, Fecha: {$bol['created_at']}\n";
    }
}

echo "\n";

// Test the report query
echo "Ejecutando consulta de reportes (último mes):\n";
$inicio = date('Y-m-01');
$fin = date('Y-m-d');
echo "Rango de fechas: $inicio a $fin\n";

$stmt = $db->prepare("
    SELECT 
        DATE(fecha_ingreso) as fecha,
        COUNT(*) as total_ingresos,
        SUM(total) as total_ventas,
        SUM(monto_efectivo) as total_efectivo,
        SUM(monto_yape) as total_yape
    FROM ingresos
    WHERE fecha_ingreso BETWEEN ? AND ?
    AND estado = 'FINALIZADO'
    GROUP BY DATE(fecha_ingreso)
    ORDER BY fecha
");
$stmt->execute([$inicio . ' 00:00:00', $fin . ' 23:59:59']);
$reportData = $stmt->fetchAll();

if (empty($reportData)) {
    echo "  No hay datos en el reporte.\n";
} else {
    echo "  Datos encontrados:\n";
    foreach ($reportData as $row) {
        echo "    Fecha: {$row['fecha']}, Ingresos: {$row['total_ingresos']}, Ventas: {$row['total_ventas']}, Efectivo: {$row['total_efectivo']}, Yape: {$row['total_yape']}\n";
    }
}
