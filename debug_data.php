<?php
require 'backend/vendor/autoload.php';
$dotenv = \Dotenv\Dotenv::createImmutable('backend');
$dotenv->safeLoad();
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$stmt = $db->query('SELECT id, solicitante_id, estado, resuelto_at, vista_por_solicitante FROM solicitudes_ajustes ORDER BY id DESC LIMIT 10');
echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC), JSON_PRETTY_PRINT);
