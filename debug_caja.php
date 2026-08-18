<?php
require 'backend/src/Utils/Database.php';

use App\Utils\Database;

header('Content-Type: text/plain');

echo "=== DB CHECK FOR CAJA ===\n";

try {
    $db = Database::getInstance();
    
    // Check schema
    echo "\nTable sessions_caja Schema:\n";
    try {
        $stmt = $db->query("DESCRIBE sesiones_caja");
        $cols = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($cols as $col) {
            echo "{$col['Field']} - {$col['Type']}\n";
        }
    } catch (Exception $e) {
        echo "DESCRIBE failed: " . $e->getMessage() . "\n";
    }

    // Try manual insert
    echo "\nAttempting manual insert...\n";
    $usuario_id = 1;
    $monto = 100.00;
    $notas = "Manual Test";
    
    // Clean up first if any open
    $db->query("UPDATE sesiones_caja SET estado = 'CERRADA' WHERE usuario_id = $usuario_id AND estado = 'ABIERTA'");
    
    $stmt = $db->prepare("
        INSERT INTO sesiones_caja (usuario_id, monto_inicial, notas_apertura, estado) 
        VALUES (?, ?, ?, 'ABIERTA')
    ");
    
    try {
        $stmt->execute([$usuario_id, $monto, $notas]);
        echo "Insert SUCCESS! Last ID: " . $db->lastInsertId() . "\n";
    } catch (Exception $e) {
        echo "Insert FAILED: " . $e->getMessage() . "\n";
    }

} catch (Exception $e) {
    echo "General Error: " . $e->getMessage();
}
