<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();
$stmt = $db->query("SHOW COLUMNS FROM recursos LIKE 'tipo'");
$row = $stmt->fetch(PDO::FETCH_ASSOC);
echo "Type: " . $row['Type'] . "\n";
print_r($row);
