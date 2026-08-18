<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
try {
    $db = App\Utils\Database::getInstance();
    echo "--- TARIFAS ---\n";
    $stmtT = $db->query("SELECT * FROM tarifas");
    print_r($stmtT->fetchAll(PDO::FETCH_ASSOC));

    echo "\n--- CONSUMOS ID 116 ---\n";
    $stmtC = $db->prepare("SELECT * FROM consumos WHERE ingreso_id = 116");
    $stmtC->execute();
    print_r($stmtC->fetchAll(PDO::FETCH_ASSOC));

    echo "\n--- BOLETAS ID 116 ---\n";
    $stmtB = $db->prepare("SELECT * FROM boletas WHERE ingreso_id = 116");
    $stmtB->execute();
    print_r($stmtB->fetchAll(PDO::FETCH_ASSOC));
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
