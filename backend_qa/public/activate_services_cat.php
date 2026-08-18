<?php
require __DIR__ . '/../src/Utils/Database.php';
require __DIR__ . '/../src/Utils/Response.php';

use App\Utils\Database;

try {
    $db = Database::getInstance();
    $stmt = $db->prepare("UPDATE categorias_producto SET activo = 1 WHERE id = 5");
    $stmt->execute();
    
    if ($stmt->rowCount() > 0) {
        echo "Categoría Servicios ACTIVADA correctamente.";
    } else {
        echo "No se realizaron cambios (tal vez ya estaba activa o no existe).";
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
