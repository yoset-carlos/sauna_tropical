<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();
$stmt = $db->query("DESCRIBE recursos");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
