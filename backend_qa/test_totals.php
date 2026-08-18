<?php
$config = parse_ini_file('.env');
$pdo = new PDO(
    "mysql:host={$config['DB_HOST']};dbname={$config['DB_DATABASE']};charset=utf8mb4",
    $config['DB_USERNAME'], $config['DB_PASSWORD']
);
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

// Sesión activa
$sesion = $pdo->query("SELECT id, monto_inicial FROM sesiones_caja WHERE estado = 'ABIERTA' ORDER BY id DESC LIMIT 1")->fetch(PDO::FETCH_ASSOC);
if (!$sesion) { echo "No hay sesión abierta\n"; exit; }
echo "Sesión ID: {$sesion['id']}, Monto inicial: S/ {$sesion['monto_inicial']}\n\n";

// Fórmula ANTIGUA (monto_efectivo → inflado por billetes/cambio)
$stmt = $pdo->prepare("
    SELECT 
        COALESCE(SUM(monto_efectivo), 0) + COALESCE(SUM(monto_yape), 0) as total_viejo,
        COALESCE(SUM(monto_efectivo), 0) as efectivo_viejo
    FROM boletas 
    WHERE sesion_caja_id = ? AND (anulada = 0 OR anulada IS NULL)
");
$stmt->execute([$sesion['id']]);
$viejo = $stmt->fetch(PDO::FETCH_ASSOC);

// Fórmula NUEVA (total - digitales → efectivo real en cajón)
$stmt2 = $pdo->prepare("
    SELECT 
        COALESCE(SUM(total), 0) as total_nuevo,
        COALESCE(SUM(total), 0)
            - COALESCE(SUM(monto_yape), 0)
            - COALESCE(SUM(monto_plin), 0)
            - COALESCE(SUM(monto_transferencia), 0)
            - COALESCE(SUM(monto_tarjeta), 0)
        as efectivo_nuevo,
        COALESCE(SUM(monto_yape), 0) as yape
    FROM boletas 
    WHERE sesion_caja_id = ? AND (anulada = 0 OR anulada IS NULL)
");
$stmt2->execute([$sesion['id']]);
$nuevo = $stmt2->fetch(PDO::FETCH_ASSOC);

echo "=== FÓRMULA ANTERIOR (incorrecta por billetes/cambio) ===\n";
echo "  INGRESOS (total):          S/ {$viejo['total_viejo']}\n";
echo "  NETO ESPERADO (efectivo):  S/ {$viejo['efectivo_viejo']}  ← INFLADO\n";

echo "\n=== FÓRMULA NUEVA (correcta) ===\n";
echo "  INGRESOS (total):          S/ {$nuevo['total_nuevo']}\n";
echo "  Yape/Digital:              S/ {$nuevo['yape']}\n";
echo "  NETO ESPERADO (efectivo):  S/ {$nuevo['efectivo_nuevo']}  ← REAL (total - digitales)\n";
echo "  Comprobación: " . $nuevo['total_nuevo'] . " - " . $nuevo['yape'] . " = " . ($nuevo['total_nuevo'] - $nuevo['yape']) . "\n";
