<?php
require 'backend/vendor/autoload.php';
$dotenv = \Dotenv\Dotenv::createImmutable('backend');
$dotenv->safeLoad();
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$stmt = $db->query('DESCRIBE solicitudes_ajustes');
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
