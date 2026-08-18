<?php
require 'backend/src/Utils/Database.php';
use App\Utils\Database;

try {
    $db = Database::getInstance();
    $stmt = $db->query("SHOW COLUMNS FROM sesiones_caja");
    $cols = $stmt->fetchAll(PDO::FETCH_COLUMN);
    
    $missing = [];
    if (!in_array('notas_apertura', $cols)) $missing[] = 'notas_apertura';
    if (!in_array('notas_cierre', $cols)) $missing[] = 'notas_cierre';
    if (!in_array('estado', $cols)) $missing[] = 'estado';
    
    if (empty($missing)) {
        echo "All columns present.\n";
    } else {
        echo "Missing columns: " . implode(', ', $missing) . "\n";
        
        // Fix them
        foreach ($missing as $col) {
            echo "Adding $col...\n";
            if ($col === 'estado') {
                $db->exec("ALTER TABLE sesiones_caja ADD COLUMN estado ENUM('ABIERTA', 'CERRADA') DEFAULT 'ABIERTA'");
            } else {
                $db->exec("ALTER TABLE sesiones_caja ADD COLUMN $col TEXT NULL");
            }
        }
        echo "Columns added successfully.\n";
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
