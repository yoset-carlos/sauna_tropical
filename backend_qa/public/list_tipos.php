<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();
$stmt = $db->query("SELECT DISTINCT tipo FROM recursos");
$tipos = $stmt->fetchAll(PDO::FETCH_COLUMN);
echo "TIPOS ACTUALES: " . implode(", ", array_map(function($t) { return "'$t'"; }, $tipos)) . "\n";
