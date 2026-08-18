<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
try {
    $db = App\Utils\Database::getInstance();
    $db->beginTransaction();
    
    // 1. Restaurar consumo de servicio (Sauna Pareja - 35.00)
    $stmt = $db->prepare("INSERT INTO consumos (ingreso_id, producto_id, tipo, cantidad, precio_unitario) VALUES (116, 25, 'SERVICIO', 1, 35.00)");
    $stmt->execute();
    
    // 2. Forzar actualización de subtotales para ID 116
    $db->prepare("UPDATE ingresos SET subtotal_servicios = 35.00, subtotal_consumos = 15.00 WHERE id = 116")->execute();
    
    $db->commit();
    echo "ID 116 fixed successfully.\n";
} catch (Exception $e) {
    if ($db->inTransaction()) $db->rollBack();
    echo "Error: " . $e->getMessage();
}
