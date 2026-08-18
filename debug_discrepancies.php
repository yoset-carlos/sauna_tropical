<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';

try {
    $db = App\Utils\Database::getInstance();
    $out = "Checking for discrepancies in boletas (total vs sum of methods)\n";
    
    $stmt = $db->query("
        SELECT id, total, monto_efectivo, monto_yape, monto_plin, monto_transferencia, monto_tarjeta, metodo_pago 
        FROM boletas 
        WHERE ABS(total - (monto_efectivo + monto_yape + monto_plin + monto_transferencia + monto_tarjeta)) > 0.01
        AND anulada = 0
    ");
    $discrepancies = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach($discrepancies as $d) {
        $out .= "ID: {$d['id']} | Total: {$d['total']} | Sum: " . ($d['monto_efectivo'] + $d['monto_yape'] + $d['monto_plin'] + $d['monto_transferencia'] + $d['monto_tarjeta']) . " | Method: {$d['metodo_pago']}\n";
        $out .= "  EF: {$d['monto_efectivo']} | YA: {$d['monto_yape']} | PL: {$d['monto_plin']} | TR: {$d['monto_transferencia']} | TA: {$d['monto_tarjeta']}\n";
    }

    if (empty($discrepancies)) $out .= "No discrepancies found.\n";

    file_put_contents('debug_discrepancies.txt', $out);
    echo "Results in debug_discrepancies.txt\n";

} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
