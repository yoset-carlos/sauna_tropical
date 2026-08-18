<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
try {
    $db = App\Utils\Database::getInstance();
    $db->prepare("UPDATE ingresos SET pagado_inicio = 1, monto_pagado_inicio = 10.00 WHERE id = 124")->execute();
    echo "ID 124 fixed.\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
