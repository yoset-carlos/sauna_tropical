<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
try {
    $db = Database::getInstance();
    $stmt = $db->query("SELECT DISTINCT categoria_id FROM productos");
    $ids = $stmt->fetchAll(PDO::FETCH_COLUMN);
    echo json_encode($ids);
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
?>
