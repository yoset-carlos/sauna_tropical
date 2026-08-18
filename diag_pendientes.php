<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();

echo "--- DIAGNOSTICO DE SOLICITUDES PENDIENTES ---\n";

// 1. Conteo total de solicitudes por estado
$stmt = $db->query("SELECT estado, COUNT(*) as total FROM solicitudes_ajustes GROUP BY estado");
echo "Ventas de solicitudes por estado:\n";
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));

// 2. Detalles de las ultimas 5 solicitudes PENDIENTES
$stmt = $db->query("SELECT id, ingreso_id, motivo, solicitante_id, created_at FROM solicitudes_ajustes WHERE estado = 'PENDIENTE' ORDER BY id DESC LIMIT 5");
echo "\nDetalle de ultimas 5 pendientes:\n";
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));

// 3. Verificar si el dashboard las ve
$stmt = $db->query("
    SELECT COUNT(*) 
    FROM solicitudes_ajustes sa
    WHERE sa.estado = 'PENDIENTE'
");
echo "\nConteo total PENDIENTES (Dashboard Query base): " . $stmt->fetchColumn() . "\n";

echo "-------------------------------------------\n";
