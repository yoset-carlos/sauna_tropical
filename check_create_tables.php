<?php
require_once 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$stmt = $db->query("SHOW CREATE TABLE consumos");
$res = $stmt->fetch(PDO::FETCH_ASSOC);
echo "CREATE TABLE consumos:\n" . $res['Create Table'] . "\n\n";
$stmt = $db->query("SHOW CREATE TABLE ingresos");
$res = $stmt->fetch(PDO::FETCH_ASSOC);
echo "CREATE TABLE ingresos:\n" . $res['Create Table'] . "\n";
