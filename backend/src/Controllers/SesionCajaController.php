<?php
// backend/src/Controllers/SesionCajaController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;

class SesionCajaController
{
    public function abrir(): void
    {
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['monto_inicial']) || $data['monto_inicial'] < 0) {
            Response::error('Monto inicial inválido', 400);
            return;
        }

        // Mock del usuario ID (En una implementación real vendría del JWT)
        $usuario_id = 1; 

        $db = Database::getInstance();

        // Verificar si ya hay una sesión abierta para este usuario
        $stmt = $db->prepare("SELECT id FROM sesiones_caja WHERE usuario_id = ? AND estado = 'ABIERTA'");
        $stmt->execute([$usuario_id]);
        if ($stmt->fetch()) {
            Response::error('Ya tienes una sesión de caja abierta', 400);
            return;
        }

        try {
            $stmt = $db->prepare("
                INSERT INTO sesiones_caja (usuario_id, monto_inicial, notas_apertura, estado, fecha_apertura) 
                VALUES (?, ?, ?, 'ABIERTA', NOW())
            ");
            $stmt->execute([
                $usuario_id, 
                $data['monto_inicial'], 
                $data['notas_apertura'] ?? null
            ]);

            Response::success(['id' => $db->lastInsertId()], 'Caja abierta correctamente');
        } catch (\Exception $e) {
            error_log("Error opening caja: " . $e->getMessage());
            Response::error('Error al abrir caja: ' . $e->getMessage());
        }
    }

    public function cerrar(): void
    {
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['monto_final']) || $data['monto_final'] < 0) {
            Response::error('Monto final inválido', 400);
            return;
        }

        $usuario_id = 1; 

        $db = Database::getInstance();

        // Obtener la sesión abierta
        $stmt = $db->prepare("SELECT * FROM sesiones_caja WHERE usuario_id = ? AND estado = 'ABIERTA'");
        $stmt->execute([$usuario_id]);
        $sesion = $stmt->fetch();

        if (!$sesion) {
            Response::error('No tienes una sesión de caja abierta', 400);
            return;
        }

        // 1. Ventas (Solo Efectivo y Yape)
        $stmt = $db->prepare("
            SELECT 
                COALESCE(SUM(monto_efectivo), 0) + COALESCE(SUM(monto_yape), 0) as total_ingresos
            FROM boletas 
            WHERE sesion_caja_id = ? AND (anulada = 0 OR anulada IS NULL)
        ");
        $stmt->execute([$sesion['id']]);
        $ingresos = $stmt->fetch();

        // 2. Ingresos Manuales (caja_movimientos WHERE tipo='INGRESO')
        $stmtIngManual = $db->prepare("
            SELECT COALESCE(SUM(monto), 0) as total
            FROM caja_movimientos
            WHERE sesion_caja_id = ? AND tipo = 'INGRESO'
        ");
        $stmtIngManual->execute([$sesion['id']]);
        $ingresosManuales = $stmtIngManual->fetch()['total'];

        // Total Ingresos = Ventas + Ingresos Manuales
        $totalIngresos = $ingresos['total_ingresos'] + $ingresosManuales;

        // 3. Egresos Manuales (caja_movimientos WHERE tipo='EGRESO')
        // (Nota: ya no usamos `egresos_caja` porque migramos a `caja_movimientos`)
        $stmtEgManual = $db->prepare("
            SELECT COALESCE(SUM(monto), 0) as total
            FROM caja_movimientos
            WHERE sesion_caja_id = ? AND tipo = 'EGRESO'
        ");
        $stmtEgManual->execute([$sesion['id']]);
        $egresosManuales = $stmtEgManual->fetch()['total'];

        $totalEgresos = $egresosManuales;  // Simplificado, antes tal vez sumaba otras cosas pero ahora solo es esto



        $monto_esperado = $sesion['monto_inicial'] + $totalIngresos - $totalEgresos;
        $diferencia = $data['monto_final'] - $monto_esperado;

        try {
            $stmt = $db->prepare("
                UPDATE sesiones_caja 
                SET monto_final = ?, 
                    diferencia = ?, 
                    estado = 'CERRADA', 
                    fecha_cierre = CURRENT_TIMESTAMP,
                    notas_cierre = ?
                WHERE id = ?
            ");
            $stmt->execute([
                $data['monto_final'],
                $diferencia,
                $data['notas_cierre'] ?? null,
                $sesion['id']
            ]);

            Response::success(null, 'Caja cerrada correctamente');
        } catch (\Exception $e) {
            Response::error('Error al cerrar caja: ' . $e->getMessage());
        }
    }

    public function getSesionActual(): void
    {
        $usuario_id = 1; 
        $db = Database::getInstance();

        $stmt = $db->prepare("SELECT * FROM sesiones_caja WHERE usuario_id = ? AND estado = 'ABIERTA'");
        $stmt->execute([$usuario_id]);
        $sesion = $stmt->fetch();

        if (!$sesion) {
            // Fallback: check ANY open session
            $sesion = $db->query("SELECT * FROM sesiones_caja WHERE estado = 'ABIERTA' ORDER BY id DESC LIMIT 1")->fetch();
        }

        if (!$sesion) {
            Response::success(null);
            return;
        }

        // Obtener resumen acumulado de la sesión
        // Separamos: total (SUM de boleta.total) para la tarjeta INGRESOS
        //            solo efectivo (total - métodos digitales) para NETO ESPERADO
        //
        // NOTA: NO usamos SUM(monto_efectivo) porque ese campo almacena el billete
        // que entregó el cliente (incluye el cambio). La fórmula correcta es:
        //   efectivo_real = SUM(total) - SUM(yape) - SUM(plin) - SUM(transferencia) - SUM(tarjeta)
        $stmtIngresos = $db->prepare("
            SELECT 
                COALESCE(SUM(total), 0) as total,
                COALESCE(SUM(total), 0)
                    - COALESCE(SUM(monto_yape), 0)
                    - COALESCE(SUM(monto_plin), 0)
                    - COALESCE(SUM(monto_transferencia), 0)
                    - COALESCE(SUM(monto_tarjeta), 0)
                as solo_efectivo,
                COALESCE(SUM(monto_yape), 0) as solo_yape
            FROM boletas 
            WHERE sesion_caja_id = ? AND (anulada = 0 OR anulada IS NULL)
        ");
        $stmtIngresos->execute([$sesion['id']]);
        $ingresosData = $stmtIngresos->fetch();
        $ingresosVentasTotal    = (float)$ingresosData['total'];       // total billed (for INGRESOS card)
        $ingresosVentasEfectivo = (float)$ingresosData['solo_efectivo']; // actual physical cash (for NETO ESPERADO)
        $ingresosVentasYape     = (float)$ingresosData['solo_yape'];     // solo yape

        // Movimientos Manuales (se consideran siempre como efectivo físico)
        $stmtMovs = $db->prepare("
            SELECT 
                SUM(CASE WHEN tipo = 'INGRESO' THEN monto ELSE 0 END) as ingresos_manuales,
                SUM(CASE WHEN tipo = 'EGRESO' THEN monto ELSE 0 END) as egresos_manuales
            FROM caja_movimientos
            WHERE sesion_caja_id = ?
        ");
        $stmtMovs->execute([$sesion['id']]);
        $movs = $stmtMovs->fetch();

        // Total Ingresos para la tarjeta INGRESOS (efectivo + yape + manuales)
        $ingresosTotal = $ingresosVentasTotal + (float)$movs['ingresos_manuales'];
        $egresosTotal  = (float)$movs['egresos_manuales'];

        // Neto Efectivo para la tarjeta NETO ESPERADO (solo efectivo físico + manuales - egresos)
        $netoEfectivo = (float)$sesion['monto_inicial']
            + $ingresosVentasEfectivo
            + (float)$movs['ingresos_manuales']
            - $egresosTotal;

        $sesion['resumen'] = [
            'ingresos'      => $ingresosTotal,   // efectivo + yape + manuales (para tarjeta INGRESOS)
            'egresos'       => $egresosTotal,
            'neto_efectivo' => $netoEfectivo,    // solo efectivo físico (para tarjeta NETO ESPERADO)
            'monto_esperado' => (float)($sesion['monto_inicial'] + $ingresosTotal - $egresosTotal),
            'detalle' => [
                'ventas_total'       => $ingresosVentasTotal,
                'ventas_efectivo'    => $ingresosVentasEfectivo,
                'ventas_yape'        => $ingresosVentasYape,
                'ingresos_manuales'  => (float)$movs['ingresos_manuales'],
                'egresos_manuales'   => (float)$movs['egresos_manuales']
            ]
        ];

        Response::success($sesion);
    }

    public function getHistorial(): void
    {
        $db = Database::getInstance();
        $stmt = $db->query("
            SELECT 
                s.id,
                s.usuario_id,
                s.monto_inicial,
                s.monto_final,
                s.diferencia,
                s.estado,
                s.notas_apertura,
                s.notas_cierre,
                u.username as username_apertura,
                u.username as username_cierre,
                (SELECT COUNT(*) FROM boletas b WHERE b.sesion_caja_id = s.id AND (b.anulada = 0 OR b.anulada IS NULL)) as total_ventas_count,
                (SELECT COUNT(*) FROM caja_movimientos m WHERE m.sesion_caja_id = s.id AND m.tipo = 'EGRESO') as total_egresos_count,
                CASE 
                    WHEN s.fecha_apertura IS NULL OR s.fecha_apertura = '0000-00-00 00:00:00' 
                    THEN NULL 
                    ELSE DATE_FORMAT(s.fecha_apertura, '%Y-%m-%d %H:%i:%s') 
                END as fecha_apertura,
                CASE 
                    WHEN s.fecha_cierre IS NULL OR s.fecha_cierre = '0000-00-00 00:00:00' 
                    THEN NULL 
                    ELSE DATE_FORMAT(s.fecha_cierre, '%Y-%m-%d %H:%i:%s') 
                END as fecha_cierre
            FROM sesiones_caja s
            LEFT JOIN usuarios u ON s.usuario_id = u.id
            ORDER BY s.id DESC
            LIMIT 50
        ");
        
        Response::success($stmt->fetchAll());
    }

    public function getDetalleSesion(): void
    {
        $sesionId = $_GET['id'] ?? null;
        if (!$sesionId) {
            Response::error('ID de sesión requerido', 400);
            return;
        }

        try {
            $db = Database::getInstance();

            // 1. Datos de la sesión
            $stmt = $db->prepare("
                SELECT s.*, u.username as username_apertura
                FROM sesiones_caja s
                LEFT JOIN usuarios u ON s.usuario_id = u.id
                WHERE s.id = ?
            ");
            $stmt->execute([$sesionId]);
            $sesion = $stmt->fetch();

            if (!$sesion) {
                Response::error('Sesión no encontrada', 404);
                return;
            }

        // 2. Ventas (boletas) de esta sesión
        $stmtVentas = $db->prepare("
            SELECT 
                COALESCE(SUM(monto_efectivo), 0) as total_efectivo,
                COALESCE(SUM(monto_yape), 0) as total_yape,
                COALESCE(SUM(monto_plin), 0) as total_plin,
                COALESCE(SUM(monto_transferencia), 0) as total_transferencia,
                COALESCE(SUM(monto_tarjeta), 0) as total_tarjeta,
                COALESCE(SUM(total), 0) as total_ventas,
                COUNT(*) as cantidad_ventas
            FROM boletas 
            WHERE sesion_caja_id = ? AND (anulada = 0 OR anulada IS NULL)
        ");
        $stmtVentas->execute([$sesionId]);
        $ventas = $stmtVentas->fetch();

        // 3. Movimientos manuales
        $stmtMovs = $db->prepare("
            SELECT 
                COALESCE(SUM(CASE WHEN tipo = 'INGRESO' THEN monto ELSE 0 END), 0) as ingresos_manuales,
                COALESCE(SUM(CASE WHEN tipo = 'EGRESO' THEN monto ELSE 0 END), 0) as egresos_manuales
            FROM caja_movimientos
            WHERE sesion_caja_id = ?
        ");
        $stmtMovs->execute([$sesionId]);
        $movs = $stmtMovs->fetch();

        // 4. Lista detallada de movimientos (boletas + manuales)
        $stmtDetalle = $db->prepare("
            SELECT 
                b.id,
                'VENTA' as tipo_movimiento,
                CONCAT(b.serie, '-', LPAD(b.numero, 8, '0')) as codigo,
                b.created_at as fecha_hora,
                b.total as monto,
                b.monto_efectivo,
                b.monto_yape,
                COALESCE(b.cliente_nombre, 'Cliente General') as descripcion,
                'INGRESO' as tipo_flujo
            FROM boletas b
            WHERE b.sesion_caja_id = ? AND (b.anulada = 0 OR b.anulada IS NULL)

            UNION ALL

            SELECT 
                cm.id,
                cm.tipo as tipo_movimiento,
                CONCAT('MOV-', LPAD(cm.id, 6, '0')) as codigo,
                cm.created_at as fecha_hora,
                cm.monto,
                CASE WHEN cm.tipo = 'INGRESO' THEN cm.monto ELSE 0 END as monto_efectivo,
                0 as monto_yape,
                cm.concepto as descripcion,
                cm.tipo as tipo_flujo
            FROM caja_movimientos cm
            WHERE cm.sesion_caja_id = ?

            ORDER BY fecha_hora ASC
        ");
        $stmtDetalle->execute([$sesionId, $sesionId]);
        $detalle = $stmtDetalle->fetchAll();

        // 5. Calcular resumen financiero
        $montoInicial = (float)$sesion['monto_inicial'];
        $totalIngresosVentas = (float)$ventas['total_efectivo'] + (float)$ventas['total_yape'];
        $totalIngresosManuales = (float)$movs['ingresos_manuales'];
        $totalEgresos = (float)$movs['egresos_manuales'];
        $totalIngresos = $totalIngresosVentas + $totalIngresosManuales;
        $saldoTeorico = $montoInicial + $totalIngresos - $totalEgresos;

        $fechaApertura = ($sesion['fecha_apertura'] && $sesion['fecha_apertura'] !== '0000-00-00 00:00:00') 
            ? $sesion['fecha_apertura'] : null;
        $fechaCierre = ($sesion['fecha_cierre'] && $sesion['fecha_cierre'] !== '0000-00-00 00:00:00') 
            ? $sesion['fecha_cierre'] : null;

        Response::success([
            'sesion' => [
                'id' => $sesion['id'],
                'estado' => $sesion['estado'],
                'fecha_apertura' => $fechaApertura,
                'fecha_cierre' => $fechaCierre,
                'username_apertura' => $sesion['username_apertura'] ?? 'ADMIN',
                'nombre_apertura' => $sesion['username_apertura'] ?? 'ADMIN',
                'notas_apertura' => $sesion['notas_apertura'] ?? null,
                'notas_cierre' => $sesion['notas_cierre'] ?? null,
            ],
            'resumen' => [
                'monto_inicial' => $montoInicial,
                'ventas_efectivo' => (float)$ventas['total_efectivo'],
                'ventas_yape' => (float)$ventas['total_yape'],
                'ventas_plin' => (float)$ventas['total_plin'],
                'ventas_transferencia' => (float)$ventas['total_transferencia'],
                'ventas_tarjeta' => (float)$ventas['total_tarjeta'],
                'total_ventas_bruto' => (float)$ventas['total_ventas'],
                'cantidad_ventas' => (int)$ventas['cantidad_ventas'],
                'ingresos_manuales' => $totalIngresosManuales,
                'total_ingresos' => $totalIngresos,
                'total_egresos' => $totalEgresos,
                'saldo_teorico' => $saldoTeorico,
                'saldo_fisico' => (float)$sesion['monto_final'],
                'diferencia' => $sesion['estado'] === 'CERRADA' ? ((float)$sesion['monto_final'] - $saldoTeorico) : (float)$sesion['diferencia'],
            ],
            'movimientos' => $detalle
        ]);
        } catch (\Exception $e) {
            error_log('Error en getDetalleSesion: ' . $e->getMessage());
            Response::error('Error al obtener detalle: ' . $e->getMessage(), 500);
        }
    }
}
