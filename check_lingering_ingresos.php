<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
use App\Utils\Database;

$db = Database::getInstance();
$stmt = $db->query("
    SELECT id, codigo, estado, pagado_inicio, monto_pagado_inicio, total, fecha_ingreso, fecha_salida 
    FROM ingresos 
    WHERE fecha_ingreso >= DATE_SUB(NOW(), INTERVAL 48 HOUR)
    ORDER BY fecha_ingreso DESC
");
$results = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "--- RECENT INGRESOS ---\n";
foreach ($results as $r) {
    echo "ID: {$r['id']} | Codigo: {$r['codigo']} | Estado: {$r['estado']} | PagadoInicio: {$r['pagado_inicio']} | Total: {$r['total']} | Ingreso: {$r['fecha_ingreso']} | Salida: " . ($r['fecha_salida'] ?? 'NULL') . "\n";
}
?>
