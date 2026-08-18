<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$stmt = $db->query("SHOW CREATE TABLE ingresos");
print_r($stmt->fetch());
