<?php
// backend/src/Utils/Response.php is required by SesionCajaController.
// We can't redefine class Response if it is already defined in the required file.
// Helper to just run the logic of getSesionActual without the controller class to debug.

require 'backend/src/Utils/Database.php';

use App\Utils\Database;

echo "=== MOCKING getSesionActual ===\n";

try {
    $usuario_id = 1;
    $db = Database::getInstance();

    // 1. Get Session
    $stmt = $db->prepare("SELECT * FROM sesiones_caja WHERE usuario_id = ? AND estado = 'ABIERTA'");
    $stmt->execute([$usuario_id]);
    $sesion = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$sesion) {
        echo "No open session found directly.\n";
    } else {
        echo "Session FOUND: ID {$sesion['id']}\n";
        
        // 2. Get Summary (Logic from controller)
        // Check for nulls in COALESCE
        $stmtIngresos = $db->prepare("SELECT COALESCE(SUM(total), 0) as total FROM boletas WHERE sesion_caja_id = ?");
        $stmtIngresos->execute([$sesion['id']]);
        $ingresos = $stmtIngresos->fetch()['total'];
        echo "Ingresos raw: " . var_export($ingresos, true) . "\n";

        $stmtEgresos = $db->prepare("SELECT COALESCE(SUM(monto), 0) as total FROM egresos_caja WHERE sesion_caja_id = ?");
        $stmtEgresos->execute([$sesion['id']]);
        $egresos = $stmtEgresos->fetch()['total'];
        echo "Egresos raw: " . var_export($egresos, true) . "\n";
        
        $sesion['resumen'] = [
            'ingresos' => (float)$ingresos,
            'egresos' => (float)$egresos,
            'monto_esperado' => (float)($sesion['monto_inicial'] + $ingresos - $egresos)
        ];
        
        echo "FINAL DATA:\n";
        print_r($sesion);
    }
} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage();
}
