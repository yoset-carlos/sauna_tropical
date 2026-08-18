<?php
// backend/src/Controllers/IngresosController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;

class IngresosController
{
    public function store(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance();
        
        try {
            $db->beginTransaction();

            // 1. Obtener tarifas vigentes
            $stmtTarifas = $db->query("SELECT categoria, precio FROM tarifas WHERE activo = 1");
            $tarifasMap = [];
            foreach ($stmtTarifas->fetchAll() as $t) {
                $cat = strtoupper($t['categoria']);
                if (strpos($cat, 'NI') === 0 && strpos($cat, 'NIVEL') === false) {
                    $cat = 'NINO';
                }
                $tarifasMap[$cat] = (float)$t['precio'];
            }

            // 2. Calcular subtotal de acceso
            $subtotalAcceso = 0;
            $subtotalAcceso += ($input['cantidad_ninos'] ?? 0) * ($tarifasMap['NINO'] ?? 0);
            $subtotalAcceso += ($input['cantidad_adolescentes'] ?? 0) * ($tarifasMap['ADOLESCENTE'] ?? 0);
            $subtotalAcceso += ($input['cantidad_adultos'] ?? 0) * ($tarifasMap['ADULTO'] ?? 0);
            $subtotalAcceso += ($input['cantidad_adultos_mayores'] ?? 0) * ($tarifasMap['ADULTO_MAYOR'] ?? 0);
            $subtotalAcceso += ($input['cantidad_academia'] ?? 0) * ($tarifasMap['ACADEMIA'] ?? 0);

            // LOGIC PAGO ANTICIPADO
            $pagoAnticipado = !empty($input['pago_anticipado']);
            $montoPagadoInicio = 0.00;
            $sesionCajaId = null;
            $boletaId = null;
            $numeroBoleta = null;

            if ($pagoAnticipado) {
                // Verificar sesión de caja
                $stmtSesion = $db->prepare("SELECT id FROM sesiones_caja WHERE usuario_id = ? AND estado = 'ABIERTA'");
                $stmtSesion->execute([$input['usuario_id'] ?? 1]);
                $sesion = $stmtSesion->fetch();
                
                // Fallback: Buscar CUALQUIER sesión abierta si la del usuario falla
                if (!$sesion) {
                     $sesion = $db->query("SELECT id FROM sesiones_caja WHERE estado = 'ABIERTA' ORDER BY id DESC LIMIT 1")->fetch();
                }

                if (!$sesion) {
                    throw new \Exception("No hay ninguna sesión de caja abierta. Por favor abra una caja antes de cobrar.");
                }
                $sesionCajaId = $sesion['id'];

                $montoEfectivo = (float)($input['monto_efectivo'] ?? 0);
                $montoYape = (float)($input['monto_yape'] ?? 0);
                $montoPagadoInicio = $montoEfectivo + $montoYape;

                if ($montoPagadoInicio < $subtotalAcceso) {
                    // Opcional: Permitir pago parcial o exigir total. Asumimos exigir total del acceso.
                    // throw new \Exception("El monto pagado debe cubrir el costo de acceso (S/ $subtotalAcceso)");
                }
            }

            // 3. Generar código correlativo (ej: ING-2026-0001)
            $count = $db->query("SELECT COUNT(*) FROM ingresos")->fetchColumn();
            $codigo = "ING-" . date('Y') . "-" . str_pad((string)($count + 1), 5, '0', STR_PAD_LEFT);

            // 4. Insertar ingreso
            // Nota: Se han agregado columnas pagado_inicio y monto_pagado_inicio directamente en la SQL
            $totalGeneral = $subtotalAcceso; // Inicialmente solo acceso, luego sumamos consumos si hay

            $stmt = $db->prepare("
                INSERT INTO ingresos (
                    codigo, cliente_id, reserva_id, 
                    cantidad_ninos, cantidad_adolescentes, cantidad_adultos, 
                    cantidad_adultos_mayores, cantidad_academia,
                    llaves_entregadas, subtotal_acceso, usuario_id, estado,
                    pagado_inicio, monto_pagado_inicio,
                    monto_efectivo, monto_yape, monto_plin
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVO', ?, ?, ?, ?, ?)
            ");

            $montoEfectivo = (float)($input['monto_efectivo'] ?? 0);
            $montoYape = (float)($input['monto_yape'] ?? 0);
            $montoPlin = (float)($input['monto_plin'] ?? 0);
            $montoTransferencia = (float)($input['monto_transferencia'] ?? 0);
            $montoTarjeta = (float)($input['monto_tarjeta'] ?? 0);

            $montoPagadoInicio = $montoEfectivo + $montoYape + $montoPlin + $montoTransferencia + $montoTarjeta;
            $pagoAnticipado = $montoPagadoInicio > 0;

            // Si hay reserva, sumar el adelanto al monto pagado inicio
            if (!empty($input['reserva_id'])) {
                $stmtReservaAdelanto = $db->prepare("SELECT adelanto FROM reservas WHERE id = ?");
                $stmtReservaAdelanto->execute([$input['reserva_id']]);
                $adelantoReserva = (float)$stmtReservaAdelanto->fetchColumn();
                if ($adelantoReserva > 0) {
                    $montoPagadoInicio += $adelantoReserva;
                    $pagoAnticipado = true;
                    // El adelanto suele ser yape/transferencia, pero por ahora lo dejamos en el total
                }
            }

            $stmt->execute([
                $codigo,
                $input['cliente_id'] ?? null,
                $input['reserva_id'] ?? null,
                $input['cantidad_ninos'] ?? 0,
                $input['cantidad_adolescentes'] ?? 0,
                $input['cantidad_adultos'] ?? 0,
                $input['cantidad_adultos_mayores'] ?? 0,
                $input['cantidad_academia'] ?? 0,
                $input['llaves_entregadas'] ?? 0,
                $subtotalAcceso,
                $input['usuario_id'] ?? 1,
                $pagoAnticipado ? 1 : 0,
                $montoPagadoInicio,
                $montoEfectivo,
                $montoYape,
                $montoPlin
            ]);

            $ingresoId = $db->lastInsertId();
            
            // 4.5. Si hay reserva, vincularla, crear consumo de servicio e iniciar timer
            if (!empty($input['reserva_id'])) {
                // Consultamos datos de la reserva
                $stmtRes = $db->prepare("SELECT * FROM reservas WHERE id = ?");
                $stmtRes->execute([$input['reserva_id']]);
                $reserva = $stmtRes->fetch();

                if ($reserva) {
                    // Validar si el recurso ya está ocupado por un servicio activo
                    $stmtCheckOcupado = $db->prepare("
                        SELECT COUNT(*) FROM servicios_activos sa
                        JOIN recursos r ON sa.recurso_id = r.id
                        WHERE sa.recurso_id = ? AND sa.estado != 'FINALIZADO'
                    ");
                    $stmtCheckOcupado->execute([$reserva['recurso_id']]);
                    $ocupado = (int)$stmtCheckOcupado->fetchColumn();

                    if ($ocupado > 0) {
                        $stmtRecName = $db->prepare("SELECT nombre FROM recursos WHERE id = ?");
                        $stmtRecName->execute([$reserva['recurso_id']]);
                        $nombreRecurso = $stmtRecName->fetchColumn();
                        throw new \Exception("El servicio '$nombreRecurso' ya se encuentra OCUPADO actualmente. No puede iniciar la estadía hasta que el servicio esté libre.");
                    }

                    // Marcar reserva como EN_USO
                    $stmtUpdRes = $db->prepare("UPDATE reservas SET estado = 'EN_USO', ingreso_id = ? WHERE id = ?");
                    $stmtUpdRes->execute([$ingresoId, $input['reserva_id']]);

                    // Determinar qué producto de servicio usar (basado en el tipo de recurso)
                    $stmtRecurso = $db->prepare("SELECT tipo FROM recursos WHERE id = ?");
                    $stmtRecurso->execute([$reserva['recurso_id']]);
                    $tipoRecurso = $stmtRecurso->fetchColumn();
                    
                    // IDs de productos creados: Sauna Privado (25), Jacuzzi (26)
                    $productoId = (strpos(strtoupper($tipoRecurso), 'JACUZZI') !== false) ? 26 : 25;
                    
                    // Crear el consumo de servicio
                    $stmtConsumo = $db->prepare("
                        INSERT INTO consumos (ingreso_id, producto_id, tipo, cantidad, precio_unitario, total)
                        VALUES (?, ?, 'SERVICIO', 1, ?, ?)
                    ");
                    $stmtConsumo->execute([$ingresoId, $productoId, $reserva['precio_total'], $reserva['precio_total']]);
                    $consumoId = $db->lastInsertId();

                    // Iniciar Timer en servicios_activos
                    $stmtTimer = $db->prepare("
                        INSERT INTO servicios_activos (consumo_id, recurso_id, ingreso_id, hora_inicio, hora_fin_estimada, duracion_original)
                        VALUES (?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL ? MINUTE), ?)
                    ");
                    $stmtTimer->execute([
                        $consumoId,
                        $reserva['recurso_id'],
                        $ingresoId,
                        $reserva['duracion_minutos'],
                        $reserva['duracion_minutos']
                    ]);
                    
                    // Actualizar el subtotal de servicios del ingreso y el total general
                    $stmtUpdIngreso = $db->prepare("UPDATE ingresos SET subtotal_servicios = subtotal_servicios + ? WHERE id = ?");
                    $stmtUpdIngreso->execute([$reserva['precio_total'], $ingresoId]);
                }
            }

            // 5. Generar Boleta SI hubo pago anticipado
            if ($pagoAnticipado && $montoPagadoInicio > 0) {
                $serie = 'B001';
                $maxNumero = $db->query("SELECT MAX(numero) FROM boletas WHERE serie = '$serie'")->fetchColumn();
                $numero = $maxNumero ? ((int)$maxNumero + 1) : 1;
                $numeroBoleta = "$serie-" . str_pad((string)$numero, 8, '0', STR_PAD_LEFT);

                // Obtener datos cliente
                $clienteNombre = 'Cliente General';
                $clienteDni = '';
                $clienteDireccion = '';
                if (!empty($input['cliente_id'])) {
                    $stmtC = $db->prepare("SELECT * FROM clientes WHERE id = ?");
                    $stmtC->execute([$input['cliente_id']]);
                    $cli = $stmtC->fetch();
                    if ($cli) {
                        $clienteNombre = $cli['nombre_completo'];
                        $clienteDni = $cli['dni'];
                        $clienteDireccion = $cli['direccion'];
                    }
                }

                $metodoPago = 'EFECTIVO';
                if ($montoPagadoInicio > $montoEfectivo) $metodoPago = 'MIXTO';
                elseif ($montoYape > 0) $metodoPago = 'YAPE';
                elseif ($montoPlin > 0) $metodoPago = 'PLIN';

                $stmtBoleta = $db->prepare("
                    INSERT INTO boletas (
                        serie, numero, ingreso_id, 
                        cliente_nombre, cliente_dni, cliente_direccion,
                        subtotal, total, 
                        metodo_pago, monto_efectivo, monto_yape, monto_plin, monto_transferencia, monto_tarjeta,
                        sesion_caja_id
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ");
                
                $subtotalBase = $montoPagadoInicio / 1.18; // Asumiendo IGV incluido

                $stmtBoleta->execute([
                    $serie,
                    $numero,
                    $ingresoId,
                    $clienteNombre,
                    $clienteDni,
                    $clienteDireccion,
                    $subtotalBase,
                    $montoPagadoInicio,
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

            $db->commit();

            Response::success([
                'id' => (int)$ingresoId,
                'codigo' => $codigo,
                'total_acceso' => $subtotalAcceso,
                'pagado_inicio' => $pagoAnticipado,
                'boleta_generada' => $numeroBoleta,
                'boleta_id' => $boletaId
            ], 201);

        } catch (\Exception $e) {
            $db->rollBack();
            Response::error('Error al registrar ingreso: ' . $e->getMessage(), 500);
        }
    }

    public function getTarifas(): void
    {
        $db = Database::getInstance();
        $stmt = $db->query("SELECT * FROM tarifas WHERE activo = 1");
        Response::success($stmt->fetchAll());
    }

    public function addPersonas(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $ingresoId = $input['ingreso_id'] ?? null;

        if (!$ingresoId) {
            Response::error('ID de ingreso requerido', 422);
        }

        $db = Database::getInstance();
        
        try {
            $db->beginTransaction();

            // 1. Obtener ingreso actual
            $stmt = $db->prepare("SELECT * FROM ingresos WHERE id = ?");
            $stmt->execute([$ingresoId]);
            $ingreso = $stmt->fetch(\PDO::FETCH_ASSOC);

            if (!$ingreso) {
                Response::error('Ingreso no encontrado', 404);
            }

            // 2. Obtener tarifas
            $stmtTarifas = $db->query("SELECT categoria, precio FROM tarifas WHERE activo = 1");
            $tarifasMap = [];
            foreach ($stmtTarifas->fetchAll() as $t) {
                $cat = strtoupper($t['categoria']);
                if (strpos($cat, 'NI') === 0 && strpos(strtoupper($cat), 'NIVEL') === false) {
                    $cat = 'NINO';
                }
                $tarifasMap[$cat] = (float)$t['precio'];
            }

            // 3. Inputs (cantidades A AÑADIR)
            $addNinos = (int)($input['cantidad_ninos'] ?? 0);
            $addAdolescentes = (int)($input['cantidad_adolescentes'] ?? 0);
            $addAdultos = (int)($input['cantidad_adultos'] ?? 0);
            $addAdultosMayores = (int)($input['cantidad_adultos_mayores'] ?? 0);
            $addAcademia = (int)($input['cantidad_academia'] ?? 0);
            $addCandados = (int)($input['cantidad_candados'] ?? 0);

            if ($addNinos + $addAdolescentes + $addAdultos + $addAdultosMayores + $addAcademia + $addCandados === 0) {
                 Response::error('Debe agregar al menos una persona o candado', 422);
            }

            // 4. Calcular costo adicional
            $costoAdicional = 0;
            $costoAdicional += $addNinos * ($tarifasMap['NINO'] ?? 0);
            $costoAdicional += $addAdolescentes * ($tarifasMap['ADOLESCENTE'] ?? 0);
            $costoAdicional += $addAdultos * ($tarifasMap['ADULTO'] ?? 0);
            $costoAdicional += $addAdultosMayores * ($tarifasMap['ADULTO_MAYOR'] ?? 0);
            $costoAdicional += $addAcademia * ($tarifasMap['ACADEMIA'] ?? 0);

            // 5. Actualizar ingreso
            $newNinos = $ingreso['cantidad_ninos'] + $addNinos;
            $newAdolescentes = $ingreso['cantidad_adolescentes'] + $addAdolescentes;
            $newAdultos = $ingreso['cantidad_adultos'] + $addAdultos;
            $newAdultosMayores = $ingreso['cantidad_adultos_mayores'] + $addAdultosMayores;
            $newAcademia = $ingreso['cantidad_academia'] + $addAcademia;
            $newSubtotalAcceso = $ingreso['subtotal_acceso'] + $costoAdicional;
            
            // Agregar candados/llaves
            $addCandados = (int)($input['cantidad_candados'] ?? 0);
            $newLlaves = $ingreso['llaves_entregadas'] + $addCandados;

            $stmtUpdate = $db->prepare("
                UPDATE ingresos SET 
                    cantidad_ninos = ?,
                    cantidad_adolescentes = ?,
                    cantidad_adultos = ?,
                    cantidad_adultos_mayores = ?,
                    cantidad_academia = ?,
                    llaves_entregadas = ?,
                    subtotal_acceso = ?
                WHERE id = ?
            ");
            $stmtUpdate->execute([
                $newNinos, $newAdolescentes, $newAdultos, $newAdultosMayores, $newAcademia, $newLlaves, $newSubtotalAcceso, $ingresoId
            ]);

            // Actualizar el TOTAL general llamando a updateIngresoTotals para asegurar sincronía
            $consumosCtrl = new \App\Controllers\ConsumosController();
            $consumosCtrl->updateIngresoTotals((int)$ingresoId);

            $db->commit();
            
            Response::success([
                'id' => $ingresoId,
                'costo_adicional' => $costoAdicional
            ]);

        } catch (\PDOException $e) {
            $db->rollBack();
            Response::error('Error al actualizar ingreso', 500, $e->getMessage());
        }
    }

    public function getActivos(): void
    {
        $db = Database::getInstance();
        $stmt = $db->query("
            SELECT 
                i.*, 
                COALESCE(c.nombre_completo, r.nombre_temporal, 'Cliente General') as cliente_nombre,
                (SELECT COUNT(*) FROM servicios_activos sa WHERE sa.ingreso_id = i.id AND sa.estado != 'FINALIZADO') as servicios_con_timer,
                (SELECT COUNT(*) FROM consumos co WHERE co.ingreso_id = i.id AND co.tipo = 'ALQUILER' AND co.estado_alquiler = 'EN_USO') as items_pendientes_alquiler,
                (COALESCE(i.monto_efectivo,0) + COALESCE(i.monto_yape,0) + COALESCE(i.monto_plin,0) + COALESCE(i.monto_transferencia,0) + COALESCE(i.monto_tarjeta,0) + CASE WHEN i.pagado_inicio=1 THEN COALESCE(i.monto_pagado_inicio,0) ELSE 0 END) as total_pagado_calculado,
                CASE WHEN i.pagado_inicio = 1 THEN 'PAGADO ENTRADA' ELSE 'PENDIENTE' END as estado_pago_label
            FROM ingresos i
            LEFT JOIN clientes c ON i.cliente_id = c.id
            LEFT JOIN reservas r ON i.reserva_id = r.id
            WHERE i.estado != 'FINALIZADO'
            ORDER BY 
                CASE WHEN i.estado = 'PENDIENTE_DEVOLUCION' THEN 0 ELSE 1 END,
                i.fecha_ingreso DESC
        ");
        Response::success($stmt->fetchAll());
    }

    public function devolverLlaves(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (empty($input['ingreso_id']) || !isset($input['cantidad'])) {
            Response::error('Datos incompletos', 422);
        }

        $cantidad = (int)$input['cantidad'];
        if ($cantidad <= 0) {
            Response::error('La cantidad debe ser mayor a 0', 400);
        }

        $db = Database::getInstance();
        
        try {
            $db->beginTransaction();

            $stmt = $db->prepare("SELECT * FROM ingresos WHERE id = ?");
            $stmt->execute([$input['ingreso_id']]);
            $ingreso = $stmt->fetch();

            if (!$ingreso) {
                Response::error('Ingreso no encontrado', 404);
            }

            $currentDevueltas = (int)$ingreso['llaves_devueltas'];
            $totalEntregadas = (int)$ingreso['llaves_entregadas'];
            
            if (($currentDevueltas + $cantidad) > $totalEntregadas) {
                Response::error("No se pueden devolver más llaves de las entregadas ($totalEntregadas)", 400);
            }

            $newDevueltas = $currentDevueltas + $cantidad;
            
            $stmtUpd = $db->prepare("UPDATE ingresos SET llaves_devueltas = ? WHERE id = ?");
            $stmtUpd->execute([$newDevueltas, $ingreso['id']]);

            $db->commit();
            Response::success(['llaves_devueltas' => $newDevueltas]);

        } catch (\Exception $e) {
            $db->rollBack();
            Response::error('Error al devolver llaves', 500, $e->getMessage());
        }
    }
}
