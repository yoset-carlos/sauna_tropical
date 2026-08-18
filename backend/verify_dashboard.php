<?php
// backend/verify_dashboard.php
require_once __DIR__ . '/vendor/autoload.php';

use Dotenv\Dotenv;
use App\Controllers\DashboardController;
use App\Utils\Response;

// Load environment
$dotenv = Dotenv::createImmutable(__DIR__);
$dotenv->safeLoad();

// Mock Response to not exit
class ResponseMock extends Response {
    public static function json(bool $success, $data = null, ?string $message = null, int $code = 200, array $meta = []): void {
        echo json_encode([
            'success' => $success,
            'data' => $data,
            'message' => $message,
            'code' => $code
        ], JSON_PRETTY_PRINT);
        // Do not exit
    }
}

// Override Response with Mock if possible, but Response is a static class... 
// I'll just run it and catch output.

try {
    $controller = new DashboardController();
    $controller->getMetrics();
} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage();
}
