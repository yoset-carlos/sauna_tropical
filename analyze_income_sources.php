<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';

try {
    date_default_timezone_set('America/Lima');
    $db = App\Utils\Database::getInstance();
    $today = date('Y-m-d');
    $out = "Income Analysis for $today\n\n";

    // 1. Suma de Boletas
    $stmtBoletas = $db->prepare("SELECT SUM(total) as total FROM boletas WHERE DATE(created_at) = ? AND anulada = 0");
    $stmtBoletas->execute([$today]);
    $totalBoletas = (float)$stmtBoletas->fetchColumn();
    $out .= "Total from Boletas: " . number_format($totalBoletas, 2) . "\n";

    // 2. Suma de Pagos al Inicio (Entrance Fees)
    $stmtIngresos = $db->prepare("SELECT SUM(monto_pagado_inicio) as total FROM ingresos WHERE DATE(fecha_ingreso) = ? AND pagado_inicio = 1 AND estado != 'ANULADO'");
    $stmtIngresos->execute([$today]);
    $totalInicio = (float)$stmtIngresos->fetchColumn();
    $out .= "Total from Initial Payments (Ingresos): " . number_format($totalInicio, 2) . "\n";

    $out .= "Estimated Total Income: " . number_format($totalBoletas + $totalInicio, 2) . "\n\n";

    // 3. Ver ingresos de hoy que fueron pagados al inicio
    $stmtList = $db->prepare("SELECT id, codigo, subtotal_acceso, monto_pagado_inicio, estado FROM ingresos WHERE DATE(fecha_ingreso) = ? AND pagado_inicio = 1");
    $stmtList->execute([$today]);
    $out .= "Ingresos with Initial Payment today:\n";
    foreach($stmtList->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $out .= "ID: {$row['id']} | Cod: {$row['codigo']} | Acceso: {$row['subtotal_acceso']} | Paid: {$row['monto_pagado_inicio']} | Status: {$row['estado']}\n";
    }

    file_put_contents('income_source_comparison.txt', $out);
    echo "Results in income_source_comparison.txt\n";

} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
