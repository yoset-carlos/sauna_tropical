<?php
require 'backend/src/Utils/Database.php';

use App\Utils\Database;

header('Content-Type: text/plain');

try {
    $db = Database::getInstance();
    $stmt = $db->query("DESCRIBE ingresos");
    $cols = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($cols as $col) {
        if (in_array($col['Field'], ['estado', 'monto_efectivo', 'monto_yape', 'penalidad', 'sesion_caja_id', 'metodo_pago'])) {
            echo "{$col['Field']}: {$col['Type']}\n";
        }
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
