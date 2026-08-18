<?php
require_once __DIR__ . '/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();
try {
    // 1. Hacer ingreso_id nullable
    $db->exec("ALTER TABLE consumos MODIFY ingreso_id INT(11) NULL");
    
    // 2. Añadir reserva_id
    $db->exec("ALTER TABLE consumos ADD COLUMN reserva_id INT(11) NULL AFTER ingreso_id");
    
    // 3. Añadir Foreign Key (opcional pero recomendado)
    $db->exec("ALTER TABLE consumos ADD CONSTRAINT fk_consumos_reserva FOREIGN KEY (reserva_id) REFERENCES reservas(id) ON DELETE CASCADE");
    
    echo "Base de datos actualizada correctamente para consumos en reservas.\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
