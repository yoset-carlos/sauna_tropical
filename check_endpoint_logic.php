<?php
// Simulate the environment for index.php logic
$_SERVER['REQUEST_METHOD'] = 'GET';
$_SERVER['REQUEST_URI'] = '/clientes/buscar-dni';
$_GET['dni'] = '12345678';

require 'backend/src/Utils/Database.php';
require 'backend/src/Utils/Response.php';
require 'backend/src/Controllers/ClientesController.php';

use App\Controllers\ClientesController;
use App\Utils\Database;

// Mock Response class to capture output instead of exiting
namespace App\Utils {
    class Response {
        public static function success($data = null) {
            echo "SUCCESS:\n";
            print_r($data);
        }
        public static function error($msg, $code = 400) {
            echo "ERROR ($code): $msg\n";
        }
    }
}

namespace {
    echo "=== TESTING findByDni ===\n";
    try {
        $c = new \App\Controllers\ClientesController();
        $c->findByDni();
    } catch (Exception $e) {
        echo "EXCEPTION: " . $e->getMessage();
    }
}
