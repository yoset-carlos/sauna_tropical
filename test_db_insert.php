<?php
// Correct simulation script
require 'backend/src/Utils/Database.php';

// Mock Response class locally by defining it in a separate file or using eval? 
// No, let's just use the Database directly to test the INSERT that is failing.

use App\Utils\Database;

echo "=== DIRECT DB INSERT TEST ===\n";

try {
    $db = Database::getInstance();
    
    // 1. Validate Schema
    $stmt = $db->query("DESCRIBE sesiones_caja");
    $cols = $stmt->fetchAll(PDO::FETCH_COLUMN);
    echo "Columns: " . implode(', ', $cols) . "\n\n";

    // 2. Prepare Data
    $usuario_id = 1;
    $monto = 50.00;
    $notas = "Debug Test";
    $estado = 'ABIERTA';

    // 3. Try Prepare Statement
    $sql = "INSERT INTO sesiones_caja (usuario_id, monto_inicial, notas_apertura, estado) VALUES (?, ?, ?, 'ABIERTA')";
    echo "Preparing SQL: $sql\n";
    $stmt = $db->prepare($sql);
    
    // 4. Try Execute
    echo "Executing...\n";
    $stmt->execute([$usuario_id, $monto, $notas]);
    
    echo "SUCCESS: Inserted ID " . $db->lastInsertId() . "\n";

} catch (Exception $e) {
    echo "FAILED: " . $e->getMessage() . "\n";
}
