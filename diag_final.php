<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

echo "--- BOLETAS DE AYER (2026-02-24) ---\n";
$boletas = $db->query("SELECT id, total, created_at, sesion_caja_id FROM boletas WHERE created_at LIKE '2026-02-24%'")->fetchAll(PDO::FETCH_ASSOC);
echo "Encontradas " . count($boletas) . " boletas.\n";
foreach ($boletas as $b) {
    echo "ID: {$b['id']} | Total: {$b['total']} | Created: {$b['created_at']} | Session: {$b['sesion_caja_id']}\n";
}

echo "\n--- SESIONES RECIENTES ---\n";
$sesiones = $db->query("SELECT * FROM sesiones_caja ORDER BY id DESC LIMIT 5")->fetchAll(PDO::FETCH_ASSOC);
foreach ($sesiones as $s) {
    echo "S-ID: {$s['id']} | Estado: {$s['estado']} | Abre: {$s['fecha_apertura']} | Cierra: {$s['fecha_cierre']}\n";
}
