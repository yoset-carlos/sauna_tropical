<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Support\Actor;
use App\Support\Db;
use App\Support\Legacy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

/**
 * Movimientos de caja: el libro del día y las entradas/salidas manuales.
 *
 * Port 1:1 de `App\Controllers\CajaController`, del que se portan solo dos de
 * sus cuatro métodos, porque los otros dos no están enrutados:
 *
 *   - `getResumenDia()` no aparece en el router legacy. Código muerto.
 *   - `registrarEgreso()` tampoco [D-1]. Y además está roto: pone
 *     `$data['tipo'] = 'EGRESO'` sobre una copia local y luego llama a
 *     `registrarMovimiento()`, que vuelve a leer `php://input` desde cero — el
 *     tipo asignado se pierde por el camino. Los comentarios del propio autor lo
 *     reconocen. El frontend SÍ llama a `POST /caja/egreso`, que responde 404.
 *
 * Arreglarlo haría que los egresos empezaran a contar en el arqueo, así que es
 * una decisión de negocio, no de migración.
 */
final class CajaController extends Controller
{
    /**
     * GET /caja/movimientos
     *
     * Dos consultas alternativas: si hay sesión, filtra por sesión; si no la
     * hay, cae a filtrar por fecha. Son casi idénticas salvo por el WHERE, y se
     * mantienen separadas igual que en el original.
     */
    public function getMovimientos(Request $request): JsonResponse
    {
        Actor::autenticado();

        $fecha = $request->query('fecha') ?? date('Y-m-d');
        $sesionId = $request->query('sesion_id');

        if (!$sesionId) {
            // LA sesión abierta, sea de quien sea: una caja física y sin turnos.
            // Las dos consultas de antes —la del usuario 1 y el respaldo que
            // cogía cualquiera— daban siempre lo mismo, porque todas las
            // sesiones del histórico son del usuario 1.
            $sesion = Db::one("SELECT id FROM sesiones_caja WHERE estado = 'ABIERTA' ORDER BY id DESC LIMIT 1");
            if ($sesion) {
                $sesionId = $sesion['id'];
            }
        }

        // Las boletas traen `atendido_por` de `boletas.usuario_id`, una columna
        // que el checkout no siempre rellena: el LEFT JOIN la deja en null.
        $columnas = "
                b.id,
                'VENTA' as tipo_movimiento,
                CONCAT(b.serie, '-', LPAD(b.numero, 8, '0')) as codigo,
                b.created_at as fecha_hora,
                b.monto_efectivo,
                b.monto_yape,
                b.monto_plin,
                b.monto_transferencia,
                b.monto_tarjeta,
                b.total as monto,
                COALESCE(b.cliente_nombre, 'Cliente General') as descripcion,
                'INGRESO' as tipo_flujo,
                u.nombre_completo as atendido_por,
                b.ingreso_id";

        $columnasMov = "
                cm.id,
                cm.tipo as tipo_movimiento,
                CONCAT('MOV-', LPAD(cm.id, 6, '0')) as codigo,
                cm.created_at as fecha_hora,
                CASE WHEN cm.tipo = 'INGRESO' THEN cm.monto ELSE 0 END as monto_efectivo,
                0 as monto_yape,
                0 as monto_plin,
                0 as monto_transferencia,
                0 as monto_tarjeta,
                cm.monto,
                cm.concepto as descripcion,
                cm.tipo as tipo_flujo,
                u.nombre_completo as atendido_por,
                NULL as ingreso_id";

        if ($sesionId) {
            $sql = "
                SELECT $columnas
                FROM boletas b
                LEFT JOIN usuarios u ON b.usuario_id = u.id
                WHERE b.sesion_caja_id = ? AND (b.anulada = 0 OR b.anulada IS NULL)

                UNION ALL

                SELECT $columnasMov
                FROM caja_movimientos cm
                LEFT JOIN usuarios u ON cm.usuario_id = u.id
                WHERE cm.sesion_caja_id = ?

                ORDER BY fecha_hora DESC
            ";
            $bindings = [$sesionId, $sesionId];
        } else {
            $sql = "
                SELECT $columnas
                FROM boletas b
                LEFT JOIN usuarios u ON b.usuario_id = u.id
                WHERE DATE(b.created_at) = ? AND (b.anulada = 0 OR b.anulada IS NULL)

                UNION ALL

                SELECT $columnasMov
                FROM caja_movimientos cm
                LEFT JOIN usuarios u ON cm.usuario_id = u.id
                WHERE DATE(cm.created_at) = ?

                ORDER BY fecha_hora DESC
            ";
            $bindings = [$fecha, $fecha];
        }

        return Legacy::success(Db::all($sql, $bindings));
    }

