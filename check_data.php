<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

echo "--- SESSION ACTUAL ---\n";
$actual = $db->query("SELECT * FROM sesiones_caja WHERE estado = 'ABIERTA'")->fetch(PDO::FETCH_ASSOC);
if ($actual) {
    echo "Session ABIERTA: ID {$actual['id']} | Apertura: {$actual['fecha_apertura']}\n";
    $countBoletas = $db->prepare("SELECT COUNT(*), SUM(total), SUM(monto_efectivo + monto_yape) FROM boletas WHERE sesion_caja_id = ? AND (anulada = 0 OR anulada IS NULL)");
    $countBoletas->execute([$actual['id']]);
    $res = $countBoletas->fetch(PDO::FETCH_NUM);
    echo "Boletas vinculadas a esta sesion: {$res[0]} | Total: {$res[1]} | Valido (Efe+Yap): {$res[2]}\n";
} else {
    echo "NO HAY SESION ABIERTA\n";
}

echo "\n--- BOLETAS DE AYER (2026-02-24) ---\n";
$boletas = $db->query("SELECT id, total, monto_efectivo, monto_yape, sesion_caja_id, fecha FROM boletas WHERE fecha LIKE '2026-02-24%'")->fetchAll(PDO::FETCH_ASSOC);
echo "Encontradas " . count($boletas) . " boletas.\n";

$bySession = [];
foreach ($boletas as $b) {
    $sid = $b['sesion_caja_id'] ?: 'NULL/0';
    if (!isset($bySession[$sid])) $bySession[$sid] = ['qty' => 0, 'total' => 0];
    $bySession[$sid]['qty']++;
    $bySession[$sid]['total'] += $b['total'];
}

foreach ($bySession as $sid => $data) {
    echo "Session ID $sid: {$data['qty']} boletas | Total: {$data['total']}\n";
}

echo "\n--- HISTORIAL DE SESIONES (API MOCK) ---\n";
$stmt = $db->query("
    SELECT 
        s.id, s.estado, s.fecha_apertura, s.fecha_cierre,
        (SELECT COUNT(*) FROM boletas b WHERE b.sesion_caja_id = s.id) as total_ventas_count,
        (SELECT SUM(total) FROM boletas b WHERE b.sesion_caja_id = s.id) as total_ventas_monto
    FROM sesiones_caja s
    ORDER BY s.id DESC
    LIMIT 10
");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
