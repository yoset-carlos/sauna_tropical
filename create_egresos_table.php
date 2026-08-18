<?php
require 'backend/src/Utils/Database.php';
use App\Utils\Database;

try {
    $db = Database::getInstance();
    
    // Create egresos_caja table
    $sql = "CREATE TABLE IF NOT EXISTS egresos_caja (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sesion_caja_id INT NOT NULL,
        monto DECIMAL(10, 2) NOT NULL,
        concepto VARCHAR(255) NOT NULL,
        usuario_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (sesion_caja_id) REFERENCES sesiones_caja(id),
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    )";
    
    $db->exec($sql);
    echo "Table `egresos_caja` created successfully.\n";
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
