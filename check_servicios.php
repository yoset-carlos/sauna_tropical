<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
use App\Utils\Database;

$db = Database::getInstance();
$stmt = $db->query("DESCRIBE servicios_activos");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
