<?php
// backend/src/Controllers/BoletasController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;
use Exception;

class BoletasController
{
    public function processCheckout(): void
    {
        // Add initial logging
        error_log("=== CHECKOUT START ===");
        
        $input = json_decode(file_get_contents('php://input'), true);
        error_log("Raw input decoded: " . print_r($input, true));
        
        $db = Database::getInstance();

        if (empty($input['ingreso_id']) || !isset($input['monto_efectivo']) || !isset($input['monto_yape'])) {
            error_log("Validation failed - ingreso_id: " . ($input['ingreso_id'] ?? 'NULL') . ", efectivo: " . (isset($input['monto_efectivo']) ? 'SET' : 'NOT SET') . ", yape: " . (isset($input['monto_yape']) ? 'SET' : 'NOT SET'));
            Response::error('Datos de cobro incompletos', 422);
            return; // Explicitly return even though Response::error exits
        }

        try {
            $db->beginTransaction();

            // Log the input for debugging
            error_log("Checkout attempt - Input: " . json_encode($input));

            // 1. Obtener datos del ingreso - allow ACTIVO or PENDIENTE_PAGO states
            $stmtIngreso = $db->prepare("SELECT * FROM ingresos WHERE id = ?");
            $stmtIngreso->execute([$input['ingreso_id']]);
            $ingreso = $stmtIngreso->fetch();

            if (!$ingreso) {
                error_log("Checkout error: Ingreso {$input['ingreso_id']} not found");
                Response::error('Ingreso no encontrado', 404);
            }
            
            // Check if already finalized
            if ($ingreso['estado'] === 'FINALIZADO' || $ingreso['estado'] === 'CERRADO') {
                error_log("Checkout error: Ingreso {$input['ingreso_id']} already finalized (estado: {$ingreso['estado']})");
                Response::error('Este ingreso ya fue procesado anteriormente', 400);
            }

            // LOGICA DEVOLUCION AUTOMATICA
            if (!empty($input['devolver_todo'])) {
                 error_log("Checkout: Ejecutando devolución automática para ingreso {$ingreso['id']}");
                 // 1. Devolver llaves
                 $db->prepare("UPDATE ingresos SET llaves_devueltas = llaves_entregadas WHERE id = ?")->execute([$ingreso['id']]);
                 // 2. Devolver items alquiler
                 $db->prepare("UPDATE consumos SET estado_alquiler = 'DEVUELTO' WHERE ingreso_id = ? AND tipo = 'ALQUILER'")->execute([$ingreso['id']]);
                 
                 // Refresh ingreso data to get correct counts for validation below
                 $stmtIngreso->execute([$input['ingreso_id']]);
                 $ingreso = $stmtIngreso->fetch();
                 
                 error_log("Checkout: Datos actualizados - Llaves Entregadas: {$ingreso['llaves_entregadas']}, Devueltas: {$ingreso['llaves_devueltas']}");
            }

            error_log("Checkout - Ingreso encontrado: ID {$ingreso['id']}, Estado: {$ingreso['estado']}");

            // VALIDACIÓN: Verificar pendientes
            $pendientesKeys = $ingreso['llaves_entregadas'] - $ingreso['llaves_devueltas'];
            $hayPendientesKeys = $pendientesKeys > 0;

            $stmtPendientes = $db->prepare("
                SELECT count(*) as total 
                FROM consumos 
                WHERE ingreso_id = ? 
                AND tipo = 'ALQUILER' 
                AND estado_alquiler = 'EN_USO'
            ");
            $stmtPendientes->execute([$ingreso['id']]);
            $pendientesAlquiler = $stmtPendientes->fetch()['total'];
            $hayPendientesAlquiler = $pendientesAlquiler > 0;

            $permitirPendientes = !empty($input['permitir_pendientes']);

            if (($hayPendientesKeys || $hayPendientesAlquiler) && !$permitirPendientes && empty($input['devolver_todo'])) {
                $msg = "No se puede cobrar: ";
                if ($hayPendientesKeys) $msg .= "$pendientesKeys llave(s) pendiente(s). ";
                if ($hayPendientesAlquiler) $msg .= "$pendientesAlquiler prenda(s) pendiente(s).";
                Response::error($msg, 400);
            }

            // Obtener cliente
            $stmtCliente = $db->prepare("SELECT * FROM clientes WHERE id = ?");
            $stmtCliente->execute([$ingreso['cliente_id']]);
            $cliente = $stmtCliente->fetch();

            $descuento = (float)($input['descuento'] ?? 0);
            $cargoPerdida = (float)($input['cargo_perdida'] ?? 0);
            $itemsPerdidos = $input['items_perdidos'] ?? []; // Array de items perdidos
            $totalPagar = (float)$ingreso['subtotal_acceso'] + (float)$ingreso['subtotal_consumos'] + (float)$ingreso['subtotal_servicios'] + (float)($input['recargo_penalidad'] ?? 0) + $cargoPerdida - $descuento;

            // DEDUCCIÖN POR PAGO ANTICIPADO
            if (!empty($ingreso['pagado_inicio'])) {
                $pagado = (float)$ingreso['monto_pagado_inicio'];
                $totalPagar -= $pagado;
                if ($totalPagar < 0) $totalPagar = 0;
            }

            $stmtSesion = $db->prepare("SELECT id FROM sesiones_caja WHERE usuario_id = ? AND estado = 'ABIERTA'");
            $stmtSesion->execute([$input['usuario_id'] ?? 1]);
            $sesion = $stmtSesion->fetch();

            if (!$sesion) {
                // Fallback: Buscar CUALQUIER sesión abierta
                $sesion = $db->query("SELECT id FROM sesiones_caja WHERE estado = 'ABIERTA' ORDER BY id DESC LIMIT 1")->fetch();
            }
            
            if (!$sesion) {
                Response::error('No se puede realizar el cobro: La CAJA está CERRADA. Debe abrir caja para procesar ventas.', 422);
            }
            $sesionCajaId = $sesion['id'];

            // 3. Generar correlativo de boleta (B001-XXXXXX)
            // Usamos MAX(numero) para evitar conflictos si se han borrado boletas
            $serie = 'B001';
            $maxNumero = $db->query("SELECT MAX(numero) FROM boletas WHERE serie = '$serie'")->fetchColumn();
            $numero = $maxNumero ? ((int)$maxNumero + 1) : 1;
            
            // Format number as 8 digits (e.g., 00000001) for the code string, 
            // but store as INT in the 'numero' column as per schema
            $numeroBoleta = "$serie-" . str_pad((string)$numero, 8, '0', STR_PAD_LEFT);

            // Determinar método de pago
            $montoEfectivo = (float)($input['monto_efectivo'] ?? 0);
            $montoYape = (float)($input['monto_yape'] ?? 0);
            $montoPlin = (float)($input['monto_plin'] ?? 0);
            $montoTransferencia = (float)($input['monto_transferencia'] ?? 0);
            $montoTarjeta = (float)($input['monto_tarjeta'] ?? 0);

            $metodoPago = 'EFECTIVO';
            if ($totalPagar > $montoEfectivo) $metodoPago = 'MIXTO';
            elseif ($montoYape > 0) $metodoPago = 'YAPE';
            elseif ($montoPlin > 0) $metodoPago = 'PLIN';
            elseif ($montoTransferencia > 0) $metodoPago = 'TRANSFERENCIA';
            elseif ($montoTarjeta > 0) $metodoPago = 'TARJETA';

            // 4. Crear boleta matching schema
            $boletaId = null;
            $numeroBoleta = null;

            // 4. Crear boleta SOLO si hay monto pendiente O si no fue pagado al inicio
            // User requirement: Si ya pago al inicio y el total a pagar ahora es 0, NO emitir boleta.
            // Si hay consumo extra ($totalPagar > 0), SI emitir boleta.
            $shouldGenerateBoleta = true;
            if (!empty($ingreso['pagado_inicio']) && $totalPagar <= 0) {
                $shouldGenerateBoleta = false;
            }

            if ($shouldGenerateBoleta) {
                // Preparar JSON de items perdidos (puede ser null si no hay)
                $detallePerdidas = !empty($itemsPerdidos) ? json_encode($itemsPerdidos) : null;
                
                $stmtBoleta = $db->prepare("
                    INSERT INTO boletas (
                        serie, numero, ingreso_id, 
                        cliente_nombre, cliente_dni, cliente_direccion,
                        subtotal, total, 
                        cargo_perdida, detalle_perdidas,
                        metodo_pago, monto_efectivo, monto_yape, monto_plin, monto_transferencia, monto_tarjeta,
                        sesion_caja_id
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ");
                
                $subtotalBase = $totalPagar / 1.18;

                $stmtBoleta->execute([
                    $serie,
                    $numero,
                    $ingreso['id'],
                    $cliente['nombre_completo'] ?? 'Cliente General',
                    $cliente['dni'] ?? '',
                    $cliente['direccion'] ?? '',
                    $subtotalBase,
                    $totalPagar,
                    $cargoPerdida,
                    $detallePerdidas,
                    $metodoPago,
                    $montoEfectivo,
                    $montoYape,
                    $montoPlin,
                    $montoTransferencia,
                    $montoTarjeta,
                    $sesionCajaId
                ]);

                $boletaId = $db->lastInsertId();
            }

            // 5. Marcar ingreso como FINALIZADO
            // NOTA: 'total' es columna GENERATED, no se puede actualizar directamente.
            // Actualizamos 'penalidad' y los otros campos.
            // 5. Actualizar estado del ingreso
            $nuevoEstado = ($hayPendientesKeys || $hayPendientesAlquiler) ? 'PENDIENTE_DEVOLUCION' : 'FINALIZADO';
            
            // Safety override: Si se solicitó devolver todo, forzamos FINALIZADO (ya que las actualizaciones se hicieron al inicio)
            if (!empty($input['devolver_todo'])) {
                $nuevoEstado = 'FINALIZADO';
            }

            // DEBUG LOGGING
            file_put_contents(__DIR__ . '/../../checkout_debug.log', date('Y-m-d H:i:s') . " - Checkout ID: {$ingreso['id']} - InputReturnAll: " . (empty($input['devolver_todo']) ? 'NO' : 'YES') . " - CalcState: {$nuevoEstado} - KeysPending: {$pendientesKeys}\n", FILE_APPEND);


            $stmtUpdIngreso = $db->prepare("
                UPDATE ingresos 
                SET estado = ?, 
                    fecha_salida = NOW(), 
                    penalidad = ?,
                    sesion_caja_id = ?,
                    metodo_pago = ?,
                    monto_efectivo = COALESCE(monto_efectivo, 0) + ?,
                    monto_yape = COALESCE(monto_yape, 0) + ?,
                    monto_plin = COALESCE(monto_plin, 0) + ?,
                    monto_transferencia = COALESCE(monto_transferencia, 0) + ?,
                    monto_tarjeta = COALESCE(monto_tarjeta, 0) + ?
                WHERE id = ?
            ");
            $stmtUpdIngreso->execute([
                $nuevoEstado,
                $input['recargo_penalidad'] ?? 0, 
                $sesionCajaId, 
                $metodoPago,
                $input['monto_efectivo'] ?? 0,
                $input['monto_yape'] ?? 0,
                $input['monto_plin'] ?? 0,
                $input['monto_transferencia'] ?? 0,
                $input['monto_tarjeta'] ?? 0,
                $ingreso['id']
            ]);

            // 6. Finalizar servicios activos y otros consumos de alquiler
            // SOLO si el estado es FINALIZADO. Si es PENDIENTE_DEVOLUCION, mantenemos los items 'EN_USO'.
            $db->prepare("UPDATE servicios_activos SET estado = 'FINALIZADO' WHERE ingreso_id = ?")->execute([$ingreso['id']]);
            
            if ($nuevoEstado === 'FINALIZADO') {
                $db->prepare("UPDATE consumos SET estado_alquiler = 'DEVUELTO' WHERE ingreso_id = ? AND tipo = 'ALQUILER'")->execute([$ingreso['id']]);
                
                // Actualizar Reserva si existe
                if (!empty($ingreso['reserva_id'])) {
                    $db->prepare("UPDATE reservas SET estado = 'COMPLETADA' WHERE id = ?")->execute([$ingreso['reserva_id']]);
                }
            }

            $db->commit();

            Response::success([
                'boleta_id' => $boletaId ? (int)$boletaId : null,
                'numero' => $numeroBoleta,
                'total' => $totalPagar,
                'boleta_generada' => (bool)$boletaId
            ], 201);

        } catch (Exception $e) {
            $db->rollBack();
            // Log error for debugging
            error_log("Checkout Error: " . $e->getMessage());
            Response::error('Error al procesar el checkout: ' . $e->getMessage(), 500);
        }
    }

    public function getBoletaDetail(): void
    {
        $id = $_GET['id'] ?? null;
        if (!$id) Response::error('ID de boleta requerido', 422);

        $db = Database::getInstance();
        
        // Cabecera + Datos de Ingreso
        $stmt = $db->prepare("
            SELECT b.*, 
                   b.created_at as creado_at,
                   CONCAT(b.serie, '-', LPAD(b.numero, 8, '0')) as numero_boleta,
                   i.pagado_inicio, i.monto_pagado_inicio,
                   i.cantidad_adultos, i.cantidad_ninos, i.cantidad_adolescentes, 
                   i.cantidad_adultos_mayores, i.cantidad_academia,
                   i.subtotal_acceso
            FROM boletas b
            JOIN ingresos i ON b.ingreso_id = i.id 
            WHERE b.id = ?
        ");
        $stmt->execute([$id]);
        $boleta = $stmt->fetch();

        if (!$boleta) Response::error('Boleta no encontrada', 404);

        // Fetch Tarifas para los precios unitarios
        $stmtTarifas = $db->query("SELECT categoria, precio FROM tarifas WHERE activo = 1");
        $tarifas = [];
        foreach ($stmtTarifas->fetchAll() as $t) {
            $cat = strtoupper($t['categoria']);
            if (strpos($cat, 'ADULTO') !== false && strpos($cat, 'MAYOR') === false) $tarifas['ADULTO'] = $t['precio'];
            elseif (strpos($cat, 'NI') !== false) $tarifas['NINO'] = $t['precio'];
            elseif (strpos($cat, 'ADOLESC') !== false) $tarifas['ADOLESCENTE'] = $t['precio'];
            elseif (strpos($cat, 'MAYOR') !== false) $tarifas['ADULTO_MAYOR'] = $t['precio'];
            elseif (strpos($cat, 'ACADEMIA') !== false) $tarifas['ACADEMIA'] = $t['precio'];
        }

        $items = [];

        // Generar items de Acceso
        $accesos = [
            ['key' => 'cantidad_adultos', 'label' => 'Acceso Adulto', 'tarifa' => 'ADULTO'],
            ['key' => 'cantidad_ninos', 'label' => 'Acceso Niño', 'tarifa' => 'NINO'],
            ['key' => 'cantidad_adolescentes', 'label' => 'Acceso Adolescente', 'tarifa' => 'ADOLESCENTE'],
            ['key' => 'cantidad_adultos_mayores', 'label' => 'Acceso Adulto Mayor', 'tarifa' => 'ADULTO_MAYOR'],
            ['key' => 'cantidad_academia', 'label' => 'Acceso Academia', 'tarifa' => 'ACADEMIA'],
        ];

        $accessItems = [];

        foreach ($accesos as $acc) {
            $qty = (int)($boleta[$acc['key']] ?? 0);
            if ($qty > 0) {
                $precio = (float)($tarifas[$acc['tarifa']] ?? 0);
                $accessItems[] = [
                    'descripcion' => $acc['label'],
                    'cantidad' => $qty,
                    'precio' => $precio
                ];
            }
        }

        if (empty($accessItems) && $boleta['subtotal_acceso'] > 0) {
            $items[] = [
                'descripcion' => 'Acceso Local',
                'cantidad' => 1,
                'precio' => $boleta['subtotal_acceso']
            ];
        } else {
            $items = array_merge($items, $accessItems);
        }

        // Detalles (Consumos + Servicios)
        $stmtItems = $db->prepare("
            SELECT 
                CASE 
                    WHEN co.tipo = 'SERVICIO' THEN CONCAT(p.nombre, ' (Servicio)')
                    ELSE p.nombre 
                END as descripcion, 
                co.cantidad, 
                co.precio_unitario as precio
            FROM consumos co
            JOIN productos p ON co.producto_id = p.id
            WHERE co.ingreso_id = ?
        ");
        $stmtItems->execute([$boleta['ingreso_id']]);
        $otrosItems = $stmtItems->fetchAll();

        $items = array_merge($items, $otrosItems);

        // Agregar items perdidos si existen
        if (!empty($boleta['detalle_perdidas'])) {
            $perdidas = json_decode($boleta['detalle_perdidas'], true);
            if (is_array($perdidas)) {
                foreach ($perdidas as $perdido) {
                    $items[] = [
                        'descripcion' => '⚠️ PÉRDIDA: ' . ($perdido['nombre'] ?? 'Item perdido'),
                        'cantidad' => (int)($perdido['cantidad'] ?? 1),
                        'precio' => (float)($perdido['precio_unitario'] ?? 0),
                        'es_perdida' => true
                    ];
                }
            }
        }

        Response::success([
            'cabecera' => $boleta,
            'items' => $items
        ]);
    }
    public function anular(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $id = $input['id'] ?? null; // Este ID es el ingreso_id segun lo que manda el frontend
        $motivo = $input['motivo'] ?? 'Anulación por admin';

        if (!$id) Response::error('ID requerido', 422);

        $db = Database::getInstance();
        $db->beginTransaction();
        try {
            // Buscamos la boleta por ingreso_id (o id directo si se cambia el frontend)
            // Asumimos que mandan ingreso_id
            $stmt = $db->prepare("UPDATE boletas SET anulada = 1, motivo_anulacion = ?, anulada_at = NOW() WHERE ingreso_id = ?");
            $stmt->execute([$motivo, $id]);

            // También actualizamos el ingreso para reflejar cancelación? 
            // Por ahora solo anulamos la boleta fiscal.
            
            // Marcar solicitud como completada si existe
            $this->markSolicitudAsCompleted($id, $db);

            $db->commit();
            Response::success(['message' => 'Boleta anulada']);
        } catch(Exception $e) {
            $db->rollBack();
            Response::error($e->getMessage(), 500);
        }
    }

    public function cambiarMetodo(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $id = $input['id'] ?? null; // ingreso_id
        $metodo = $input['metodo'] ?? 'EFECTIVO';
        
        if (!$id) Response::error('ID requerido', 422);

        $db = Database::getInstance();
        $db->beginTransaction();
        try {
            // Buscar boletas asociadas al ingreso
            $stmt = $db->prepare("SELECT total FROM boletas WHERE ingreso_id = ? AND anulada = 0");
            $stmt->execute([$id]);
            $boleta = $stmt->fetch();
            
            if (!$boleta) Response::error('Boleta no encontrada para este ingreso', 404);

            $total = $boleta['total'];
            
            $efectivo = $metodo === 'EFECTIVO' ? $total : 0;
            $yape = $metodo === 'YAPE' ? $total : 0;
            $plin = $metodo === 'PLIN' ? $total : 0;
            $transf = $metodo === 'TRANSFERENCIA' ? $total : 0;
            $tarjeta = $metodo === 'TARJETA' ? $total : 0;

            $stmtUpdate = $db->prepare("
                UPDATE boletas 
                SET metodo_pago = ?, 
                    monto_efectivo = ?, monto_yape = ?, monto_plin = ?, monto_transferencia = ?, monto_tarjeta = ?
                WHERE ingreso_id = ?
            ");
            $stmtUpdate->execute([$metodo, $efectivo, $yape, $plin, $transf, $tarjeta, $id]);

            $stmtUpdateIngreso = $db->prepare("
                UPDATE ingresos 
                SET metodo_pago = ?, monto_efectivo = ?, monto_yape = ?
                WHERE id = ?
            ");
            $stmtUpdateIngreso->execute([$metodo, $efectivo, $yape, $id]);

            $this->markSolicitudAsCompleted($id, $db);

            $db->commit();
            Response::success(['message' => 'Método de pago actualizado']);
        } catch(Exception $e) {
            $db->rollBack();
            Response::error($e->getMessage(), 500);
        }
    }

    public function cambiarMonto(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $id = $input['id'] ?? null; // ingreso_id
        $nuevoMonto = (float)($input['monto'] ?? 0);
        
        if (!$id) Response::error('ID requerido', 422);
        if ($nuevoMonto < 0) Response::error('Monto inválido', 422);

        $db = Database::getInstance();
        $db->beginTransaction();
        try {
            // Buscar boletas activas
            $stmt = $db->prepare("SELECT id, total, metodo_pago FROM boletas WHERE ingreso_id = ? AND anulada = 0");
            $stmt->execute([$id]);
            $boleta = $stmt->fetch();
            
            if (!$boleta) Response::error('Boleta no encontrada para este ingreso', 404);

            $montoAnterior = (float)$boleta['total'];
            $metodo = $boleta['metodo_pago'];

            // 1. Actualizar Boleta
            $subtotal = $nuevoMonto / 1.18;
            $stmtUpdBoleta = $db->prepare("
                UPDATE boletas SET total = ?, subtotal = ?
                WHERE id = ?
            ");
            $stmtUpdBoleta->execute([$nuevoMonto, $subtotal, $boleta['id']]);

            // Actualizar montos de pago en boleta resetéandolos primero
            $db->prepare("UPDATE boletas SET monto_efectivo=0, monto_yape=0, monto_plin=0, monto_transferencia=0, monto_tarjeta=0 WHERE id=?")->execute([$boleta['id']]);

            $columnaMonto = match($metodo) {
                'YAPE' => 'monto_yape',
                'PLIN' => 'monto_plin',
                'TRANSFERENCIA' => 'monto_transferencia',
                'TARJETA' => 'monto_tarjeta',
                default => 'monto_efectivo'
            };
            
            // Asignar nuevo monto a la columna correspondiente
            // Usamos query string interpolation segura para nombre de columna validado por match
            $db->prepare("UPDATE boletas SET $columnaMonto = ? WHERE id=?")->execute([$nuevoMonto, $boleta['id']]);


            // 2. Actualizar Ingreso (Descuento y Montos)
            $stmtIngreso = $db->prepare("SELECT descuento FROM ingresos WHERE id = ?");
            $stmtIngreso->execute([$id]);
            $ingreso = $stmtIngreso->fetch();
            
            $descuentoActual = (float)($ingreso['descuento'] ?? 0);
            $diferencia = $montoAnterior - $nuevoMonto;
            $nuevoDescuento = $descuentoActual + $diferencia;

            $db->prepare("UPDATE ingresos SET descuento = ? WHERE id = ?")->execute([$nuevoDescuento, $id]);

            // Actualizar montos pago ingreso (solo tiene cols efectivo y yape)
            $db->prepare("UPDATE ingresos SET monto_efectivo=0, monto_yape=0 WHERE id=?")->execute([$id]);
            
            if ($metodo === 'YAPE') {
                 $db->prepare("UPDATE ingresos SET monto_yape = ? WHERE id=?")->execute([$nuevoMonto, $id]);
            } elseif ($metodo === 'EFECTIVO' || $metodo === 'MIXTO') {
                 // Si es mixto, asumimos efectivo para simplificar el reajuste manual
                 $db->prepare("UPDATE ingresos SET monto_efectivo = ? WHERE id=?")->execute([$nuevoMonto, $id]);
            }
            // Para otros métodos (TARJETA, PLIN), ingresos se queda en 0 montos (pero estado FINALIZADO y metodo correcto).

            $this->markSolicitudAsCompleted($id, $db);

            $db->commit();
            Response::success(['message' => 'Monto actualizado']);
        } catch(Exception $e) {
            $db->rollBack();
            Response::error($e->getMessage(), 500);
        }
    }

    public function getAjusteItems(): void
    {
        $id = $_GET['id'] ?? null; // ingreso_id
        if (!$id) Response::error('ID de ingreso requerido', 422);

        $db = Database::getInstance();
        
        // 1. Ingreso counts
        $stmtIngreso = $db->prepare("SELECT * FROM ingresos WHERE id = ?");
        $stmtIngreso->execute([$id]);
        $ingreso = $stmtIngreso->fetch();

        if (!$ingreso) Response::error('Ingreso no encontrado', 404);

        // 2. Consumos (solo productos por ahora, servicios/alquileres son mas complejos)
        $stmtConsumos = $db->prepare("
            SELECT co.*, p.nombre 
            FROM consumos co
            JOIN productos p ON co.producto_id = p.id
            WHERE co.ingreso_id = ? AND co.tipo IN ('VENTA', 'ALQUILER', 'SERVICIO')
        ");
        $stmtConsumos->execute([$id]);
        $consumos = $stmtConsumos->fetchAll();

        Response::success([
            'counts' => [
                'cantidad_ninos' => (int)$ingreso['cantidad_ninos'],
                'cantidad_adolescentes' => (int)$ingreso['cantidad_adolescentes'],
                'cantidad_adultos' => (int)$ingreso['cantidad_adultos'],
                'cantidad_adultos_mayores' => (int)$ingreso['cantidad_adultos_mayores'],
                'cantidad_academia' => (int)$ingreso['cantidad_academia']
            ],
            'consumos' => $consumos
        ]);
    }

    public function updateAjusteItems(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $id = $input['ingreso_id'] ?? null;
        $counts = $input['counts'] ?? null;
        $consumos = $input['consumos'] ?? [];

        if (!$id || !$counts) Response::error('Datos incompletos', 422);

        $db = Database::getInstance();
        $db->beginTransaction();
        try {
            // 1. Obtener Tarifas para recalcular acceso
            $stmtTarifas = $db->query("SELECT categoria, precio FROM tarifas WHERE activo = 1");
            $tarifasMap = [];
            foreach ($stmtTarifas->fetchAll() as $t) {
                $cat = strtoupper($t['categoria']);
                if (strpos($cat, 'ADULTO') !== false && strpos($cat, 'MAYOR') === false) $tarifasMap['ADULTO'] = (float)$t['precio'];
                if (strpos($cat, 'NI') !== false && strpos($cat, 'NIVEL') === false) $tarifasMap['NINO'] = (float)$t['precio'];
                if (strpos($cat, 'ADOLE') !== false) $tarifasMap['ADOLESCENTE'] = (float)$t['precio'];
                if (strpos($cat, 'MAYOR') !== false) $tarifasMap['ADULTO_MAYOR'] = (float)$t['precio'];
                if (strpos($cat, 'ACADEMIA') !== false) $tarifasMap['ACADEMIA'] = (float)$t['precio'];
            }

            // 2. Calcular nuevo subtotal_acceso
            $newAcceso = 0;
            $newAcceso += (int)($counts['cantidad_ninos'] ?? 0) * ($tarifasMap['NINO'] ?? 0);
            $newAcceso += (int)($counts['cantidad_adolescentes'] ?? 0) * ($tarifasMap['ADOLESCENTE'] ?? 0);
            $newAcceso += (int)($counts['cantidad_adultos'] ?? 0) * ($tarifasMap['ADULTO'] ?? 0);
            $newAcceso += (int)($counts['cantidad_adultos_mayores'] ?? 0) * ($tarifasMap['ADULTO_MAYOR'] ?? 0);
            $newAcceso += (int)($counts['cantidad_academia'] ?? 0) * ($tarifasMap['ACADEMIA'] ?? 0);

            // 3. Actualizar Ingreso (Counts y Acceso) y Resetear Descuento
            $stmtUpdIngreso = $db->prepare("
                UPDATE ingresos SET 
                    cantidad_ninos = ?, cantidad_adolescentes = ?, cantidad_adultos = ?, 
                    cantidad_adultos_mayores = ?, cantidad_academia = ?,
                    subtotal_acceso = ?, descuento = 0
                WHERE id = ?
            ");
            $stmtUpdIngreso->execute([
                $counts['cantidad_ninos'] ?? 0, $counts['cantidad_adolescentes'] ?? 0, $counts['cantidad_adultos'] ?? 0,
                $counts['cantidad_adultos_mayores'] ?? 0, $counts['cantidad_academia'] ?? 0,
                $newAcceso, $id
            ]);

            // 4. Actualizar Consumos
            $db->prepare("DELETE FROM consumos WHERE ingreso_id = ? AND tipo IN ('VENTA', 'ALQUILER', 'SERVICIO')")->execute([$id]);
            
            foreach ($consumos as $c) {
                $productoId = $c['producto_id'];
                $cantidad = (float)$c['cantidad'];
                $precio = (float)$c['precio_unitario'];
                $totalItem = $cantidad * $precio;

                $db->prepare("
                    INSERT INTO consumos (ingreso_id, producto_id, cantidad, precio_unitario, tipo)
                    VALUES (?, ?, ?, ?, ?)
                ")->execute([$id, $productoId, $cantidad, $precio, $c['tipo'] ?? 'VENTA']);
            }

            // Recalcular subtotales reales
            $stmtSumCons = $db->prepare("SELECT SUM(total) FROM consumos WHERE ingreso_id = ? AND tipo IN ('VENTA', 'ALQUILER')");
            $stmtSumCons->execute([$id]);
            $newSubtotalConsumos = (float)$stmtSumCons->fetchColumn();

            $stmtSumServ = $db->prepare("SELECT SUM(total) FROM consumos WHERE ingreso_id = ? AND tipo = 'SERVICIO'");
            $stmtSumServ->execute([$id]);
            $newSubtotalServicios = (float)$stmtSumServ->fetchColumn();

            // Actualizar ingresos con los nuevos subtotales
            $db->prepare("UPDATE ingresos SET subtotal_consumos = ?, subtotal_servicios = ? WHERE id = ?")
               ->execute([$newSubtotalConsumos, $newSubtotalServicios, $id]);

            // 5. Recalcular Total Final
            $stmtIngresoFinal = $db->prepare("
                SELECT subtotal_acceso, subtotal_consumos, subtotal_servicios, penalidad, descuento, pagado_inicio, monto_pagado_inicio
                FROM ingresos WHERE id = ?
            ");
            $stmtIngresoFinal->execute([$id]);
            $inf = $stmtIngresoFinal->fetch();

            $totalBruto = (float)$inf['subtotal_acceso'] + (float)$inf['subtotal_consumos'] + (float)$inf['subtotal_servicios'] + (float)$inf['penalidad'] - (float)$inf['descuento'];
            
            // Si hubo pago al inicio, el total de la boleta (saldo restante) debe descontarlo
            $newTotalBoleta = $totalBruto;
            if (!empty($inf['pagado_inicio'])) {
                $newTotalBoleta -= (float)$inf['monto_pagado_inicio'];
                if ($newTotalBoleta < 0) $newTotalBoleta = 0;
            }

            // 6. Actualizar Boleta
            $stmtBoleta = $db->prepare("SELECT id, metodo_pago FROM boletas WHERE ingreso_id = ? AND anulada = 0");
            $stmtBoleta->execute([$id]);
            $boleta = $stmtBoleta->fetch();

            if ($boleta) {
                $metodo = $boleta['metodo_pago'];
                $subtotal = $newTotalBoleta / 1.18;
                
                $db->prepare("UPDATE boletas SET total = ?, subtotal = ? WHERE id = ?")
                   ->execute([$newTotalBoleta, $subtotal, $boleta['id']]);

                // Sincronizar columna de monto específico en boleta
                $db->prepare("UPDATE boletas SET monto_efectivo=0, monto_yape=0, monto_plin=0, monto_transferencia=0, monto_tarjeta=0 WHERE id=?")
                   ->execute([$boleta['id']]);

                $columna = match($metodo) {
                    'YAPE' => 'monto_yape',
                    'PLIN' => 'monto_plin',
                    'TRANSFERENCIA' => 'monto_transferencia',
                    'TARJETA' => 'monto_tarjeta',
                    default => 'monto_efectivo'
                };
                $db->prepare("UPDATE boletas SET $columna = ? WHERE id = ?")->execute([$newTotalBoleta, $boleta['id']]);

                // Sincronizar montos en ingresos
                $db->prepare("UPDATE ingresos SET monto_efectivo=0, monto_yape=0 WHERE id=?")->execute([$id]);
                if ($metodo === 'YAPE') $db->prepare("UPDATE ingresos SET monto_yape = ? WHERE id=?")->execute([$newTotalBoleta, $id]);
                elseif ($metodo === 'EFECTIVO' || $metodo === 'MIXTO') $db->prepare("UPDATE ingresos SET monto_efectivo = ? WHERE id=?")->execute([$newTotalBoleta, $id]);
            }

            $this->markSolicitudAsCompleted($id, $db);

            $db->commit();
            Response::success(['message' => 'Items y total actualizados correctamente', 'nuevo_total' => $newTotalBoleta]);
        } catch(\Exception $e) {
            $db->rollBack();
            Response::error($e->getMessage(), 500);
        }
    }

    private function markSolicitudAsCompleted($ingresoId, $db)
    {
        $stmt = $db->prepare("UPDATE solicitudes_ajustes SET estado = 'COMPLETADA' WHERE ingreso_id = ? AND estado = 'APROBADA'");
        $stmt->execute([$ingresoId]);
    }
}
