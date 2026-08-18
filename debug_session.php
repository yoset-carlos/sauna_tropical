<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
use App\Utils\Database;
use Dotenv\Dotenv;
$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();
$db = Database::getInstance();

echo "--- SESSION CHECK ---\n";
// 1. Get current open session
$stmt = $db->query("SELECT * FROM sesiones_caja WHERE estado = 'ABIERTA'");
$sesion = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$sesion) {
    echo "No open session found.\n";
} else {
    echo "Open Session ID: " . $sesion['id'] . "\n";
    echo "User ID: " . $sesion['usuario_id'] . "\n";
    
    // 2. Check Ingresos for today linked to this session
    $stmtIng = $db->query("SELECT count(*) as count, sum(total) as total FROM ingresos WHERE sesion_caja_id = " . $sesion['id']);
    $resIng = $stmtIng->fetch(PDO::FETCH_ASSOC);
    echo "Ingresos Linked to Session: Count=" . $resIng['count'] . ", Total=" . $resIng['total'] . "\n";
    
    // 3. Check Ingresos for today NOT linked to any session
    $today = date('Y-m-d');
    $stmtOrphan = $db->query("SELECT id, total, estado, sesion_caja_id FROM ingresos WHERE DATE(fecha_ingreso) = '$today' AND (sesion_caja_id IS NULL OR sesion_caja_id = 0)");
    $orphans = $stmtOrphan->fetchAll(PDO::FETCH_ASSOC);
    
    echo "Orphan Ingresos (Today): " . count($orphans) . "\n";
    print_r($orphans);
}
