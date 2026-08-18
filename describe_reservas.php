<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
use App\Utils\Database;

$db = Database::getInstance();
$cols = $db->query("DESCRIBE reservas")->fetchAll();

foreach ($cols as $col) {
    echo $col['Field'] . " - " . $col['Type'] . "\n";
}
