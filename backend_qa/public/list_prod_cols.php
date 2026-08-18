<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();
$stmt = $db->query("SHOW COLUMNS FROM productos");
$cols = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo "COLUMNS:\n";
foreach($cols as $c) {
    echo "- " . $c['Field'] . " (" . $c['Type'] . ")\n";
}
echo "END\n";
