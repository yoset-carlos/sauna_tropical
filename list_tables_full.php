<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$stmt = $db->query("SHOW TABLES");
$tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
file_put_contents('all_tables.json', json_encode($tables, JSON_PRETTY_PRINT));
echo "Done\n";
