<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
try {
    $db = App\Utils\Database::getInstance();
    $stmt = $db->query("SELECT id, codigo, subtotal_acceso, subtotal_consumos, subtotal_servicios, pagado_inicio, monto_pagado_inicio FROM ingresos WHERE estado = 'ACTIVO'");
    $activos = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo "--- INGRESOS ACTIVOS ---\n";
    foreach($activos as $a) {
        print_r($a);
        $stmtC = $db->prepare("SELECT SUM(total) FROM consumos WHERE ingreso_id = ?");
        $stmtC->execute([$a['id']]);
        $sumConsumos = $stmtC->fetchColumn();
        echo "Sum of consumos.total in DB: " . ($sumConsumos ?: 0) . "\n\n";
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
