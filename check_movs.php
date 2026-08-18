<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

echo "--- MOVIMIENTOS DE AYER (2026-02-24) ---\n";
// Try both tables just in case
foreach(['caja_movimientos', 'movimientos_caja'] as $table) {
    echo "Checking $table...\n";
    try {
        $res = $db->query("SELECT * FROM $table WHERE created_at LIKE '2026-02-24%'")->fetchAll(PDO::FETCH_ASSOC);
        echo "Found " . count($res) . " rows.\n";
        foreach ($res as $r) {
            echo "ID: {$r['id']} | Tipo: {$r['tipo']} | Monto: {$r['monto']} | Concepto: {$r['concepto']}\n";
        }
    } catch (Exception $e) { echo "Table $table not found or error.\n"; }
}
