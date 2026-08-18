<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();

ob_start();
echo "--- DIAGNOSTICO DE PERSONAS DENTRO ---\n";

// 1. Ver registros con estado 'ACTIVO'
$stmt = $db->query("
    SELECT id, cliente_id, total_personas, fecha_ingreso, estado, pagado_inicio 
    FROM ingresos 
    WHERE estado = 'ACTIVO' OR estado = 'PENDIENTE_PAGO'
");
$activos = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "Registros ACTIVO/PENDIENTE_PAGO found: " . count($activos) . "\n";
foreach ($activos as $a) {
    echo "ID: {$a['id']}, Cliente: {$a['cliente_id']}, Personas: {$a['total_personas']}, Fecha: {$a['fecha_ingreso']}, Estado: {$a['estado']}\n";
}

// 2. Sumatoria para el dashboard
$stmt = $db->query("SELECT SUM(total_personas) FROM ingresos WHERE estado = 'ACTIVO'");
echo "\nSuma Total (Personas Dentro): " . ($stmt->fetchColumn() ?: 0) . "\n";

// 3. Ver si hay servicios activos pegados
$stmt = $db->query("SELECT id, ingreso_id, recurso_id, estado FROM servicios_activos WHERE estado != 'FINALIZADO' AND estado != 'CANCELADO'");
$servicios = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo "\nServicios Activos/Pendientes: " . count($servicios) . "\n";
foreach ($servicios as $s) {
    echo "ID: {$s['id']}, Ingreso: {$s['ingreso_id']}, Recurso: {$s['recurso_id']}, Estado: {$s['estado']}\n";
}

echo "--------------------------------------\n";
$output = ob_get_clean();
file_put_contents('diag_personas.txt', $output);
echo "Done\n";
