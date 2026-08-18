<?php
// Quick test to see what error is happening
require_once __DIR__ . '/backend/vendor/autoload.php';
use App\Utils\Database;
use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();

try {
    $db = Database::getInstance();
    
    // Test the exact query that's failing
    $input = [
        'ingreso_id' => 3,
        'monto_efectivo' => 43,
        'monto_yape' => 0,
        'recargo_penalidad' => 0
    ];
    
    $db->beginTransaction();
    
    $stmtIngreso = $db->prepare("SELECT * FROM ingresos WHERE id = ? AND estado = 'ACTIVO'");
    $stmtIngreso->execute([$input['ingreso_id']]);
    $ingreso = $stmtIngreso->fetch();
    
    if (!$ingreso) {
        echo "Ingreso not found or not ACTIVO\n";
        print_r($db->query("SELECT id, estado FROM ingresos WHERE id = 3")->fetch());
    } else {
        echo "Ingreso found OK\n";
        
        // Try the boleta insert
        $maxNumero = $db->query("SELECT MAX(numero) FROM boletas WHERE serie = 'B001'")->fetchColumn();
        $numero = $maxNumero ? ((int)$maxNumero + 1) : 1;
        echo "Next boleta numero: $numero\n";
    }
    
    $db->rollBack();
    
} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . "\n";
    echo "Line: " . $e->getLine() . "\n";
}
