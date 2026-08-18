<?php
require 'backend/src/Utils/Database.php';

// Mock DB connection
use App\Utils\Database;

// Helper to capture output
function capture_output($callback) {
    ob_start();
    $callback();
    return ob_get_clean();
}

// We need to simulate the controllers being called.
// Since controllers use `Response::success` which exits or echoes, we need to handle that.
// I will just instantiate controllers and call methods, assuming I can modify Response or catch output.
// Actually, earlier I defined a namespace hack for Response. I'll do that again.

$mock_response_code = <<<'EOT'
namespace App\Utils {
    class Response {
        public static function success($data = null, $message = 'Success') {
            echo json_encode(['status' => 'success', 'data' => $data, 'message' => $message]);
        }
        public static function error($message, $code = 400) {
            echo json_encode(['status' => 'error', 'message' => $message, 'code' => $code]);
        }
    }
}
EOT;

// Evaluate the mock class
eval($mock_response_code);

require_once 'backend/src/Controllers/SesionCajaController.php';
require_once 'backend/src/Controllers/CajaController.php';
require_once 'backend/src/Controllers/BoletasController.php'; // Just in case

use App\Controllers\SesionCajaController;
use App\Controllers\CajaController;

echo "=== DIAGNOSTIC START ===\n";

// 1. Test getSesionActual
echo "\n--- /caja/sesion-actual ---\n";
try {
    $c1 = new SesionCajaController();
    $c1->getSesionActual();
} catch (Throwable $e) {
    echo "CRASH: " . $e->getMessage() . "\n" . $e->getTraceAsString();
}

// 2. Test getMovimientos
echo "\n\n--- /caja/movimientos ---\n";
try {
    $c2 = new CajaController();
    $c2->getMovimientos();
} catch (Throwable $e) {
    echo "CRASH: " . $e->getMessage() . "\n" . $e->getTraceAsString();
}

// 3. Inspect DB Schema for Boletas
echo "\n\n--- Schema Check: boletas ---\n";
try {
    $db = Database::getInstance();
    $stmt = $db->query("DESCRIBE boletas");
    $cols = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($cols as $c) {
        echo "{$c['Field']} ({$c['Type']})\n";
    }
} catch (Exception $e) {
    echo "DB Error: " . $e->getMessage();
}

echo "\n=== DIAGNOSTIC END ===\n";
