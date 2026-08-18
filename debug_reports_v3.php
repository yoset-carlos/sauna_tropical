<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
use App\Utils\Database;
use Dotenv\Dotenv;
$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();
$db = Database::getInstance();

$sql = "SELECT id, fecha_ingreso, estado FROM ingresos WHERE DATE(fecha_ingreso) = '2026-01-25'";
$stmt = $db->query($sql);
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo json_encode($rows, JSON_PRETTY_PRINT);