    /**
     * POST /caja/movimiento
     *
     * A diferencia de apertura y cierre, este SÍ acepta `usuario_id` en el
     * cuerpo. Pero si ese usuario no tiene sesión abierta, el movimiento se
     * imputa a la sesión de otro: el fallback busca cualquiera abierta.
     */
    public function registrarMovimiento(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);

        $monto = $data['monto'] ?? null;
        if (!is_numeric($monto) || !is_finite((float) $monto)
            || (float) $monto <= 0 || (float) $monto > 99999999.99
            || round((float) $monto, 2) !== (float) $monto) {
            throw ApiException::make('Ingrese un monto positivo con hasta dos decimales y un máximo de S/ 99 999 999,99.');
        }

        $concepto = $data['concepto'] ?? null;
        if (!is_string($concepto) || trim($concepto) === '' || mb_strlen(trim($concepto)) > 255) {
            throw ApiException::make('Ingrese un concepto de hasta 255 caracteres.');
        }

        $notas = $data['notas'] ?? null;
        if ($notas !== null && (!is_string($notas) || strlen($notas) > 65535)) {
            throw ApiException::make('Las notas del movimiento no son válidas.');
        }

        if (!in_array($data['tipo'] ?? null, ['INGRESO', 'EGRESO'], true)) {
            throw ApiException::make('Tipo de movimiento inválido', 400);
        }

        /*
         * El movimiento se imputa a quien lo registra, no a quien lo diga el
         * cuerpo de la petición.
         *
         * Antes era `$data['usuario_id'] ?? 1`: cualquiera podía apuntar una
         * salida de efectivo a nombre de otro simplemente cambiando un número
         * en el JSON, y sin ese campo iba al usuario 1. En `caja_movimientos`
         * esa columna es lo único que dice quién sacó el dinero del cajón.
         */
        $usuarioId = Actor::autenticado();

        /*
         * La sesión es LA que esté abierta, sea de quien sea: una caja física y
         * sin turnos. El legacy ya acababa aquí por otro camino —buscaba la del
         * usuario y caía en «cualquiera abierta» si no la encontraba—, y el
         * caso `caja.movimiento.usuario_sin_caja_usa_la_ajena` del harness fija
         * justo ese comportamiento.
         */
        $sesion = Db::one("SELECT id FROM sesiones_caja WHERE estado = 'ABIERTA' ORDER BY id DESC LIMIT 1");

        if (!$sesion) {
            throw ApiException::make('No hay una sesión de caja abierta para registrar el movimiento', 400);
        }

        try {
            $id = Db::insert('
                INSERT INTO caja_movimientos (sesion_caja_id, usuario_id, tipo, monto, concepto, notas)
                VALUES (?, ?, ?, ?, ?, ?)
            ', [
                $sesion['id'],
                $usuarioId,
                $data['tipo'],
                $monto,
                trim($concepto),
                $notas,
            ]);

            return Legacy::success(['id' => $id], 'Movimiento registrado correctamente');
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al registrar movimiento: ' . Db::mensajeDriver($e));
        }
    }
}
