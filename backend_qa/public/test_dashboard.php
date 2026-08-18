<?php
// backend/public/test_dashboard.php
require_once __DIR__ . '/../vendor/autoload.php';

use App\Controllers\DashboardController;
use App\Utils\Response;

// Mock Response class to capture output instead of exiting
// We need to override it if possible, but Response is static.
// Since we can't easily redeclare the class if it's autoloaded...
// We will just run it and capture the output buffer.

header('Content-Type: text/plain');

echo "--- STARTING CONTROLLER TEST ---\n";

try {
    // 1. Check for .env influence
    $dotenvPresent = file_exists(__DIR__ . '/../.env');
    echo ".env present in backend/? " . ($dotenvPresent ? "YES" : "NO") . "\n";
    
    // 2. Capture Output
    ob_start();
    
    $controller = new DashboardController();
    $controller->getMetrics();
    
    $output = ob_get_clean();
    
    echo "Controller Executed.\n";
    echo "Output Length: " . strlen($output) . "\n";
    echo "Output Preview (First 100 chars): " . substr($output, 0, 100) . "\n";
    
    // 3. Verify JSON
    $decoded = json_decode($output, true);
    if (json_last_error() === JSON_ERROR_NONE) {
        echo "JSON VALID: YES\n";
        echo "Success: " . ($decoded['success'] ? 'YES' : 'NO') . "\n";
        
        if ($decoded['success']) {
            $m = $decoded['data']['metrics'] ?? [];
            echo "--- METRICS CHECK ---\n";
            echo "ingresos_entradas: " . ($m['ingresos_entradas'] ?? 'MISSING') . "\n";
            echo "ingresos_servicios: " . ($m['ingresos_servicios'] ?? 'MISSING') . "\n";
            echo "ventas_productos: " . ($m['ventas_productos'] ?? 'MISSING') . "\n";
            echo "total_caja: " . ($m['total_caja'] ?? 'MISSING') . "\n";
            echo "personas_dentro: " . ($m['personas_dentro'] ?? 'MISSING') . "\n";
        }
    } else {
        echo "JSON VALID: NO (Error: " . json_last_error_msg() . ")\n";
        echo "Raw Output:\n$output\n";
    }

} catch (Exception $e) {
    echo "EXCEPTION: " . $e->getMessage() . "\n";
    echo $e->getTraceAsString();
} catch (Error $e) {
    echo "FATAL ERROR: " . $e->getMessage() . "\n";
    echo $e->getTraceAsString();
}

