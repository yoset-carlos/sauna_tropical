<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$schema = $db->query("DESCRIBE ingresos")->fetchAll(PDO::FETCH_ASSOC);
foreach($schema as $col) {
    echo $col['Field'] . " - " . $col['Type'] . "\n";
}
