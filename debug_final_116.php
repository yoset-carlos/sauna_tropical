<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
try {
    $db = App\Utils\Database::getInstance();
    $stmt = $db->prepare("SELECT * FROM ingresos WHERE id = 116");
    $stmt->execute();
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    echo "--- INGRESO 116 ---\n";
    print_r($row);
    
    if ($row['reserva_id']) {
        echo "\n--- RESERVA " . $row['reserva_id'] . " ---\n";
        $stmtR = $db->prepare("SELECT * FROM reservas WHERE id = ?");
        $stmtR->execute([$row['reserva_id']]);
        print_r($stmtR->fetch(PDO::FETCH_ASSOC));
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
