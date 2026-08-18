<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$result = $db->query("SELECT * FROM ingresos LIMIT 1")->fetch(PDO::FETCH_ASSOC);
if ($result) {
    print_r(array_keys($result));
}
