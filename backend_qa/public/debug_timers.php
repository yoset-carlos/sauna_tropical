<?php
header('Content-Type: text/plain; charset=utf-8');
$pdo = new PDO('mysql:host=localhost;dbname=sauna_tropical;charset=utf8', 'root', '');
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

// Check if ingresos referenced by PENDIENTE timers exist
echo "=== INGRESOS referenced by PENDIENTE servicios_activos ===\n";
$pendientes = $pdo->query("
    SELECT sa.id, sa.consumo_id, sa.ingreso_id, sa.estado, sa.recurso_id,
           i.id as ing_exists, i.codigo, i.estado as ing_estado,
           c.id as consumo_exists, p.nombre as producto
    FROM servicios_activos sa
    LEFT JOIN ingresos i ON sa.ingreso_id = i.id
    LEFT JOIN consumos c ON sa.consumo_id = c.id
    LEFT JOIN productos p ON c.producto_id = p.id
    WHERE sa.estado IN ('PENDIENTE', 'EN_CURSO')
    ORDER BY sa.id DESC
")->fetchAll(PDO::FETCH_ASSOC);

foreach ($pendientes as $p) {
    echo "sa_id:{$p['id']} | consumo_id:{$p['consumo_id']} | ingreso_id:{$p['ingreso_id']} | sa_estado:{$p['estado']}";
    echo " | ingreso_exists:" . ($p['ing_exists'] ? 'YES' : 'NO');
    echo " | codigo:{$p['codigo']} | ing_estado:{$p['ing_estado']}";
    echo " | consumo_exists:" . ($p['consumo_exists'] ? 'YES' : 'NO');
    echo " | producto:{$p['producto']}\n";
}

// Now test the actual API query used by getAllActiveTimers
echo "\n=== SIMULATING getAllActiveTimers ===\n";
$allActive = $pdo->query("SELECT sa.consumo_id FROM servicios_activos sa WHERE sa.estado != 'FINALIZADO'")->fetchAll(PDO::FETCH_ASSOC);
echo "Found " . count($allActive) . " non-FINALIZADO servicios\n";

foreach ($allActive as $a) {
    // Simulate getTimerStatus
    $stmt = $pdo->prepare("
        SELECT sa.*, p.nombre as producto_nombre, cli.nombre_completo as cliente_nombre, r.nombre as recurso_nombre
        FROM servicios_activos sa
        JOIN consumos c ON sa.consumo_id = c.id
        JOIN productos p ON c.producto_id = p.id
        JOIN ingresos i ON sa.ingreso_id = i.id
        LEFT JOIN clientes cli ON i.cliente_id = cli.id
        LEFT JOIN recursos r ON sa.recurso_id = r.id
        WHERE sa.consumo_id = ?
    ");
    $stmt->execute([$a['consumo_id']]);
    $timer = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($timer) {
        echo "  OK: consumo_id:{$a['consumo_id']} -> {$timer['producto_nombre']} | estado:{$timer['estado']} | cliente:{$timer['cliente_nombre']}\n";
    } else {
        echo "  FAILED: consumo_id:{$a['consumo_id']} -> JOIN failed (ingreso/consumo/producto missing)\n";
    }
}

// Check if the API route exists
echo "\n=== TESTING API RESPONSE ===\n";
$apiResponse = file_get_contents('http://localhost/sistema_s/backend/public/timers/activos');
$data = json_decode($apiResponse, true);
echo "API success: " . ($data['success'] ? 'YES' : 'NO') . "\n";
echo "Timers count: " . count($data['data']) . "\n";
foreach ($data['data'] as $t) {
    echo "  id:{$t['id']} | consumo_id:{$t['consumo_id']} | {$t['producto_nombre']} | estado:{$t['estado']} | cliente:{$t['cliente_nombre']}\n";
}
