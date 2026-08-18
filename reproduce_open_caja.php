<?php
require 'backend/src/Utils/Database.php';
require 'backend/src/Utils/Response.php';
require 'backend/src/Controllers/SesionCajaController.php';

// Mock Response class to capture output instead of exiting
namespace App\Utils {
    class Response {
        public static function success($data = null, $message = 'Success') {
            echo "SUCCESS: " . json_encode(['data' => $data, 'message' => $message]) . "\n";
        }
        public static function error($message, $code = 400) {
            echo "ERROR ($code): $message\n";
        }
    }
}

namespace {
    use App\Controllers\SesionCajaController;
    
    // Simulate input
    $_POST = []; // Not used, uses php://input
    
    // We need to mock php://input. Since we can't easily do that for file_get_contents('php://input') in CLI without external help or modifying code,
    // I will instantiate the controller and call a modified version or just copy the logic here to test.
    
    // BETTER APPROACH: specific test script that copies the logic of the controller to debug lines.
    
    echo "=== TESTING OPEN CAJA ===\n";
    
    try {
        $db = App\Utils\Database::getInstance();
        $usuario_id = 1;
        
        // 1. Check if session exists
        $stmt = $db->prepare("SELECT id FROM sesiones_caja WHERE usuario_id = ? AND estado = 'ABIERTA'");
        $stmt->execute([$usuario_id]);
        if ($stmt->fetch()) {
            echo "Session already open for user $usuario_id\n";
        } else {
            echo "No open session found. Proceeding to insert...\n";
            
            // 2. Try insert
            $stmt = $db->prepare("
                INSERT INTO sesiones_caja (usuario_id, monto_inicial, notas_apertura, estado) 
                VALUES (?, ?, ?, 'ABIERTA')
            ");
            // Mock data
            $monto = 100;
            $notas = "Test opening";
            
            $stmt->execute([$usuario_id, $monto, $notas]);
            echo "Insert successful! ID: " . $db->lastInsertId() . "\n";
            
            // Rollback for test - wait, Database class likely doesn't expose transaction methods specifically or we just let it be.
            // Actually, let's just see if it fails.
        }
    } catch (Exception $e) {
        echo "EXCEPTION: " . $e->getMessage() . "\n";
        echo "Trace:\n" . $e->getTraceAsString() . "\n";
    }
}
