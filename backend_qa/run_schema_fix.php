<?php
require_once __DIR__ . '/vendor/autoload.php';

use Dotenv\Dotenv;
use App\Controllers\SetupController;
use App\Utils\Response;

// Mock Response to avoid exit
class ResponseMock extends Response {
    public static function success($data = null, $code = 200, array $meta = []): void {
        echo json_encode(['success' => true, 'data' => $data], JSON_PRETTY_PRINT) . PHP_EOL;
    }
    public static function error(string $message, int $code = 400, $data = null): void {
        echo json_encode(['success' => false, 'error' => $message], JSON_PRETTY_PRINT) . PHP_EOL;
    }
}

// Load environment
$dotenv = Dotenv::createImmutable(__DIR__);
$dotenv->safeLoad();

// Run fixSchema
echo "Running Schema Update...\n";
$controller = new SetupController();
$controller->fixSchema();
echo "Done.\n";
