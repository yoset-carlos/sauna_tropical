<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

echo "--- ULTIMAS 10 BOLETAS ---\n";
$boletas = $db->query("SELECT id, total, created_at, sesion_caja_id, anulada FROM boletas ORDER BY id DESC LIMIT 10")->fetchAll(PDO::FETCH_ASSOC);
foreach ($boletas as $b) {
    echo "ID: {$b['id']} | Total: {$b['total']} | Created: {$b['created_at']} | Session: {$b['sesion_caja_id']} | Anulada: {$b['anulada']}\n";
}

echo "\n--- ULTIMAS 10 SESIONES ---\n";
$sesiones = $db->query("SELECT id, estado, fecha_apertura, fecha_cierre FROM sesiones_caja ORDER BY id DESC LIMIT 10")->fetchAll(PDO::FETCH_ASSOC);
foreach ($sesiones as $s) {
    echo "S-ID: {$s['id']} | Estado: {$s['estado']} | Abre: {$s['fecha_apertura']} | Cierra: {$s['fecha_cierre']}\n";
}
