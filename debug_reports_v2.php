<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
use App\Utils\Database;
use Dotenv\Dotenv;
$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();
$db = Database::getInstance();

echo "Date Check:\n";
echo "PHP date('Y-m-d'): " . date('Y-m-d') . "\n";
echo "DB CURDATE(): " . $db->query("SELECT CURDATE()")->fetchColumn() . "\n";

echo "\nCounts for Today (2026-01-25):\n";
$sql = "SELECT estado, COUNT(*) as c FROM ingresos WHERE DATE(fecha_ingreso) = '2026-01-25' GROUP BY estado";
$stmt = $db->query($sql);
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
if (empty($rows)) {
    echo "No records found for today.\n";
} else {
    foreach ($rows as $r) {
        echo "Estado: {$r['estado']} - Count: {$r['c']}\n";
    }
}

echo "\nRecent Ingresos:\n";
$stmt = $db->query("SELECT id, fecha_ingreso, estado FROM ingresos ORDER BY id DESC LIMIT 5");
foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $r) {
    echo "ID: {$r['id']} | Date: {$r['fecha_ingreso']} | Status: {$r['estado']}\n";
}
