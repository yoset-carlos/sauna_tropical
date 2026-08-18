<?php
require __DIR__ . '/../src/Utils/Database.php';
require __DIR__ . '/../src/Utils/Response.php';

use App\Utils\Database;

header('Content-Type: text/plain');
echo "--- INICIANDO MIGRACION DE COLUMNA RESERVA_ID ---\n\n";

try {
    $db = Database::getInstance();
    
    // Check if column exists
    $check = $db->query("SHOW COLUMNS FROM consumos LIKE 'reserva_id'");
    
    if ($check->rowCount() > 0) {
        echo "La columna 'reserva_id' YA EXISTE en la tabla 'consumos'.\n";
    } else {
        echo "La columna 'reserva_id' NO existe. Creandola...\n";
        
        $sql = "ALTER TABLE consumos 
                ADD COLUMN reserva_id INT NULL AFTER ingreso_id,
                ADD CONSTRAINT fk_consumos_reserva FOREIGN KEY (reserva_id) REFERENCES reservas(id) ON DELETE CASCADE";
        
        $db->exec($sql);
        echo "COLUMNA CREADA CORRECTAMENTE.\n";
    }
    
    // Verify again
    $checkFinal = $db->query("SHOW COLUMNS FROM consumos LIKE 'reserva_id'");
    if ($checkFinal->rowCount() > 0) {
        echo "Verificación final: [OK] La columna existe.\n";
    } else {
        echo "Verificación final: [ERROR] La columna sigue sin existir.\n";
    }

} catch (Exception $e) {
    echo "\nERROR CRITICO: " . $e->getMessage() . "\n";
}
