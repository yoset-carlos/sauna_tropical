<?php
require 'backend/src/Utils/Database.php';

use App\Utils\Database;

try {
    $db = Database::getInstance();
    $db->query("UPDATE sesiones_caja SET estado = 'CERRADA' WHERE usuario_id = 1 AND estado = 'ABIERTA'");
    echo "Closed all open sessions for user 1.\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
