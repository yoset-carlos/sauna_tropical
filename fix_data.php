<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
use App\Utils\Database;
use Dotenv\Dotenv;
$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();
$db = Database::getInstance();

echo "Running data fix...\n";

$sql = "
    SELECT i.id, i.estado
    FROM ingresos i
    JOIN boletas b ON i.id = b.ingreso_id
    WHERE i.fecha_ingreso >= DATE(NOW())
    AND (i.estado IS NULL OR i.estado = '' OR i.estado != 'FINALIZADO')
";

$stmt = $db->query($sql);
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

if (empty($rows)) {
    echo "No inconsistent records found.\n";
} else {
    echo "Found " . count($rows) . " inconsistent records.\n";
    
    // Explicitly update
    foreach ($rows as $r) {
        echo "Fixing ID: {$r['id']} (Current: '{$r['estado']}')\n";
        $db->prepare("UPDATE ingresos SET estado = 'FINALIZADO' WHERE id = ?")->execute([$r['id']]);
    }

    // Verify
    echo "Verifying updates...\n";
    foreach ($rows as $r) {
        $check = $db->query("SELECT estado FROM ingresos WHERE id = " . $r['id'])->fetchColumn();
        echo "ID: {$r['id']} -> New State: '$check'\n";
    }
}
