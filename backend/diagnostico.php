<?php
// backend/diagnostico.php
require_once __DIR__ . '/src/Utils/Database.php';

use App\Utils\Database;

$db = Database::getInstance();

echo "--- SESIONES DE CAJA ---\n";
$sesiones = $db->query("SELECT * FROM sesiones_caja ORDER BY id DESC LIMIT 10")->fetchAll(PDO::FETCH_ASSOC);
if (empty($sesiones)) {
    echo "NO HAY SESIONES EN LA TABLA sesiones_caja\n";
} else {
    foreach ($sesiones as $s) {
        echo "ID: {$s['id']} | Usuario: {$s['usuario_id']} | Estado: {$s['estado']} | Apertura: {$s['fecha_apertura']}\n";
    }
}

echo "\n--- USUARIOS ---\n";
$usuarios = $db->query("SELECT id, username FROM usuarios")->fetchAll(PDO::FETCH_ASSOC);
foreach ($usuarios as $u) {
    echo "ID: {$u['id']} | Username: {$u['username']}\n";
}

echo "\n--- RESUMEN VENTAS AYER (2026-02-24) ---\n";
$ventas = $db->query("SELECT COUNT(*) as cuenta, SUM(total) as total FROM boletas WHERE DATE(created_at) = '2026-02-24' AND (anulada = 0 OR anulada IS NULL)")->fetch(PDO::FETCH_ASSOC);
echo "Cuenta: {$ventas['cuenta']} | Total: {$ventas['total']}\n";

echo "\n--- VERIFICACIÓN DE VINCULACIÓN ---\n";
$sinSesion = $db->query("SELECT COUNT(*) FROM boletas WHERE sesion_caja_id IS NULL AND DATE(created_at) = '2026-02-24'")->fetchColumn();
echo "Boletas de ayer sin sesion_caja_id: $sinSesion\n";
