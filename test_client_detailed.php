<?php
require 'backend/src/Utils/Database.php';

use App\Utils\Database;

try {
    $db = Database::getInstance();
    
    echo "=== CHECKING CLIENTES TABLE ===\n";
    
    // Get detailed column info
    $stmt = $db->query("SHOW FULL COLUMNS FROM clientes");
    $cols = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($cols as $col) {
        echo sprintf(
            "%-20s %-15s %s\n",
            $col['Field'],
            $col['Type'],
            $col['Null'] == 'YES' ? 'NULL' : 'NOT NULL'
        );
    }
    
    echo "\n=== TESTING INSERT WITH ACTUAL REQUEST DATA ===\n";
    
    // Mock the exact data from the image
    $testData = [
        'dni' => '12345678',
        'nombre_completo' => 'GARCIA TANCHIVA, ELIAZAR',
        'telefono' => '987654321',
        'email' => 'cliente@ejemplo.com',
        'direccion' => '329 CARRETERA SINCHIROCA, LORETO - REQUENA - REQUENA',
        'es_academia' => false
    ];
    
    $sql = "INSERT INTO clientes (dni, nombre_completo, telefono, email, direccion, es_academia) 
            VALUES (?, ?, ?, ?, ?, ?)";
    
    $stmt = $db->prepare($sql);
    
    try {
        $stmt->execute([
            $testData['dni'] ?? null,
            $testData['nombre_completo'],
            $testData['telefono'] ?? null,
            $testData['email'] ?? null,
            $testData['direccion'] ?? null,
            $testData['es_academia'] ? 1 : 0
        ]);
        
        echo "SUCCESS! ID: " . $db->lastInsertId() . "\n";
    } catch (PDOException $e) {
        echo "FAILED!\n";
        echo "Error Code: " . $e->getCode() . "\n";
        echo "Error Message: " . $e->getMessage() . "\n";
        echo "SQL State: " . $e->errorInfo[0] . "\n";
    }

} catch (Exception $e) {
    echo "GENERAL ERROR: " . $e->getMessage();
}
