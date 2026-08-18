<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';

try {
    date_default_timezone_set('America/Lima');
    $db = App\Utils\Database::getInstance();
    $out = "";
    
    $out .= "PHP current time (Lima): " . date('Y-m-d H:i:s') . "\n";
    
    $stmtDbTime = $db->query("SELECT NOW() as now, @@session.time_zone as tz, @@global.time_zone as gtz");
    $dbTime = $stmtDbTime->fetch();
    $out .= "DB 'NOW()': " . $dbTime['now'] . "\n";
    $out .= "DB Session TZ: " . $dbTime['tz'] . "\n";
    $out .= "DB Global TZ: " . $dbTime['gtz'] . "\n\n";

    $out .= "--- Last 10 Boletas ---\n";
    $stmtB = $db->query("SELECT id, total, created_at, anulada FROM boletas ORDER BY id DESC LIMIT 10");
    foreach($stmtB->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $out .= "ID: {$row['id']} | Total: {$row['total']} | Created: {$row['created_at']} | Anulada: {$row['anulada']}\n";
    }

    $out .= "\n--- Last 10 Ingresos (Pagados al inicio) ---\n";
    $stmtI = $db->query("SELECT id, codigo, monto_pagado_inicio, created_at, pagado_inicio, estado FROM ingresos WHERE pagado_inicio = 1 ORDER BY id DESC LIMIT 10");
    foreach($stmtI->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $out .= "ID: {$row['id']} | Cod: {$row['codigo']} | Paid: {$row['monto_pagado_inicio']} | Created: {$row['created_at']} | Status: {$row['estado']}\n";
    }

    file_put_contents('debug_time_data_results.txt', $out);
    echo "Results in debug_time_data_results.txt\n";

} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
