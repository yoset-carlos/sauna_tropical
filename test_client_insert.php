<?php
require 'backend/src/Utils/Database.php';

use App\Utils\Database;

try {
    $db = Database::getInstance();
    
    echo "=== TESTING CLIENT CREATION ===\n\n";
    
    // Mock data similar to what frontend sends
    $testData = [
        'dni' => '12345678',
        'nombre_completo' => 'TEST USER',
        'telefono' => '987654321',
        'email' => 'test@test.com',
        'direccion' => 'Test Address',
        'es_academia' => false
    ];
    
    echo "Test Data:\n";
    print_r($testData);
    
    // Check table structure
    echo "\n\nTable Structure:\n";
    $stmt = $db->query("DESCRIBE clientes");
    $cols = $stmt->fetchAll(PDO::FETCH_COLUMN);
    echo "Columns: " . implode(', ', $cols) . "\n";
    
    // Try INSERT
    echo "\n\nAttempting INSERT...\n";
    $sql = "INSERT INTO clientes (dni, nombre_completo, telefono, email, direccion, es_academia) 
            VALUES (?, ?, ?, ?, ?, ?)";
    
    $stmt = $db->prepare($sql);
    $result = $stmt->execute([
        $testData['dni'],
        $testData['nombre_completo'],
        $testData['telefono'],
        $testData['email'],
        $testData['direccion'],
        $testData['es_academia'] ? 1 : 0
    ]);
    
    if ($result) {
        echo "SUCCESS! Inserted ID: " . $db->lastInsertId() . "\n";
    } else {
        echo "FAILED\n";
    }

} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
    echo "Code: " . $e->getCode() . "\n";
}
