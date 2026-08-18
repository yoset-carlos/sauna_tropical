<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$stmt = $db->query("SHOW TABLES");
$tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
echo json_encode($tables, JSON_PRETTY_PRINT);
