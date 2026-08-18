<?php
require_once __DIR__ . '/backend/vendor/autoload.php';
use App\Utils\Database;
use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();

$db = Database::getInstance();

echo "=== PRUEBA COMPLETA DEL SISTEMA DE PAGOS ===\n\n";

try {
    // 1. Crear un ingreso de prueba
    echo "1. Creando ingreso de prueba...\n";
    
    // Primero, verificar si existe un cliente
    $stmt = $db->query("SELECT id FROM clientes LIMIT 1");
    $cliente = $stmt->fetch();
    $clienteId = $cliente ? $cliente['id'] : null;
    
    // Generar código de ingreso
    $count = $db->query("SELECT COUNT(*) FROM ingresos")->fetchColumn();
    $codigo = "ING-" . date('Y') . "-" . str_pad((string)($count + 1), 6, '0', STR_PAD_LEFT);
    
    $stmt = $db->prepare("
        INSERT INTO ingresos (
            codigo, cliente_id, cantidad_adultos, subtotal_acceso,
            fecha_ingreso, estado, usuario_id
        ) VALUES (?, ?, 1, 15.00, NOW(), 'ACTIVO', 1)
    ");
    $stmt->execute([$codigo, $clienteId]);
    $ingresoId = $db->lastInsertId();
    echo "   ✓ Ingreso creado: ID $ingresoId, Código: $codigo\n\n";
    
    // 2. Simular un consumo
    echo "2. Agregando un consumo...\n";
    $stmt = $db->query("SELECT id FROM productos WHERE tipo = 'VENTA' LIMIT 1");
    $producto = $stmt->fetch();
    
    if ($producto) {
        $stmt = $db->prepare("
            INSERT INTO consumos (ingreso_id, producto_id, tipo, cantidad, precio_unitario)
            VALUES (?, ?, 'VENTA', 2, 3.00)
        ");
        $stmt->execute([$ingresoId, $producto['id']]);
        
        // Actualizar subtotal_consumos
        $db->prepare("UPDATE ingresos SET subtotal_consumos = 6.00 WHERE id = ?")->execute([$ingresoId]);
        echo "   ✓ Consumo agregado (2 x S/3.00 = S/6.00)\n\n";
    }
    
    // 3. Verificar el ingreso antes del checkout
    echo "3. Estado del ingreso antes del checkout:\n";
    $stmt = $db->prepare("SELECT * FROM ingresos WHERE id = ?");
    $stmt->execute([$ingresoId]);
    $ingreso = $stmt->fetch();
    echo "   - Estado: {$ingreso['estado']}\n";
    echo "   - Subtotal acceso: S/{$ingreso['subtotal_acceso']}\n";
    echo "   - Subtotal consumos: S/{$ingreso['subtotal_consumos']}\n";
    echo "   - Total: S/{$ingreso['total']}\n\n";
    
    // 4. Procesar el checkout
    echo "4. Procesando checkout vía API...\n";
    $ch = curl_init('http://localhost/sistema_s/backend/public/checkout');
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode([
        'ingreso_id' => $ingresoId,
        'monto_efectivo' => 21,
        'monto_yape' => 0,
        'recargo_penalidad' => 0
    ]));
    
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    echo "   - HTTP Status: $httpCode\n";
    $responseData = json_decode($response, true);
    
    if ($responseData['success']) {
        echo "   ✓ Checkout exitoso!\n";
        echo "   - Boleta ID: {$responseData['data']['boleta_id']}\n";
        echo "   - Número: {$responseData['data']['numero']}\n";
        echo "   - Total: S/{$responseData['data']['total']}\n\n";
    } else {
        echo "   ✗ Error: {$responseData['error']['message']}\n\n";
        exit(1);
    }
    
    // 5. Verificar el ingreso después del checkout
    echo "5. Verificando estado después del checkout:\n";
    $stmt = $db->prepare("SELECT * FROM ingresos WHERE id = ?");
    $stmt->execute([$ingresoId]);
    $ingreso = $stmt->fetch();
    echo "   - Estado: {$ingreso['estado']}\n";
    echo "   - Método de pago: {$ingreso['metodo_pago']}\n";
    echo "   - Monto efectivo: S/{$ingreso['monto_efectivo']}\n";
    echo "   - Fecha salida: {$ingreso['fecha_salida']}\n\n";
    
    // 6. Verificar la boleta creada
    echo "6. Verificando boleta generada:\n";
    $stmt = $db->prepare("SELECT * FROM boletas WHERE id = ?");
    $stmt->execute([$responseData['data']['boleta_id']]);
    $boleta = $stmt->fetch();
    echo "   - Serie-Número: {$boleta['serie']}-{$boleta['numero']}\n";
    echo "   - Total: S/{$boleta['total']}\n";
    echo "   - Método de pago: {$boleta['metodo_pago']}\n\n";
    
    // 7. Probar la consulta de reportes
    echo "7. Probando consulta de reportes (hoy):\n";
    $stmt = $db->prepare("
        SELECT 
            DATE(fecha_ingreso) as fecha,
            COUNT(*) as total_ingresos,
            SUM(total) as total_ventas,
            SUM(monto_efectivo) as total_efectivo,
            SUM(monto_yape) as total_yape
        FROM ingresos
        WHERE DATE(fecha_ingreso) = CURDATE()
        AND estado = 'FINALIZADO'
        GROUP BY DATE(fecha_ingreso)
    ");
    $stmt->execute();
    $reportes = $stmt->fetchAll();
    
    if (empty($reportes)) {
        echo "   ⚠ No hay datos en reportes\n\n";
    } else {
        foreach ($reportes as $r) {
            echo "   - Fecha: {$r['fecha']}\n";
            echo "   - Total ingresos: {$r['total_ingresos']}\n";
            echo "   - Total ventas: S/{$r['total_ventas']}\n";
            echo "   - Total efectivo: S/{$r['total_efectivo']}\n";
            echo "   - Total yape: S/{$r['total_yape']}\n\n";
        }
    }
    
    echo "=== ✓ TODAS LAS PRUEBAS COMPLETADAS EXITOSAMENTE ===\n";
    
} catch (Exception $e) {
    echo "\n✗ ERROR: " . $e->getMessage() . "\n";
    echo "Archivo: " . $e->getFile() . "\n";
    echo "Línea: " . $e->getLine() . "\n";
}
