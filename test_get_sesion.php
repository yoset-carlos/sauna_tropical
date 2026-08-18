<?php
require 'backend/src/Utils/Database.php';
require 'backend/src/Utils/Response.php';
require 'backend/src/Controllers/SesionCajaController.php';

// Mock Response class to capture output
namespace App\Utils {
    class Response {
        public static function success($data = null, $message = 'Success') {
            echo "RESPONSE SUCCESS: " . json_encode(['data' => $data, 'message' => $message]) . "\n";
        }
        public static function error($message, $code = 400) {
            echo "RESPONSE ERROR: $message\n";
        }
    }
}

namespace {
    use App\Controllers\SesionCajaController;
    
    echo "=== TESTING getSesionActual ===\n";
    try {
        $controller = new SesionCajaController();
        $controller->getSesionActual();
    } catch (Exception $e) {
        echo "EXCEPTION: " . $e->getMessage() . "\n";
    }
}
