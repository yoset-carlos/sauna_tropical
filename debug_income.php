<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';

try {
    $db = App\Utils\Database::getInstance();
    $out = "";
    
    $out .= "PHP Time: " . date('Y-m-d H:i:s') . "\n";
    $out .= "PHP Timezone: " . date_default_timezone_get() . "\n";
    
    $stmtTime = $db->query("SELECT NOW() as db_now, CURDATE() as db_today");
    $dbTime = $stmtTime->fetch(PDO::FETCH_ASSOC);
    $out .= "DB Now: " . $dbTime['db_now'] . "\n";
    $out .= "DB Today: " . $dbTime['db_today'] . "\n\n";

    $dates = [
        'PHP Yesterday' => date('Y-m-d', strtotime('-1 day')),
        'PHP Today' => date('Y-m-d'),
        'PHP Tomorrow' => date('Y-m-d', strtotime('+1 day')),
        'DB Today' => $dbTime['db_today']
    ];

    foreach($dates as $label => $date) {
        $stmtCaja = $db->prepare("
            SELECT 
                COALESCE(SUM(monto_efectivo),0) as efectivo,
                COALESCE(SUM(monto_yape),0) as yape,
                COALESCE(SUM(monto_plin),0) as plin,
                COALESCE(SUM(monto_transferencia),0) as transferencia,
                COALESCE(SUM(monto_tarjeta),0) as tarjeta,
                COALESCE(SUM(total),0) as total_col,
                COUNT(*) as cant
            FROM boletas 
            WHERE DATE(created_at) = ? AND anulada = 0
        ");
        $stmtCaja->execute([$date]);
        $row = $stmtCaja->fetch(PDO::FETCH_ASSOC);
        $out .= "--- $label ($date) ---\n";
        $out .= "Cant: {$row['cant']}\n";
        $out .= "Total Col: {$row['total_col']}\n";
        $out .= "Sum Methods: " . ($row['efectivo'] + $row['yape'] + $row['plin'] + $row['transferencia'] + $row['tarjeta']) . "\n";
        $out .= "Details: EF:{$row['efectivo']}, YA:{$row['yape']}, PL:{$row['plin']}, TR:{$row['transferencia']}, TA:{$row['tarjeta']}\n\n";
    }

    $out .= "Searching for 118.98 in any total column...\n";
    $stmtSearch = $db->query("SELECT created_at, total, monto_efectivo, monto_yape FROM boletas WHERE total = 118.98 OR monto_efectivo = 118.98 OR monto_yape = 118.98");
    $found = $stmtSearch->fetchAll(PDO::FETCH_ASSOC);
    foreach($found as $f) {
        $out .= "FOUND: {$f['created_at']} | Total: {$f['total']} | EF: {$f['monto_efectivo']} | YA: {$f['monto_yape']}\n";
    }

    file_put_contents('debug_income_results.txt', $out);
    echo "Results in debug_income_results.txt\n";

} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
