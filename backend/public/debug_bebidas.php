<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
try {
    $db = Database::getInstance();
    $stmt = $db->query("SELECT * FROM categorias WHERE nombre LIKE '%BEBIDA%'");
    $cats = $stmt->fetchAll(PDO::FETCH_ASSOC);
    header('Content-Type: application/json');
    echo json_encode($cats, JSON_PRETTY_PRINT);
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
?>
