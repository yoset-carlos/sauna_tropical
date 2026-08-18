<?php
require_once __DIR__ . '/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

try {
    // 1. Alter table to allow NULL for hora_inicio and hora_fin_estimada
    $db->exec("ALTER TABLE servicios_activos MODIFY hora_inicio DATETIME NULL");
    $db->exec("ALTER TABLE servicios_activos MODIFY hora_fin_estimada DATETIME NULL");
    
    // 2. Ensure the state 'PENDIENTE' is in the ENUM (it already is based on previous check, but let's be sure)
    // The previous check showed: enum('PENDIENTE','EN_CURSO','POR_VENCER','VENCIDO','FINALIZADO')
    // So it's already there.
    
    echo "Schema updated successfully.\n";
} catch (Exception $e) {
    echo "Error updating schema: " . $e->getMessage() . "\n";
}
