<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

echo "--- ESTRUCTURA DE productos ---\n";
$stmt = $db->query("DESCRIBE productos");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));

echo "\n--- LLAVES FORÁNEAS ---\n";
$stmt = $db->query("SHOW CREATE TABLE productos");
$row = $stmt->fetch(PDO::FETCH_ASSOC);
echo $row['Create Table'] . "\n";
