<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

echo "--- COLUMNAS BOLETAS ---\n";
$cols = $db->query("DESCRIBE boletas")->fetchAll(PDO::FETCH_ASSOC);
print_r($cols);

echo "\n--- COLUMNAS SESIONES_CAJA ---\n";
$cols2 = $db->query("DESCRIBE sesiones_caja")->fetchAll(PDO::FETCH_ASSOC);
print_r($cols2);
