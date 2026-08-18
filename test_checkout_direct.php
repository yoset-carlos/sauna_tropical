<?php
// Direct checkout test
require_once __DIR__ . '/backend/vendor/autoload.php';

// Simulate the POST request
$_SERVER['REQUEST_METHOD'] = 'POST';
file_put_contents('php://input', json_encode([
    'ingreso_id' => 3,
    'monto_efectivo' => 43,
    'monto_yape' => 0,
    'recargo_penalidad' => 0
]));

// Capture output
ob_start();

try {
    include __DIR__ . '/backend/public/index.php';
    $output = ob_get_clean();
    echo $output;
} catch (Exception $e) {
    ob_end_clean();
    echo json_encode([
        'error' => $e->getMessage(),
        'file' => $e->getFile(),
        'line' => $e->getLine(),
        'trace' => $e->getTraceAsString()
    ]);
}
