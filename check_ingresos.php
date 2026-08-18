<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

echo "--- INGRESOS DE AYER (2026-02-24) ---\n";
$ingresos = $db->query("SELECT id, fecha_ingreso, fecha_salida, estado, total_acumulado FROM ingresos WHERE fecha_ingreso LIKE '2026-02-24%'")->fetchAll(PDO::FETCH_ASSOC);
echo "Encontrados " . count($ingresos) . " ingresos.\n";
foreach ($ingresos as $i) {
    echo "ID: {$i['id']} | Ingreso: {$i['fecha_ingreso']} | Salida: {$i['fecha_salida']} | Estado: {$i['estado']} | Total: {$i['total_acumulado']}\n";
}

echo "\n--- CUENTAS ACTIVAS (ESTADO != 'FINALIZADO') ---\n";
$activos = $db->query("SELECT id, fecha_ingreso, estado FROM ingresos WHERE estado != 'FINALIZADO'")->fetchAll(PDO::FETCH_ASSOC);
foreach ($activos as $a) {
    echo "ID: {$a['id']} | Ingreso: {$a['fecha_ingreso']} | Estado: {$a['estado']}\n";
}
