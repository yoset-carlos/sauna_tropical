<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$schema = $db->query("DESCRIBE ingresos")->fetchAll(PDO::FETCH_ASSOC);
print_r($schema);
