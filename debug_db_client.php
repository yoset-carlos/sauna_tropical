<?php
require 'backend/src/Utils/Database.php';
use App\Utils\Database;

$dni = '76161770';

echo "=== INSPECTING DNI: $dni ===\n";

try {
    $db = Database::getInstance();
    
    // 1. Check exact match
    $stmt = $db->prepare("SELECT * FROM clientes WHERE dni = ?");
    $stmt->execute([$dni]);
    $client = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($client) {
        echo "FOUND (Exact Match):\n";
        print_r($client);
    } else {
        echo "NOT FOUND (Exact Match)\n";
    }

    // 2. Check with whitespace
    $stmt = $db->prepare("SELECT * FROM clientes WHERE TRIM(dni) = ?");
    $stmt->execute([$dni]);
    $clientTrim = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($clientTrim) {
        echo "FOUND (Trimmed):\n";
        print_r($clientTrim);
    }

    // 3. Check for any other unique constraints violation?
    // Maybe email or phone is duplicating?
    // Let's list all unique keys later if needed.

} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}
