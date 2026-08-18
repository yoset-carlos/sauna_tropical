<?php
require_once 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$stmt = $db->query("SHOW COLUMNS FROM ingresos LIKE 'total'");
if ($stmt->fetch()) {
    echo "COLUMN total EXISTS\n";
} else {
    echo "COLUMN total MISSING\n";
}
$stmt = $db->query("SHOW COLUMNS FROM consumos LIKE 'total'");
if ($stmt->fetch()) {
    echo "COLUMN total EXISTS IN consumos\n";
} else {
    echo "COLUMN total MISSING IN consumos\n";
}
