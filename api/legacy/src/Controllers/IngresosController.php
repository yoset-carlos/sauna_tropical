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
            // 0. Validar / Crear cliente si es manual
            $clienteId = $input['cliente_id'] ?? null;
            if (!$clienteId && !empty($input['cliente_nombre'])) {
                $nombreManual = trim($input['cliente_nombre']);
                $dniManual = !empty($input['cliente_dni']) ? trim($input['cliente_dni']) : null;

                // Buscar por DNI primero
                if ($dniManual) {
                    $stmtSearch = $db->prepare("SELECT id, nombre_completo FROM clientes WHERE dni = ?");
                    $stmtSearch->execute([$dniManual]);
                    $existing = $stmtSearch->fetch();
                    if ($existing) {
                        $clienteId = $existing['id'];
                    }
                }

                // Si no hay DNI o no se encontró, buscar por nombre exacto
                if (!$clienteId) {
                    $stmtSearch = $db->prepare("SELECT id FROM clientes WHERE nombre_completo = ?");
                    $stmtSearch->execute([$nombreManual]);
                    $existing = $stmtSearch->fetch();
                    if ($existing) {
                        $clienteId = $existing['id'];
                    }
                }

                // Si aún no hay ID, crear cliente
                if (!$clienteId) {
                    $stmtInsertCli = $db->prepare("INSERT INTO clientes (dni, nombre_completo) VALUES (?, ?)");
                    $stmtInsertCli->execute([$dniManual, $nombreManual]);
                    $clienteId = $db->lastInsertId();
                }
            }

            // 0.1 Validar si el cliente ya tiene un ingreso activo
            if ($clienteId) {
                $stmtCheck = $db->prepare("SELECT id FROM ingresos WHERE cliente_id = ? AND estado = 'ACTIVO'");
                $stmtCheck->execute([$clienteId]);
                if ($stmtCheck->fetch()) {
                    $stmtNombre = $db->prepare("SELECT nombre_completo FROM clientes WHERE id = ?");
                    $stmtNombre->execute([$clienteId]);
                    $nombreCliente = $stmtNombre->fetchColumn() ?: 'El cliente';
                    
                    Response::error("$nombreCliente ya tiene una cuenta ACTIVA. Debe cerrar la cuenta anterior antes de abrir una nueva.", 400);
                    return;
                }
            }

            $db->beginTransaction();

            // 1. Obtener tarifas vigentes y calcular subtotal dinámicamente
            $stmtTarifas = $db->query("SELECT categoria, precio FROM tarifas WHERE activo = 1");
            $tarifasList = $stmtTarifas->fetchAll();

            // Build a map: column_name => price
            $tarifaColMap = [];
            foreach ($tarifasList as $t) {
                $cat = strtoupper(trim($t['categoria']));
                if (strpos($cat, 'ADULTO') !== false && strpos($cat, 'MAYOR') === false) $col = 'cantidad_adultos';
                elseif (strpos($cat, 'NI') !== false && strpos($cat, 'NIVEL') === false) $col = 'cantidad_ninos';
                elseif (strpos($cat, 'ADOLESC') !== false) $col = 'cantidad_adolescentes';
                elseif (strpos($cat, 'MAYOR') !== false) $col = 'cantidad_adultos_mayores';
                elseif (strpos($cat, 'ACADEMIA') !== false) $col = 'cantidad_academia';
                else {
                    $safeName = strtolower(trim($t['categoria']));
                    $safeName = preg_replace('/[^a-z0-9_]+/', '_', $safeName);
                    $col = 'cantidad_' . $safeName;
                }
                $tarifaColMap[$col] = (float)$t['precio'];
            }

            // 2. Calcular subtotal de acceso dinámicamente
            $subtotalAcceso = 0;
            foreach ($tarifaColMap as $col => $precio) {
                $subtotalAcceso += (int)($input[$col] ?? 0) * $precio;
            }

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

                $montoEfectivoInput = (float)($input['monto_efectivo'] ?? 0);
                $montoYape = (float)($input['monto_yape'] ?? 0);
                $montoPlin = (float)($input['monto_plin'] ?? 0);
                $montoTransferencia = (float)($input['monto_transferencia'] ?? 0);
                $montoTarjeta = (float)($input['monto_tarjeta'] ?? 0);
                
                $totalDigital = $montoYape + $montoPlin + $montoTransferencia + $montoTarjeta;
                $montoInputTotal = $montoEfectivoInput + $totalDigital;
                
                $vuelto = 0;
                if ($montoInputTotal > $subtotalAcceso) {
                    $vuelto = $montoInputTotal - $subtotalAcceso;
                }
                
                $montoEfectivo = max(0, $montoEfectivoInput - $vuelto);
                $montoPagadoInicio = $montoEfectivo + $totalDigital;

                if ($montoPagadoInicio < $subtotalAcceso) {
                    // Opcional: Permitir pago parcial o exigir total. Asumimos exigir total del acceso.
                    // throw new \Exception("El monto pagado debe cubrir el costo de acceso (S/ $subtotalAcceso)");
                }
            }

            // 3. Generar código correlativo (ej: ING-2026-0001)
            // [D-0] Antes: COUNT(*)+1. Ver siguienteCodigoIngreso() para el motivo del cambio.
            $codigo = $this->siguienteCodigoIngreso($db);

            // 4. Insertar ingreso
            // Nota: Se han agregado columnas pagado_inicio y monto_pagado_inicio directamente en la SQL
            $subtotalConsumos = 0;
            $items = $input['consumos'] ?? [];
            
            // Pre-calcular subtotal de consumos para el total inicial
            foreach ($items as $item) {
                $stmtP = $db->prepare("SELECT precio_venta, precio_alquiler, tipo FROM productos WHERE id = ?");
                $stmtP->execute([$item['producto_id']]);
                $p = $stmtP->fetch();
                if ($p) {
                    $precio = ($p['tipo'] === 'ALQUILER') ? (float)$p['precio_alquiler'] : (float)$p['precio_venta'];
                    $subtotalConsumos += $precio * (int)$item['cantidad'];
                }
            }

            $totalGeneral = $subtotalAcceso + $subtotalConsumos;

            // Build dynamic INSERT for cantidad_ columns
            $cantidadCols = array_keys($tarifaColMap);
            $cantidadValues = [];
            foreach ($cantidadCols as $col) {
                $cantidadValues[] = (int)($input[$col] ?? 0);
            }

            $colSql = implode(', ', array_map(fn($c) => "`$c`", $cantidadCols));
            $placeholders = implode(', ', array_fill(0, count($cantidadCols), '?'));

            if ($pagoAnticipado) {
                $montoEfectivoInput = (float)($input['monto_efectivo'] ?? 0);
                $montoYape = (float)($input['monto_yape'] ?? 0);
                $montoPlin = (float)($input['monto_plin'] ?? 0);
                $montoTransferencia = (float)($input['monto_transferencia'] ?? 0);
                $montoTarjeta = (float)($input['monto_tarjeta'] ?? 0);
                
                $totalDigital = $montoYape + $montoPlin + $montoTransferencia + $montoTarjeta;
                $montoInputTotal = $montoEfectivoInput + $totalDigital;
                
                $vuelto = 0;
                if ($montoInputTotal > $totalGeneral) {
                    $vuelto = $montoInputTotal - $totalGeneral;
                }
                
                $montoEfectivo = max(0, $montoEfectivoInput - $vuelto);
            } else {
                $montoEfectivo = 0;
                $montoYape = 0;
                $montoPlin = 0;
                $montoTransferencia = 0;
                $montoTarjeta = 0;
                $totalDigital = 0;
            }

            $montoPagadoInicio = $montoEfectivo + ($pagoAnticipado ? $totalDigital : 0);

            // Si hay reserva, sumar el adelanto al monto pagado inicio
            if (!empty($input['reserva_id'])) {
                $stmtReservaAdelanto = $db->prepare("SELECT adelanto FROM reservas WHERE id = ?");
                $stmtReservaAdelanto->execute([$input['reserva_id']]);
                $adelantoReserva = (float)$stmtReservaAdelanto->fetchColumn();
                if ($adelantoReserva > 0) {
                    $montoPagadoInicio += $adelantoReserva;
                    $pagoAnticipado = true;
                }
            }

            $stmt = $db->prepare("
                INSERT INTO ingresos (
                    codigo, cliente_id, reserva_id, 
                    $colSql,
                    llaves_entregadas, subtotal_acceso, subtotal_consumos,
                    usuario_id, estado,
                    pagado_inicio, monto_pagado_inicio,
                    monto_efectivo, monto_yape, monto_plin, monto_transferencia, monto_tarjeta,
                    created_at, fecha_ingreso
                ) VALUES (?, ?, ?, $placeholders, ?, ?, ?, ?, 'ACTIVO', ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
            ");

            // [D-0] Reintento ante colisión del correlativo. Dos cajas abriendo
            // cuenta a la vez pueden calcular el mismo número: el UNIQUE lo
            // rechaza (1062) y aquí se recalcula en vez de abortar la operación.
            // Un fallo 1062 solo cancela la sentencia, no la transacción, así que
            // es seguro reintentar dentro de ella.
            $intentosCodigo = 0;
            while (true) {
                try {
                    $stmt->execute(array_merge(
                        [$codigo, $clienteId, $input['reserva_id'] ?? null],
                        $cantidadValues,
                        [
                            $input['llaves_entregadas'] ?? 1, $subtotalAcceso, $subtotalConsumos,
                            $input['usuario_id'] ?? 1,
                            $pagoAnticipado ? 1 : 0, $montoPagadoInicio,
                            $montoEfectivo, $montoYape, $montoPlin, $montoTransferencia, $montoTarjeta
                        ]
                    ));
                    break;
                } catch (\PDOException $e) {
                    $esDuplicado = ($e->errorInfo[1] ?? null) === 1062;
                    if (!$esDuplicado || ++$intentosCodigo >= 5) {
                        throw $e;
                    }
                    $codigo = $this->siguienteCodigoIngreso($db);
                }
            }



            $ingresoId = $db->lastInsertId();

            // 5. Insertar consumos iniciales
            foreach ($items as $item) {
                // Obtener datos del producto para el stock
                $stmtP = $db->prepare("SELECT id, tipo, stock, nombre, precio_venta, precio_alquiler FROM productos WHERE id = ? FOR UPDATE");
                $stmtP->execute([$item['producto_id']]);
                $prod = $stmtP->fetch();

                if ($prod) {
                    $precio = ($prod['tipo'] === 'ALQUILER') ? (float)$prod['precio_alquiler'] : (float)$prod['precio_venta'];
                    
                    $stmtC = $db->prepare("
                        INSERT INTO consumos (ingreso_id, producto_id, cantidad, precio_unitario, tipo, estado_alquiler, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, NOW())
                    ");
                    $stmtC->execute([
                        $ingresoId,
                        $item['producto_id'],
                        $item['cantidad'],
                        $precio,
                        $prod['tipo'],
                        ($prod['tipo'] === 'ALQUILER') ? 'EN_USO' : null
                    ]);

                    // Actualizar stock si no es servicio
                    if ($prod['tipo'] !== 'SERVICIO') {
                        $db->prepare("UPDATE productos SET stock = stock - ? WHERE id = ?")
                           ->execute([(int)$item['cantidad'], $item['producto_id']]);
                    }
                }
            }
            
            // 4.5. Si hay reserva, vincularla, crear consumo de servicio e iniciar timer
            if (!empty($input['reserva_id'])) {
                // Consultamos datos de la reserva
                $stmtRes = $db->prepare("SELECT * FROM reservas WHERE id = ?");
                $stmtRes->execute([$input['reserva_id']]);
                $reserva = $stmtRes->fetch();

                if ($reserva) {
                    // Validar si el recurso ya alcanzó su capacidad máxima de servicios activos
                    $stmtCap = $db->prepare("SELECT capacidad_maxima, nombre FROM recursos WHERE id = ?");
                    $stmtCap->execute([$reserva['recurso_id']]);
                    $recursoData = $stmtCap->fetch();
                    $capacidad = (int)($recursoData['capacidad_maxima'] ?? 1);
                    $nombreRecurso = $recursoData['nombre'] ?? 'Recurso';

                    $stmtCheckOcupado = $db->prepare("
                        SELECT COUNT(*) FROM servicios_activos
                        WHERE recurso_id = ? AND estado != 'FINALIZADO'
                    ");
                    $stmtCheckOcupado->execute([$reserva['recurso_id']]);
                    $ocupado = (int)$stmtCheckOcupado->fetchColumn();

                    if ($ocupado >= $capacidad) {
                        throw new \Exception("El servicio '$nombreRecurso' ya alcanzó su CAPACIDAD MÁXIMA ($capacidad). No puede iniciar otra estadía hasta que se libere un espacio.");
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
                        INSERT INTO consumos (ingreso_id, producto_id, tipo, cantidad, precio_unitario)
                        VALUES (?, ?, 'SERVICIO', 1, ?)
                    ");
                    $stmtConsumo->execute([$ingresoId, $productoId, $reserva['precio_total']]);
                    $consumoId = $db->lastInsertId();

                    // Iniciar Timer en servicios_activos como PENDIENTE
                    $stmtTimer = $db->prepare("
                        INSERT INTO servicios_activos (consumo_id, recurso_id, ingreso_id, hora_inicio, hora_fin_estimada, duracion_original, estado)
                        VALUES (?, ?, ?, NULL, NULL, ?, 'PENDIENTE')
                    ");
                    $stmtTimer->execute([
                        $consumoId,
                        $reserva['recurso_id'],
                        $ingresoId,
                        $reserva['duracion_minutos']
                    ]);
                    
                    $subtotalServicios = (float)$reserva['precio_total'];
                    $stmtUpdIngreso = $db->prepare("UPDATE ingresos SET subtotal_servicios = ? WHERE id = ?");
                    $stmtUpdIngreso->execute([$subtotalServicios, $ingresoId]);

                    // NUEVO: Vincular consumos previos de la reserva a este ingreso
                    $stmtLinkConsumos = $db->prepare("UPDATE consumos SET ingreso_id = ? WHERE reserva_id = ?");
                    $stmtLinkConsumos->execute([$ingresoId, $input['reserva_id']]);

                    // Vincular también en servicios_activos si hay servicios extras en la reserva
                    $stmtLinkServAct = $db->prepare("UPDATE servicios_activos SET ingreso_id = ? WHERE consumo_id IN (SELECT id FROM consumos WHERE ingreso_id = ?)");
                    $stmtLinkServAct->execute([$ingresoId, $ingresoId]);

                    // Recalcular todos los totales del ingreso (acceso + consumos de reserva + servicios)
                    $consumosCtrl = new \App\Controllers\ConsumosController();
                    $consumosCtrl->updateIngresoTotals((int)$ingresoId);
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
                if ($clienteId) {
                    $stmtC = $db->prepare("SELECT * FROM clientes WHERE id = ?");
                    $stmtC->execute([$clienteId]);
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
                        sesion_caja_id, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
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

    private function syncIngresosColumns(): void
    {
        $db = Database::getInstance();
        $stmt = $db->query("SELECT categoria FROM tarifas");
        $categorias = $stmt->fetchAll(\PDO::FETCH_COLUMN);

        $expectedColumns = [
            'cantidad_ninos', 
            'cantidad_adolescentes', 
            'cantidad_adultos', 
            'cantidad_adultos_mayores', 
            'cantidad_academia', 
            'cantidad_senores'
        ];

        foreach ($categorias as $cat) {
            $cat = strtoupper(trim($cat));
            if (strpos($cat, 'ADULTO') !== false && strpos($cat, 'MAYOR') === false) $colName = 'cantidad_adultos';
            elseif (strpos($cat, 'NI') !== false && strpos($cat, 'NIVEL') === false) $colName = 'cantidad_ninos';
            elseif (strpos($cat, 'ADOLESC') !== false) $colName = 'cantidad_adolescentes';
            elseif (strpos($cat, 'MAYOR') !== false) $colName = 'cantidad_adultos_mayores';
            elseif (strpos($cat, 'ACADEMIA') !== false) $colName = 'cantidad_academia';
            else {
                $safeName = strtolower(trim($cat));
                $safeName = preg_replace('/[^a-z0-9_]+/', '_', $safeName);
                $colName = 'cantidad_' . $safeName;
            }
            if (!in_array($colName, $expectedColumns)) {
                $expectedColumns[] = $colName;
            }
        }

        $stmtCols = $db->query("SHOW COLUMNS FROM ingresos");
        $existingCols = [];
        foreach ($stmtCols->fetchAll() as $row) {
            $existingCols[] = strtolower($row['Field']);
        }

        $colsAdded = false;
        foreach ($expectedColumns as $col) {
            if (!in_array($col, $existingCols)) {
                $db->exec("ALTER TABLE ingresos ADD COLUMN `$col` INT DEFAULT 0");
                $existingCols[] = $col;
                $colsAdded = true;
            }
        }

        if ($colsAdded) {
            $sumExpr = [];
            foreach ($existingCols as $col) {
                if (strpos($col, 'cantidad_') === 0) {
                    $sumExpr[] = "`$col`";
                }
            }
            if (count($sumExpr) > 0) {
                $exprStr = implode(" + ", $sumExpr);
                $db->exec("ALTER TABLE ingresos MODIFY COLUMN total_personas INT GENERATED ALWAYS AS ($exprStr) STORED");
            }
        }
    }

    public function deleteTarifa(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        if (empty($input['id'])) {
            Response::error('ID es obligatorio', 422);
        }

        $db = Database::getInstance();
        try {
            $stmt = $db->prepare("DELETE FROM tarifas WHERE id = ?");
            $stmt->execute([(int)$input['id']]);

            $this->syncIngresosColumns();

            Response::success(['message' => 'Tarifa eliminada correctamente']);
        } catch (\Exception $e) {
            Response::error('Error al eliminar tarifa: ' . $e->getMessage(), 500);
        }
    }

    public function storeTarifa(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        if (empty($input['categoria']) || !isset($input['precio'])) {
            Response::error('Categoría y precio son obligatorios', 422);
        }

        $db = Database::getInstance();
        try {
            $stmt = $db->prepare("
                INSERT INTO tarifas (categoria, descripcion, precio, edad_minima, edad_maxima, activo) 
                VALUES (?, ?, ?, ?, ?, 1)
            ");
            $stmt->execute([
                trim($input['categoria']),
                $input['descripcion'] ?? null,
                (float)$input['precio'],
                isset($input['edad_minima']) && $input['edad_minima'] !== '' ? (int)$input['edad_minima'] : null,
                isset($input['edad_maxima']) && $input['edad_maxima'] !== '' ? (int)$input['edad_maxima'] : null
            ]);
            
            $this->syncIngresosColumns();

            Response::success(['message' => 'Tarifa creada correctamente', 'id' => $db->lastInsertId()]);
        } catch (\Exception $e) {
            if ($e->getCode() == 23000 || strpos($e->getMessage(), 'Duplicate entry') !== false) {
                 Response::error('Ya existe una tarifa con esa categoría', 400);
            }
            Response::error('Error al crear tarifa: ' . $e->getMessage(), 500);
        }
    }

    public function updateTarifa(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        if (empty($input['id']) || empty($input['categoria']) || !isset($input['precio'])) {
            Response::error('ID, categoría y precio son obligatorios', 422);
        }

        $db = Database::getInstance();
        try {
            $stmt = $db->prepare("
                UPDATE tarifas 
                SET categoria = ?, descripcion = ?, precio = ?, edad_minima = ?, edad_maxima = ?, activo = ?
                WHERE id = ?
            ");
            $stmt->execute([
                trim($input['categoria']),
                $input['descripcion'] ?? null,
                (float)$input['precio'],
                isset($input['edad_minima']) && $input['edad_minima'] !== '' ? (int)$input['edad_minima'] : null,
                isset($input['edad_maxima']) && $input['edad_maxima'] !== '' ? (int)$input['edad_maxima'] : null,
                isset($input['activo']) ? (int)$input['activo'] : 1,
                (int)$input['id']
            ]);
            
            $this->syncIngresosColumns();

            Response::success(['message' => 'Tarifa actualizada correctamente']);
        } catch (\Exception $e) {
            if ($e->getCode() == 23000 || strpos($e->getMessage(), 'Duplicate entry') !== false) {
                 Response::error('Ya existe una tarifa con esa categoría', 400);

            }
            Response::error('Error al actualizar tarifa: ' . $e->getMessage(), 500);
        }
    }

    private function tarifaToKey(string $categoria): string
    {
        $cat = strtoupper(trim($categoria));
        if (strpos($cat, 'ADULTO') !== false && strpos($cat, 'MAYOR') === false) return 'cantidad_adultos';
        elseif (strpos($cat, 'NI') !== false && strpos($cat, 'NIVEL') === false) return 'cantidad_ninos';
        elseif (strpos($cat, 'ADOLESC') !== false) return 'cantidad_adolescentes';
        elseif (strpos($cat, 'MAYOR') !== false) return 'cantidad_adultos_mayores';
        elseif (strpos($cat, 'ACADEMIA') !== false) return 'cantidad_academia';
        else {
            $safeName = strtolower(trim($cat));
            $safeName = preg_replace('/[^a-z0-9_]+/', '_', $safeName);
            return 'cantidad_' . $safeName;
        }
    }

    public function addPersonas(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $ingresoId = $input['ingreso_id'] ?? null;

        if (!$ingresoId) Response::error('ID de ingreso requerido', 422);

        $db = Database::getInstance();
        $db->beginTransaction();

        try {
            // 1. Obtener ingreso actual
            $stmt = $db->prepare("SELECT * FROM ingresos WHERE id = ? FOR UPDATE");
            $stmt->execute([$ingresoId]);
            $ingreso = $stmt->fetch();

            if (!$ingreso) Response::error('Ingreso no encontrado', 404);

            // 2. Obtener Tarifas
            $stmtTarifas = $db->query("SELECT categoria, precio FROM tarifas WHERE activo = 1");
            $tarifasList = $stmtTarifas->fetchAll();
            
            $tarifaColMap = [];
            foreach ($tarifasList as $t) {
                $col = $this->tarifaToKey($t['categoria']);
                $tarifaColMap[$col] = (float)$t['precio'];
            }

            // 3. Calcular costo adicional y construir SQL de actualización
            $costoAdicional = 0;
            $updateParts = [];
            $updateValues = [];

            foreach ($tarifaColMap as $col => $precio) {
                $cantAdd = (int)($input[$col] ?? 0);
                if ($cantAdd !== 0) {
                    $newVal = max(0, ($ingreso[$col] ?? 0) + $cantAdd);
                    $updateParts[] = "`$col` = ?";
                    $updateValues[] = $newVal;
                    $costoAdicional += $cantAdd * $precio;
                }
            }

            // Candados/Llaves (Esto se mantiene como campo fijo por ahora ya que no es una tarifa de persona)
            $addCandados = (int)($input['cantidad_candados'] ?? 0);
            if ($addCandados !== 0) {
                $newLlaves = max(0, $ingreso['llaves_entregadas'] + $addCandados);
                $updateParts[] = "llaves_entregadas = ?";
                $updateValues[] = $newLlaves;
            }

            if (empty($updateParts)) {
                Response::success(['message' => 'No hay cambios']);
                $db->rollBack();
                return;
            }

            // Subtotal Acceso
            $newSubtotalAcceso = max(0, $ingreso['subtotal_acceso'] + $costoAdicional);
            $updateParts[] = "subtotal_acceso = ?";
            $updateValues[] = $newSubtotalAcceso;

            $sql = "UPDATE ingresos SET " . implode(', ', $updateParts) . " WHERE id = ?";
            $updateValues[] = $ingresoId;

            $db->prepare($sql)->execute($updateValues);

            // 4. Actualizar el TOTAL general llamando a updateIngresoTotals para asegurar sincronía
            $consumosCtrl = new \App\Controllers\ConsumosController();
            $consumosCtrl->updateIngresoTotals((int)$ingresoId);

            $db->commit();
            
            Response::success([
                'id' => $ingresoId,
                'costo_adicional' => $costoAdicional
            ]);

        } catch (\Exception $e) {
            $db->rollBack();
            Response::error('Error al actualizar ingreso: ' . $e->getMessage(), 500);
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
                COALESCE(i.monto_pagado_inicio, 0) as total_pagado_calculado,
                CASE 
                    WHEN (COALESCE(i.subtotal_acceso,0) + COALESCE(i.subtotal_consumos,0) + COALESCE(i.subtotal_servicios,0)) <= (COALESCE(i.monto_pagado_inicio,0) + 1.0)
                    THEN 'PAGADO' 
                    ELSE 'PENDIENTE' 
                END as estado_pago_label
            FROM ingresos i
            LEFT JOIN clientes c ON i.cliente_id = c.id
            LEFT JOIN reservas r ON i.reserva_id = r.id
            WHERE i.fecha_ingreso >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
            AND i.estado IN ('ACTIVO', 'PENDIENTE_PAGO', 'PENDIENTE_DEVOLUCION')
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

    public function anular(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $id = $input['id'] ?? null;
        $logMsg = date('Y-m-d H:i:s') . " - ANULAR INGRESO INICIO - ID RECIBIDO: " . ($id ?? 'NULL') . "\n";
        file_put_contents(__DIR__ . '/../../anular_errors.log', $logMsg, FILE_APPEND);
        
        if (!$id) Response::error('ID de ingreso requerido', 422);

        $db = Database::getInstance();
        try {
            $db->beginTransaction();

            // 1. Verificar si el ingreso existe
            $stmtIngreso = $db->prepare("SELECT * FROM ingresos WHERE id = ?");
            $stmtIngreso->execute([$id]);
            $ingreso = $stmtIngreso->fetch();
            if (!$ingreso) throw new \Exception("Ingreso no encontrado");
            if ($ingreso['estado'] === 'ANULADO') throw new \Exception("El ingreso ya está anulado");

            // 2. Anular Boletas asociadas
            $db->prepare("UPDATE boletas SET anulada = 1, motivo_anulacion = 'Anulación de ingreso', anulada_at = NOW() WHERE ingreso_id = ?")
               ->execute([$id]);

            // 3. Restaurar Stock de consumos (solo tipo VENTA y ALQUILER que no sean ilimitados)
            $stmtConsumos = $db->prepare("SELECT producto_id, cantidad, tipo FROM consumos WHERE ingreso_id = ?");
            $stmtConsumos->execute([$id]);
            foreach ($stmtConsumos->fetchAll() as $con) {
                // Obtener datos del producto para ver si requiere control de stock
                $stmtProd = $db->prepare("SELECT tipo, categoria_id FROM productos WHERE id = ?");
                $stmtProd->execute([$con['producto_id']]);
                $prod = $stmtProd->fetch();

                if ($prod && $prod['tipo'] !== 'SERVICIO' && !in_array($prod['categoria_id'], [3, 13, 4])) {
                    $db->prepare("UPDATE productos SET stock = stock + ? WHERE id = ?")
                       ->execute([(int)$con['cantidad'], $con['producto_id']]);
                }
            }

            // 4. Cancelar Timers / Servicios Activos
            $db->prepare("UPDATE servicios_activos SET estado = 'FINALIZADO' WHERE ingreso_id = ?")
               ->execute([$id]);

            // 5. Liberar Reserva si existe
            if ($ingreso['reserva_id']) {
                $db->prepare("UPDATE reservas SET estado = 'CANCELADA' WHERE id = ?")
                   ->execute([$ingreso['reserva_id']]);
            }

            // 6. Marcar ingreso como ANULADO
            $stmt = $db->prepare("UPDATE ingresos SET estado = 'ANULADO', fecha_salida = NOW() WHERE id = ?");
            $stmt->execute([$id]);

            $db->commit();
            Response::success(['message' => 'Ingreso anulado correctamente. Stock restaurado y caja sincronizada.']);
        } catch (\Exception $e) {
            $db->rollBack();
            $errorMsg = date('Y-m-d H:i:s') . " - ANULAR INGRESO ERROR - ID: $id - ERROR: " . $e->getMessage() . "\n";
            file_put_contents(__DIR__ . '/../../anular_errors.log', $errorMsg, FILE_APPEND);
            Response::error('Error al anular: ' . $e->getMessage(), 500);
        }
    }

    public function checkStatus(): void
    {
        $clienteId = $_GET['cliente_id'] ?? null;
        if (!$clienteId) Response::error('ID de cliente requerido', 422);

        $db = Database::getInstance();
        $stmt = $db->prepare("SELECT id, codigo, fecha_ingreso FROM ingresos WHERE cliente_id = ? AND estado = 'ACTIVO' LIMIT 1");
        $stmt->execute([$clienteId]);
        $ingreso = $stmt->fetch(\PDO::FETCH_ASSOC);

        Response::success([
            'has_active' => !!$ingreso,
            'ingreso' => $ingreso
        ]);
    }

    /**
     * Siguiente código correlativo de ingreso (ING-AAAA-NNNNN).
     *
     * [D-0] Sustituye a `COUNT(*)+1`, que era una bomba de relojería: la columna
     * `codigo` es UNIQUE, así que en cuanto se borraba un ingreso que no fuera el
     * último, el siguiente COUNT+1 apuntaba a un código ya existente y TODA
     * apertura de cuenta fallaba con «1062 Duplicate entry». Recepción quedaba
     * bloqueada sin poder registrar a nadie.
     *
     * Se deriva de MAX en lugar de COUNT, que es inmune a los huecos.
     *
     * SOBRE EL AÑO: el MAX se toma sobre TODOS los ingresos, no por año, para
     * conservar exactamente la semántica actual. El código original contaba
     * globalmente y solo estampaba `date('Y')` como prefijo, de modo que el 1 de
     * enero la numeración continúa (…-01710 pasa a ING-2027-01711) en vez de
     * reiniciarse. Filtrar por año cambiaría ese comportamiento sin que nadie lo
     * haya pedido; si algún día se quiere reiniciar por año, es una decisión
     * aparte y visible en los comprobantes.
     *
     * El REGEXP descarta códigos con formato inesperado: uno solo malformado
     * podría disparar el MAX y saltarse miles de números.
     */
    private function siguienteCodigoIngreso(\PDO $db): string
    {
        $siguiente = (int) $db->query(
            "SELECT COALESCE(MAX(CAST(SUBSTRING_INDEX(codigo, '-', -1) AS UNSIGNED)), 0) + 1
             FROM ingresos
             WHERE codigo REGEXP '^ING-[0-9]{4}-[0-9]+$'"
        )->fetchColumn();

        return 'ING-' . date('Y') . '-' . str_pad((string) $siguiente, 5, '0', STR_PAD_LEFT);
    }
}
