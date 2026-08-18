<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
echo "STRUCTURE:\n";
$stmt = $db->query("DESCRIBE solicitudes_ajustes");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
echo "\nDATA (PENDIENTE):\n";
$stmt = $db->query("SELECT * FROM solicitudes_ajustes WHERE estado = 'PENDIENTE'");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
