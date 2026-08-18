<?php
// Simulate the environment for the controller
require 'backend/src/Utils/Database.php';
require 'backend/src/Utils/Response.php';
require 'backend/src/Controllers/SesionCajaController.php';

// Mock Response class to capture output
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
    
    // Mock php://input
    // We can't easily mock file_get_contents('php://input') for the controller without using a library or stream wrapper.
    // Instead we will subclass the controller or just modify the way we call it?
    // Let's manually set the data variable if we were inside the controller, but since we are calling a method that reads input...
    
    // ALTERNATIVE: Use a stream wrapper to mock php://input
    class InputStream {
        private $string;
        private $position;
        public function stream_open($path, $mode, $options, &$opened_path) {
            $this->string = $GLOBALS['mock_input'];
            $this->position = 0;
            return true;
        }
        public function stream_read($count) {
            $ret = substr($this->string, $this->position, $count);
            $this->position += strlen($ret);
            return $ret;
        }
        public function stream_eof() {
            return $this->position >= strlen($this->string);
        }
        public function stream_stat() {
            return [];
        }
    }
    
    stream_wrapper_unregister("php");
    stream_wrapper_register("php", "InputStream");
    
    // Test Case 1: Close any existing session for user 1 first
    $db = App\Utils\Database::getInstance();
    $db->query("UPDATE sesiones_caja SET estado = 'CERRADA' WHERE usuario_id = 1 AND estado = 'ABIERTA'");
    
    // Test Case 2: Open Session
    $GLOBALS['mock_input'] = json_encode([
        'monto_inicial' => 50.00,
        'notas_apertura' => 'Debug script opening'
    ]);
    
    echo "=== SIMULATING OPEN CAJA ===\n";
    $controller = new SesionCajaController();
    $controller->abrir();
    
    stream_wrapper_restore("php");
}
