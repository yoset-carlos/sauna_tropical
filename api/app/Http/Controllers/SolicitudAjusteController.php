<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Support\Db;
use App\Support\Legacy;
use App\Utils\JWT as LegacyJwt;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;
use Throwable;

/**
 * Solicitudes de ajuste: el flujo de «cajero pide permiso, admin aprueba».
 *
 * Port 1:1 de `App\Controllers\SolicitudAjusteController`, que atiende DOS
 * familias de rutas —`/solicitudes/*` y `/solicitudes-ajuste*`— apuntando a los
 * mismos métodos. No son dos sistemas: son alias del mismo.
 *
 * **[D-14] El cierre automático de solicitudes apunta a la tabla equivocada.**
 * Hay dos tablas parecidas en la base:
 *
 *   - `solicitudes_ajustes` (plural) — la real. Aquí se crea, se lista, se
 *     aprueba y se rechaza. También la lee el dashboard.
 *   - `solicitudes_ajuste`  (singular) — vestigial, esquema distinto y SIEMPRE
 *     vacía. Nadie inserta jamás en ella.
 *
 * `BoletasController::markSolicitudAsCompleted()` hace UPDATE sobre la
 * **singular**. Es la única línea del sistema que la menciona. Como está vacía,
 * el UPDATE no toca nunca ninguna fila: es un no-op garantizado.
 *
 * Consecuencia: editar la boleta NO cierra la solicitud. El cajero pide el
 * ajuste, el admin lo aprueba, el cajero corrige la boleta… y la solicitud sigue
 * PENDIENTE para siempre, acumulándose en la bandeja del admin y en el contador
 * del dashboard. Se conserva; el arreglo es un cambio de una letra, pero
 * empezaría a cerrar solicitudes que llevan meses abiertas y eso hay que decidirlo.
 *
 * **Los códigos de estado no son coherentes**: fallar la autenticación devuelve
 * 401 al crear y 400 al aprobar o rechazar. Y una solicitud inexistente da 500,
 * no 404, porque el «no encontrada» viaja como excepción hasta el catch genérico.
 */
final class SolicitudAjusteController extends Controller
{
    /**
     * Réplica exacta de `getUserIdFromToken()` del legacy.
     *
     * NO se usa `Auth::id()` a propósito. El guard de la fase A2 resuelve el
     * usuario contra la tabla `usuarios` y devuelve null si no existe; el legacy
     * se queda con el `sub` del token sin comprobar nada. Con un token de un
     * usuario borrado el legacy sigue adelante y el guard no, así que usar el
     * guard aquí cambiaría el comportamiento.
     */
    private function idDeUsuarioDesdeToken(Request $request, ?array $input = null): ?int
    {
        $auth = $request->header('Authorization')
            ?? $_SERVER['HTTP_AUTHORIZATION']
            ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
            ?? '';

        $token = null;
        if (preg_match('/Bearer\s+(.*)$/i', (string) $auth, $m)) {
            $token = $m[1];
        } elseif (!empty($auth)) {
            $token = (string) $auth;
        }

        if (!$token) {
            $token = $request->header('X-Auth-Token');
        }
        if (!$token && $input && isset($input['token'])) {
            $token = $input['token'];
        }
        if (!$token && $request->query('token')) {
            $token = $request->query('token');
        }

        if (!$token) {
            // DESVIACIÓN DELIBERADA: el legacy vuelca aquí `$_SERVER` entero al
            // log de errores, cabeceras y cookies incluidas. No se porta.
            return null;
        }

        try {
            $claims = LegacyJwt::decode((string) $token);
        } catch (Throwable) {
            return null;
        }

        return $claims['sub'] ?? null;
    }

    /** POST /solicitudes/crear · POST /solicitudes-ajuste */
    public function store(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);

        if (empty($input['motivo'])) {
            throw ApiException::make('El motivo es obligatorio', 422);
        }

        $userId = $this->idDeUsuarioDesdeToken($request, $input);

        if (!$userId) {
            // 401 aquí, pero 400 en approve/reject. Incoherencia conservada.
            throw ApiException::make('No autenticado', 401);
        }

        $ingresoId = !empty($input['ingreso_id']) ? (int) $input['ingreso_id'] : null;
        $monto = !empty($input['monto']) ? (float) $input['monto'] : 0;
        $tipo = !empty($input['tipo']) ? $input['tipo'] : 'salida';

