<?php
require_once __DIR__ . '/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();
$commands = [
    "ALTER TABLE reservas MODIFY estado ENUM('PENDIENTE','CONFIRMADA','CANCELADA','NO_SHOW','EN_USO','COMPLETADA') DEFAULT 'PENDIENTE'",
    "ALTER TABLE ingresos MODIFY estado ENUM('ACTIVO','FINALIZADO','CANCELADO','PENDIENTE_PAGO','PAGADO','PENDIENTE_DEVOLUCION','ANULADO') DEFAULT 'ACTIVO'",
    "ALTER TABLE servicios_activos MODIFY estado ENUM('PENDIENTE','EN_CURSO','POR_VENCER','VENCIDO','FINALIZADO') DEFAULT 'PENDIENTE'",
    "ALTER TABLE servicios_activos MODIFY hora_inicio DATETIME NULL",
    "ALTER TABLE servicios_activos MODIFY hora_fin_estimada DATETIME NULL"
];

foreach ($commands as $sql) {
    try {
        $db->exec($sql);
        echo "Executed: " . substr($sql, 0, 50) . "...\n";
    } catch (Exception $e) {
        echo "Error executing: " . substr($sql, 0, 50) . "... " . $e->getMessage() . "\n";
    }
}
echo "Finished.\n";
