<?php
try {
    require 'backend/src/Utils/Database.php';
    $db = App\Utils\Database::getInstance();
    
    // Check current database
    $stmt = $db->query('SELECT DATABASE()');
    echo "Current Database: " . $stmt->fetchColumn() . "\n";
    
    // Check products count
    $stmt = $db->query('SELECT COUNT(*) FROM productos');
    echo "Productos count: " . $stmt->fetchColumn() . "\n";
    
    // Show first 5 products
    $stmt = $db->query('SELECT id, nombre, categoria_id, ubicacion FROM productos LIMIT 5');
    print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
    
    // Also check categorias to see if they prevent filtering
    $stmt = $db->query('SELECT COUNT(*) FROM categorias');
    echo "Categorias count: " . $stmt->fetchColumn() . "\n";

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