        // Solo se comprueba el duplicado si la solicitud va atada a un ingreso.
        // Las solicitudes sueltas («Ajuste de Caja») se pueden repetir sin límite.
        if ($ingresoId) {
            $existe = Db::one("SELECT id FROM solicitudes_ajustes WHERE ingreso_id = ? AND estado = 'PENDIENTE'",
                [$ingresoId]);

            if ($existe) {
                throw ApiException::make('Ya existe una solicitud pendiente para este ingreso', 400);
            }
        }

        try {
            Db::run('
                INSERT INTO solicitudes_ajustes (ingreso_id, motivo, solicitante_id, monto, tipo)
                VALUES (?, ?, ?, ?, ?)
            ', [$ingresoId, $input['motivo'], $userId, $monto, $tipo]);

            // 200 con mensaje, no 201, y sin devolver el id creado.
            return Legacy::success(['message' => 'Solicitud enviada al administrador']);
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al crear solicitud', 500, Db::mensajeDriver($e));
        }
    }

    /** GET /solicitudes · GET /solicitudes-ajuste */
    public function index(): JsonResponse
    {
        // Sin LIMIT: devuelve todas las pendientes que haya.
        return Legacy::success(Db::all("
            SELECT
                sa.*,
                COALESCE(c.nombre_completo, 'Ajuste de Caja') as cliente_nombre,
                COALESCE(c.dni, '-') as cliente_dni,
                COALESCE(i.total, sa.monto) as monto_display,
                COALESCE(i.estado, 'GENERAL') as ingreso_estado,
                u.nombre_completo as solicitante_nombre
            FROM solicitudes_ajustes sa
            LEFT JOIN ingresos i ON sa.ingreso_id = i.id
            LEFT JOIN clientes c ON i.cliente_id = c.id
            LEFT JOIN usuarios u ON sa.solicitante_id = u.id
            WHERE sa.estado = 'PENDIENTE'
            ORDER BY sa.created_at DESC
        "));
    }

    /**
     * POST /solicitudes/aprobar · POST /solicitudes-ajuste/{id}/aprobar
     *
     * El id del cuerpo tiene prioridad sobre el de la ruta, igual que en el
     * legacy: allí el router mete el id de la URL en `$_POST` y `approve()` lo
     * lee como `$input['id'] ?? $_POST['id']`. (El router intenta además escribir
     * en `php://input`, que es de solo lectura; un comentario del propio autor
     * admite que no funciona. El que salva la ruta es el `$_POST`.)
     */
    public function approve(Request $request, ?string $idRuta = null): JsonResponse
    {
        $input = json_decode($request->getContent(), true);
        $id = $input['id'] ?? $idRuta ?? null;

        if (empty($id)) {
            throw ApiException::make('ID de solicitud requerido', 422);
        }

        $userId = $this->idDeUsuarioDesdeToken($request, $input);
        if (!$userId) {
            throw ApiException::make('No autenticado', 400);
        }

        try {
            \Illuminate\Support\Facades\DB::transaction(function () use ($userId, $id): void {
                $filas = Db::run("
                    UPDATE solicitudes_ajustes
                    SET estado = 'APROBADA',
                        resuelto_por = ?,
                        resuelto_at = NOW(),
                        vista_por_solicitante = 0
                    WHERE id = ? AND estado = 'PENDIENTE'
                ", [$userId, $id]);

                if ($filas === 0) {
                    throw new RuntimeException('Solicitud no encontrada o ya procesada');
                }
            });

            return Legacy::success(['message' => 'Solicitud aprobada. El usuario puede proceder con el ajuste.']);
        } catch (Throwable $e) {
            // «No encontrada» sale como 500, no 404: el legacy lo lanza como
            // excepción y lo recoge el catch genérico.
            throw ApiException::make('Error al aprobar solicitud', 500, $e->getMessage());
        }
    }

    /** POST /solicitudes/rechazar · POST /solicitudes-ajuste/{id}/rechazar */
    public function reject(Request $request, ?string $idRuta = null): JsonResponse
    {
        $input = json_decode($request->getContent(), true);
        $id = $input['id'] ?? $idRuta ?? null;

        if (empty($id)) {
            throw ApiException::make('ID de solicitud requerido', 422);
        }

        $userId = $this->idDeUsuarioDesdeToken($request, $input);
        if (!$userId) {
            throw ApiException::make('No autenticado', 400);
        }

        try {
            \Illuminate\Support\Facades\DB::transaction(function () use ($userId, $input, $id): void {
                $filas = Db::run("
                    UPDATE solicitudes_ajustes
                    SET estado = 'RECHAZADA',
                        resuelto_por = ?,
                        resuelto_at = NOW(),
                        motivo_rechazo = ?,
                        vista_por_solicitante = 0
                    WHERE id = ? AND estado = 'PENDIENTE'
                ", [$userId, $input['motivo_rechazo'] ?? 'Sin motivo especificado', $id]);

                if ($filas === 0) {
                    throw new RuntimeException('Solicitud no encontrada o ya procesada');
                }
            });

            return Legacy::success(['message' => 'Solicitud rechazada']);
        } catch (Throwable $e) {
            throw ApiException::make('Error al rechazar solicitud', 500, $e->getMessage());
        }
    }

    /**
     * GET /solicitudes/mis-resueltas · GET /solicitudes-ajuste/mis-resueltas
     *
     * `usuario_id` viene de la query y solo se cae al token si no lo mandan. Es
     * decir: cualquiera puede leer las solicitudes resueltas de otro pasando
     * `?usuario_id=N`. Se conserva.
     */
    public function getMisResueltas(Request $request): JsonResponse
    {
        $usuarioId = $request->query('usuario_id');

        if (!$usuarioId) {
            $usuarioId = $this->idDeUsuarioDesdeToken($request);
        }

        if (!$usuarioId) {
            throw ApiException::make('ID de usuario requerido', 400);
        }

        $solicitudes = Db::all("
            SELECT
                sa.id,
                sa.ingreso_id,
                sa.motivo,
                sa.estado,
                sa.resuelto_at,
                sa.vista_por_solicitante,
                sa.tipo,
                COALESCE(sa.monto, i.total) as total,
                COALESCE(c.nombre_completo, 'Ajuste de Caja') as cliente_nombre
            FROM solicitudes_ajustes sa
            LEFT JOIN ingresos i ON sa.ingreso_id = i.id
            LEFT JOIN clientes c ON i.cliente_id = c.id
            WHERE sa.solicitante_id = ?
            AND (sa.vista_por_solicitante IS NULL OR sa.vista_por_solicitante = 0)
            AND (sa.estado = 'APROBADA' OR sa.estado = 'RECHAZADA')
            ORDER BY sa.resuelto_at DESC
            LIMIT 20
        ", [$usuarioId]);

        // Una consulta por solicitud (N+1), como el original. Con el LIMIT 20 de
        // arriba son 20 consultas como mucho.
        foreach ($solicitudes as &$solicitud) {
            $solicitud['boleta_id'] = null;
            $solicitud['comprobante'] = null;

            if ($solicitud['ingreso_id']) {
                // `LIMIT 1` sin ORDER BY: con varias boletas en el mismo ingreso,
                // cuál sale queda a criterio del motor.
                $boleta = Db::one('SELECT id, serie, numero FROM boletas WHERE ingreso_id = ? LIMIT 1',
                    [$solicitud['ingreso_id']]);

                if ($boleta) {
                    $solicitud['boleta_id'] = $boleta['id'];
                    // Sin LPAD, al contrario que en el resto del sistema:
                    // aquí sale «B001-1656», no «B001-00001656».
                    $solicitud['comprobante'] = $boleta['serie'] . '-' . $boleta['numero'];
                }
            }
        }
        unset($solicitud);

        return Legacy::success($solicitudes);
    }

    /**
     * POST /solicitudes/marcar-vista · POST /solicitudes-ajuste/marcar-vista
     *
     * Sin autenticación y sin comprobar a quién pertenece la solicitud:
     * cualquiera puede marcar como vista la de cualquier otro. Tampoco mira
     * cuántas filas cambió, así que un id inexistente responde 200.
     */
    public function marcarVista(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);

        if (empty($input['id'])) {
            throw ApiException::make('ID de solicitud requerido', 422);
        }

        try {
            Db::run('UPDATE solicitudes_ajustes SET vista_por_solicitante = 1 WHERE id = ?', [$input['id']]);

            return Legacy::success(['message' => 'Marcada como vista']);
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al marcar como vista', 500, Db::mensajeDriver($e));
        }
    }
}
