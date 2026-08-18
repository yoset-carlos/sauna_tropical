<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$stmt = $db->query("DESCRIBE solicitudes_ajustes");
$data = $stmt->fetchAll(PDO::FETCH_ASSOC);
file_put_contents('solicitudes_structure.json', json_encode($data, JSON_PRETTY_PRINT));
echo "Done\n";
