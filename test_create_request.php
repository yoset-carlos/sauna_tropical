<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();

echo "--- TEST: CREAR SOLICITUD ---\n";

$motivo = "Test Motivo " . date('Y-m-d H:i:s');
$solicitante_id = 1; 
$ingreso_id = 1; // Assuming 1 exists for test

try {
    $stmt = $db->prepare("
        INSERT INTO solicitudes_ajustes (ingreso_id, motivo, solicitante_id, monto, tipo) 
        VALUES (?, ?, ?, ?, ?)
    ");
    $stmt->execute([
        $ingreso_id,
        $motivo,
        $solicitante_id,
        0,
        'salida'
    ]);
    $id = $db->lastInsertId();
    echo "Solicitud creada con ID: $id\n";
    
    // Verificar que aparece en Dashboard (PENDIENTE)
    $stmt = $db->query("SELECT id, estado FROM solicitudes_ajustes WHERE id = $id");
    print_r($stmt->fetch(PDO::FETCH_ASSOC));

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}

echo "---------------------------\n";
