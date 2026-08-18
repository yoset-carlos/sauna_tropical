<?php
// test_timer_service.php
require_once 'backend/src/Utils/Database.php';
require_once 'backend/src/Services/TimerService.php';

use App\Utils\Database;
use App\Services\TimerService;

// Mock PDO connection within Database class if needed, or just use the existing one if it connects to local DB
// Assuming Database::getInstance() works as it uses local credentials.

try {
    $db = Database::getInstance();
    
    // No outer transaction to avoid conflict with TimerService's internal transaction

    echo "1. Creating test data...\n";
    // Create dummy ingreso
    $stmt = $db->prepare("INSERT INTO ingresos (codigo, cliente_id, usuario_id, created_at) VALUES ('TEST-TIMER', 1, 1, NOW())");
    $stmt->execute();
    $ingresoId = $db->lastInsertId();

    // Create dummy producto service
    $stmt = $db->prepare("INSERT INTO productos (nombre, tipo, precio_venta) VALUES ('Test Service', 'SERVICIO', 50.00)");
    $stmt->execute();
    $prodId = $db->lastInsertId();

    // Create consumo
    $stmt = $db->prepare("INSERT INTO consumos (ingreso_id, producto_id, tipo, cantidad, precio_unitario) VALUES (?, ?, 'SERVICIO', 1, 50.00)");
    $stmt->execute([$ingresoId, $prodId]);
    $consumoId = $db->lastInsertId();

    // Create dummy resource
    $stmt = $db->prepare("INSERT INTO recursos (codigo, nombre, tipo, capacidad_maxima, duracion_default, precio) VALUES ('TEST-01', 'Test Resource', 'SAUNA_FAMILIAR', 1, 60, 50.00)");
    $stmt->execute();
    $recursoId = $db->lastInsertId();

    // Create servicio_activo (1 hour duration)
    $stmt = $db->prepare("INSERT INTO servicios_activos (consumo_id, ingreso_id, recurso_id, hora_inicio, hora_fin_estimada, duracion_original) VALUES (?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 60 MINUTE), 60)");
    $stmt->execute([$consumoId, $ingresoId, $recursoId]);
    $servicioId = $db->lastInsertId();

    echo "Data created. Consumo ID: $consumoId\n";

    echo "2. Testing getTimerStatus...\n";
    $status = TimerService::getTimerStatus($consumoId);
    print_r($status);

    if (isset($status['minutos_restantes']) && $status['minutos_restantes'] >= 59 && $status['minutos_restantes'] <= 60) {
        echo "PASS: Minutes remaining is correct (~60)\n";
    } else {
        echo "FAIL: Minutes remaining is " . ($status['minutos_restantes'] ?? 'null') . "\n";
    }

    echo "3. Testing extenderTiempo (+30 min)...\n";
    $success = TimerService::extenderTiempo($consumoId, 30, 0);
    var_dump($success);

    echo "4. Verifying extension...\n";
    $statusExtended = TimerService::getTimerStatus($consumoId);
    echo "Extended Minutos Restantes: " . $statusExtended['minutos_restantes'] . "\n";
    echo "Extended Hora Fin: " . $statusExtended['hora_fin_estimada'] . "\n";

    if ($statusExtended['minutos_restantes'] >= 88 && $statusExtended['minutos_restantes'] <= 92) {
        echo "PASS: Extended minutes is correct (~90)\n";
    } else {
        echo "FAIL: Expected around 90, got " . $statusExtended['minutos_restantes'] . "\n";
    }

    // Cleanup
    echo "Cleaning up...\n";
    $db->exec("DELETE FROM servicios_activos WHERE id = $servicioId");
    $db->exec("DELETE FROM consumos WHERE id = $consumoId");
    $db->exec("DELETE FROM recursos WHERE id = $recursoId");
    $db->exec("DELETE FROM productos WHERE id = $prodId");
    $db->exec("DELETE FROM ingresos WHERE id = $ingresoId");
    echo "Test completed.\n";

} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
    // Attempt cleanup
    if (isset($db)) {
        if (isset($servicioId)) $db->exec("DELETE FROM servicios_activos WHERE id = $servicioId");
        if (isset($consumoId)) $db->exec("DELETE FROM consumos WHERE id = $consumoId");
        if (isset($recursoId)) $db->exec("DELETE FROM recursos WHERE id = $recursoId");
        if (isset($prodId)) $db->exec("DELETE FROM productos WHERE id = $prodId");
        if (isset($ingresoId)) $db->exec("DELETE FROM ingresos WHERE id = $ingresoId");
    }
}
