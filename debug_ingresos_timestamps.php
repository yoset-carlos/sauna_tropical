<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';

try {
    $db = App\Utils\Database::getInstance();
    $out = "Checking ingresos for timestamp issues\n";
    
    $stmt = $db->query("SELECT id, created_at, fecha_ingreso FROM ingresos ORDER BY id DESC LIMIT 20");
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach($rows as $r) {
        $out .= "ID: {$r['id']} | Created: " . ($r['created_at'] ?? 'NULL') . " | FechaIngreso: {$r['fecha_ingreso']}\n";
    }

    $stmt2 = $db->query("SELECT COUNT(*) FROM ingresos WHERE created_at IS NULL OR created_at = '0000-00-00 00:00:00'");
    $out .= "\nInvalid created_at count: " . $stmt2->fetchColumn() . "\n";

    file_put_contents('debug_ingresos_timestamps.txt', $out);
    echo "Results in debug_ingresos_timestamps.txt\n";

} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
