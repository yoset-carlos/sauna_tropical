<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
try {
    $db = Database::getInstance();
    $stmt = $db->query("SELECT p.id, p.nombre, p.stock, p.ubicacion, p.categoria_id, c.nombre as cat_nombre 
                       FROM productos p 
                       LEFT JOIN categorias c ON p.categoria_id = c.id 
                       WHERE p.stock < 0 OR p.ubicacion = 'COCINA' OR p.tipo = 'SERVICIO' OR p.categoria_id = 4 OR p.categoria_id = 13");
    $prods = $stmt->fetchAll(PDO::FETCH_ASSOC);
    header('Content-Type: application/json');
    echo json_encode($prods, JSON_PRETTY_PRINT);
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
?>
