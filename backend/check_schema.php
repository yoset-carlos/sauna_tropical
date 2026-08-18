<?php
require_once __DIR__ . '/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();
try {
    foreach (['reservas', 'ingresos', 'servicios_activos'] as $table) {
        $res = $db->query("SHOW COLUMNS FROM $table LIKE 'estado'")->fetch();
        echo "Table: $table, Type: " . $res['Type'] . "\n";
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
