<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

function checkTable($db, $table) {
    echo "\n--- TABLE: $table ---\n";
    try {
        $res = $db->query("DESCRIBE $table")->fetchAll(PDO::FETCH_ASSOC);
        foreach ($res as $r) {
            echo "{$r['Field']} | {$r['Type']}\n";
        }
    } catch (Exception $e) {
        echo "Error: " . $e->getMessage() . "\n";
    }
}

checkTable($db, 'usuarios');
checkTable($db, 'sesiones_caja');
checkTable($db, 'boletas');
checkTable($db, 'movimientos_caja');
checkTable($db, 'caja_movimientos');
