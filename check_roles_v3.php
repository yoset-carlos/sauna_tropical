<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
use App\Utils\Database;
$db = Database::getInstance();
$roles = $db->query("SELECT * FROM roles")->fetchAll();
foreach ($roles as $role) {
    echo "ID: " . $role['id'] . " - Name: " . $role['nombre'] . "\n";
}
