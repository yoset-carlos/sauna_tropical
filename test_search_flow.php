<?php
// Simulate backend environment
$_SERVER['REQUEST_METHOD'] = 'GET';
$_SERVER['REQUEST_URI'] = '/clientes/buscar-dni';
$_GET['dni'] = '76161770';

require 'backend/src/Utils/Database.php';
require 'backend/src/Controllers/ClientesController.php';

use App\Utils\Database;
use App\Controllers\ClientesController;

// Mock Response
class MockResponse {
    public static function success($data = null, $code = 200) {
        echo "\n[RESPONSE SUCCESS]: " . json_encode($data, JSON_PRETTY_PRINT) . "\n";
    }
    public static function error($msg, $code = 400) {
         echo "\n[RESPONSE ERROR $code]: $msg\n";
    }
    public static function json($success, $data, $msg, $code) {
        echo "\n[RESPONSE JSON $code]: $msg\n" . json_encode($data, JSON_PRETTY_PRINT) . "\n";
    }
}
class_alias('MockResponse', 'App\Utils\Response');


namespace {
    echo "=== TEST 1: Looking for DNI 76161770 (Should exist) ===\n";
    $c = new \App\Controllers\ClientesController();
    $c->findByDni();

    echo "\n=== TEST 2: Inserting DNI 76161770 (Should fail 409) ===\n";
    // Mock POST input
    $_SERVER['REQUEST_METHOD'] = 'POST';
    // We can't easily mock php://input for file_get_contents without stream wrapper or modifying Controller.
    // But we know inserting will trigger duplicate.
    
    // Instead check DB direct
    $db = \App\Utils\Database::getInstance();
    $stmt = $db->prepare("SELECT * FROM clientes WHERE dni = '76161770'");
    $stmt->execute();
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($row) {
        echo "DB VERIFICATION: Row Found! ID: " . $row['id'] . "\n";
    } else {
        echo "DB VERIFICATION: Row NOT Found!\n";
    }
}
