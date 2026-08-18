<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

echo "--- COLUMNAS USUARIOS ---\n";
$cols = $db->query("DESCRIBE usuarios")->fetchAll(PDO::FETCH_ASSOC);
print_r($cols);

$nameCol = 'username'; // default guess
foreach($cols as $c) {
    if ($c['Field'] === 'usuario') $nameCol = 'usuario';
    if ($c['Field'] === 'nombre') $nameCol = 'nombre';
}
echo "Using name column: $nameCol\n";

echo "--- SESIONES DE CAJA (Last 10) ---\n";
$sesiones = $db->query("SELECT s.*, u.$nameCol as username FROM sesiones_caja s LEFT JOIN usuarios u ON s.usuario_id = u.id ORDER BY s.id DESC LIMIT 10")->fetchAll(PDO::FETCH_ASSOC);
foreach ($sesiones as $s) {
    echo "ID: {$s['id']} | User: {$s['username']} ({$s['usuario_id']}) | Estado: {$s['estado']} | Apertura: {$s['fecha_apertura']} | Cierre: {$s['fecha_cierre']}\n";
}

echo "\n--- BOLETAS DE AYER (2026-02-24) ---\n";
$boletas = $db->query("SELECT id, total, fecha, sesion_caja_id, monto_efectivo, monto_yape, anulada FROM boletas WHERE fecha LIKE '2026-02-24%'")->fetchAll(PDO::FETCH_ASSOC);
echo "Total boletas ayer: " . count($boletas) . "\n";
$no_sesion = 0;
foreach ($boletas as $b) {
    if (!$b['sesion_caja_id']) $no_sesion++;
}
echo "Boletas sin sesion_caja_id: $no_sesion\n";

echo "\n--- CONTEO POR SESION EN BOLETAS ---\n";
$counts = $db->query("SELECT sesion_caja_id, COUNT(*) as qty, SUM(monto_efectivo + monto_yape) as total_valido FROM boletas WHERE (anulada = 0 OR anulada IS NULL) GROUP BY sesion_caja_id")->fetchAll(PDO::FETCH_ASSOC);
print_r($counts);
