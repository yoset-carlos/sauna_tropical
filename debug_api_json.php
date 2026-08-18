<?php
namespace App\Utils {
    class Response {
        public static function success($data = null, $message = 'Success') {
            echo "STATUS: success\nDATA:\n";
            echo json_encode($data, JSON_PRETTY_PRINT);
            echo "\n";
        }
        public static function error($message, $code = 400) {
            echo "STATUS: error\nMSG: $message\n";
        }
    }
}

namespace {
    require 'backend/src/Utils/Database.php';
    use App\Utils\Database;

    require_once 'backend/src/Controllers/SesionCajaController.php';
    require_once 'backend/src/Controllers/CajaController.php';
    use App\Controllers\SesionCajaController;
    use App\Controllers\CajaController;

    echo "=== GET SESSION ACTUAL ===\n";
    try {
        $c = new SesionCajaController();
        $c->getSesionActual();
    } catch (Throwable $e) { echo "ERR: " . $e->getMessage(); }

    echo "\n=== GET MOVIMIENTOS ===\n";
    try {
        $c = new CajaController();
        $c->getMovimientos();
    } catch (Throwable $e) { echo "ERR: " . $e->getMessage(); }
}
