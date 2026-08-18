<?php
namespace App\Utils {
    class Response {
        public static function success($data = null, $message = 'Success') {
            echo json_encode(['status' => 'success', 'data' => $data, 'message' => $message]);
        }
    }
}

namespace {
    require 'backend/src/Utils/Database.php';
    require_once 'backend/src/Controllers/CajaController.php';
    use App\Controllers\CajaController;

    echo "--- CHECK MOVIMIENTOS ---\n";
    try {
        $c = new CajaController();
        // Simulate GET default date
        $c->getMovimientos(); 
    } catch (Throwable $e) {
        echo "ERROR: " . $e->getMessage();
    }
}
