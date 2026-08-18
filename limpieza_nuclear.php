<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();

echo "--- LIMPIEZA NUCLEAR DE SESIONES ABANDONADAS ---\n";

try {
    $db->beginTransaction();

    // 1. Finalizar servicios activos de más de 24 horas
    $stmtServicios = $db->prepare("
        UPDATE servicios_activos 
        SET estado = 'FINALIZADO', 
            finalizado_at = NOW() 
        WHERE created_at < DATE_SUB(NOW(), INTERVAL 24 HOUR)
        AND estado NOT IN ('FINALIZADO', 'CANCELADO')
    ");
    $stmtServicios->execute();
    echo "Servicios antiguos finalizados: " . $stmtServicios->rowCount() . "\n";

    // 2. Finalizar ingresos que quedaron ACTIVO/PENDIENTE de más de 24 horas
    // Se marcan como FINALIZADO para que no cuenten en personas dentro
    $stmtIngresos = $db->prepare("
        UPDATE ingresos 
        SET estado = 'FINALIZADO',
            fecha_salida = COALESCE(fecha_salida, NOW())
        WHERE fecha_ingreso < DATE_SUB(NOW(), INTERVAL 24 HOUR)
        AND estado IN ('ACTIVO', 'PENDIENTE_PAGO', 'PENDIENTE_DEVOLUCION')
    ");
    $stmtIngresos->execute();
    echo "Ingresos antiguos autocerrados: " . $stmtIngresos->rowCount() . "\n";

    $db->commit();
    echo "\nLimpieza completada con éxito.\n";

} catch (Exception $e) {
    if ($db->inTransaction()) $db->rollBack();
    echo "Error: " . $e->getMessage() . "\n";
}

echo "----------------------------------------------\n";
