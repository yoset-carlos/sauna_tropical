<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$stmt = $db->query("DESCRIBE solicitudes_ajustes");
echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC), JSON_PRETTY_PRINT);
