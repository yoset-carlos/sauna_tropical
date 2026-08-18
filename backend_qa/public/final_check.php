<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

$ids = [57, 531, 532];
foreach ($ids as $id) {
    echo "--- PRODUCTO ID: $id ---\n";
    $stmt = $db->prepare("SELECT * FROM productos WHERE id = ?");
    $stmt->execute([$id]);
    print_r($stmt->fetch(PDO::FETCH_ASSOC));
}

echo "\n--- RECURSOS ---\n";
$stmt = $db->query("SELECT id, nombre, tipo, precio FROM recursos WHERE id IN (57, 531, 532) OR nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%'");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
