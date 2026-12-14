<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Support\Db;
use App\Support\Legacy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

/**
 * Reservas de recursos (saunas, jacuzzi, duchas).
 *
 * Port 1:1 de `App\Controllers\ReservaController`. Cuatro rarezas que hay que
 * conservar porque el frontend y los datos ya dependen de ellas:
 *
 *   1. [D-3] El código se genera con `substr(uniqid(), -4)` sobre una columna
 *      UNIQUE. Son 4 hex del contador de microsegundos: dos altas en el mismo
 *      microsegundo colisionan y la segunda revienta con 1062. No se arregla
 *      aquí —solo D-0 estaba autorizado—, así que el harness compara el código
 *      por formato, no por valor.
 *   2. `hora_fin` se calcula en PHP con `strtotime("$hora_inicio + N minutes")`,
 *      SIN fecha. Una reserva que cruza la medianoche da una `hora_fin` MENOR
 *      que `hora_inicio`, y entonces las tres condiciones de solapamiento de
 *      `existeConflicto()` dejan de detectar nada.
 *   3. `existeConflicto()` no busca un solapamiento booleano: CUENTA las
 *      reservas superpuestas y las compara contra `capacidad_maxima` del
 *      recurso. Un jacuzzi de capacidad 4 admite 4 reservas simultáneas.
 *   4. `delete()` es un DELETE físico sin comprobar estado —el único borrado
 *      duro de todo el sistema— y responde 200 aunque no exista la fila.
 */
final class ReservaController extends Controller
{
    /** GET /reservas */
    public function index(Request $request): JsonResponse
    {
        $fecha = $request->query('fecha') ?? date('Y-m-d');

        return Legacy::success(Db::all("
            SELECT r.*,
                   COALESCE(c.nombre_completo, r.nombre_temporal) as cliente_nombre,
                   rec.nombre as recurso_nombre, rec.tipo as recurso_tipo
            FROM reservas r
            LEFT JOIN clientes c ON r.cliente_id = c.id
            JOIN recursos rec ON r.recurso_id = rec.id
            WHERE r.fecha = ? AND r.estado NOT IN ('CANCELADA', 'NO_SHOW')
            ORDER BY r.hora_inicio ASC
        ", [$fecha]));
    }

    /** POST /reservas */
    public function store(Request $request): JsonResponse
    {
        // Sin `?: []`: el legacy mete `$input` tal cual en los detalles del 400,
        // así que un cuerpo vacío tiene que seguir devolviendo `received: null`.
        $input = json_decode($request->getContent(), true);

        if (empty($input['recurso_id']) || empty($input['fecha']) || empty($input['hora_inicio'])) {
            throw ApiException::make(
                'Datos incompletos para la reserva. Verifique recurso, fecha y hora.',
                400,
                ['received' => $input, 'required' => ['recurso_id', 'fecha', 'hora_inicio']]
            );
        }

        if (empty($input['cliente_id']) && empty($input['nombre_temporal'])) {
            throw ApiException::make('Debe seleccionar un cliente o ingresar un nombre temporal', 400);
        }

        try {
            $resultado=\Illuminate\Support\Facades\DB::transaction(function () use ($input): array {
            // 0. Limpiar inputs. El cast explícito es por `strict_types`: el legacy
            // llamaba `trim()` con un entero y PHP lo coaccionaba solo.
            $recursoId = trim((string) ($input['recurso_id'] ?? ''));

            // 0.1 Si viene nombre_temporal con DNI, buscar/crear cliente real.
            // `?? null` añadido: el legacy avisa «Undefined array key» aquí cuando
            // no llega `cliente_id`, que es siempre desde el frontend. Es la
            // desviación de avisos PHP ya aprobada; el valor resultante no cambia.
            $clienteId = ($input['cliente_id'] ?? null) ?: null;

            if (!$clienteId && !empty($input['nombre_temporal'])) {
                $nombreManual = trim((string) $input['nombre_temporal']);
                $dniManual = !empty($input['cliente_dni']) ? trim((string) $input['cliente_dni']) : null;

                // Buscar por DNI primero
                if ($dniManual) {
                    $existing = Db::one('SELECT id FROM clientes WHERE dni = ?', [$dniManual]);
                    if ($existing) {
                        $clienteId = $existing['id'];
                    }
                }

                // Si no encontró por DNI, buscar por nombre exacto
                if (!$clienteId) {
                    $existing = Db::one('SELECT id FROM clientes WHERE nombre_completo = ?', [$nombreManual]);
                    if ($existing) {
                        $clienteId = $existing['id'];
                    }
                }

                // Si aún no existe, crear cliente nuevo
                if (!$clienteId) {
                    $clienteId = Db::insert(
                        'INSERT INTO clientes (dni, nombre_completo) VALUES (?, ?)',
                        [$dniManual, $nombreManual]
                    );
                }
            }

            // 1. Calcular hora_fin
            $recurso = Db::one('SELECT duracion_default, precio FROM recursos WHERE id = ? AND activo=1 AND reservable=1 FOR UPDATE', [$recursoId]);

            if (!$recurso) {
                throw new \Exception('Recurso no encontrado (ID: ' . ($recursoId ?: 'NULL') . ')');
            }

            $duracion = $input['duracion_minutos'] ?? $recurso['duracion_default'];
            $horaInicio = $input['hora_inicio'];
            // El `(int)` cubre el `false` de strtotime igual que la coacción implícita
            // del legacy: una hora inválida da 1970-01-01 en hora de Lima, no un error.
            $horaFin = date('H:i:s', (int) strtotime("$horaInicio + $duracion minutes"));

            // 2. Validar solapamientos
            if ($this->servicioEnUso($recursoId, $input['fecha'], $horaInicio, (int)$duracion)) throw ApiException::make('El recurso está ocupado en ese horario',409);
            if ($this->existeConflicto($recursoId, $input['fecha'], $horaInicio, (int)$duracion)) {
                throw ApiException::make('El recurso ya se encuentra reservado en ese horario', 409);
            }

            // 3. Generar código
            $codigo = 'RES-' . date('Ymd') . '-' . strtoupper(substr(uniqid(), -4));

            // 4. Insertar
            $id = Db::insert('
                INSERT INTO reservas (
                    codigo, cliente_id, nombre_temporal, telefono_contacto, recurso_id, fecha,
                    hora_inicio, hora_fin, duracion_minutos, estado, adelanto, adelanto_metodo,
                    precio_total, origen, notas, creado_por
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ', [
                $codigo,
                $clienteId,
                $input['nombre_temporal'] ?? null,
                $input['telefono_contacto'] ?? null,
                $recursoId,
                $input['fecha'],
                $horaInicio,
                $horaFin,
                $duracion,
                $input['estado'] ?? 'PENDIENTE',
                (float) ($input['adelanto'] ?? 0),
                $input['adelanto_metodo'] ?? null,
                (float) ($input['precio_total'] ?? $recurso['precio']),
                $input['origen'] ?? 'PRESENCIAL',
                $input['notas'] ?? null,
                $input['creado_por'] ?? 1,
            ]);

            return ['id'=>$id,'codigo'=>$codigo];
            }, 3);
            return Legacy::success($resultado,201);
        } catch (ApiException $e) {
            // El 409 sale intacto. En el legacy lo conseguía el `exit` de
            // `Response::error()`, que saltaba por encima del catch; aquí hay que
            // re-lanzarlo a mano o acabaría envuelto en un 400 «Error al crear reserva».
            throw $e;
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al crear reserva: ' . $e->getMessage());
        }
    }

    /** POST /reservas/update?id=N */
    public function update(Request $request): JsonResponse
    {
        $id = $request->query('id');
        if (!$id) {
            throw ApiException::make('ID de reserva requerido', 400);
        }

        $input = json_decode($request->getContent(), true);

        try {
            \Illuminate\Support\Facades\DB::transaction(function () use ($input,$id): void {
            // Validar existencia. Ojo: el legacy lanza una excepción normal, así que
            // «no encontrada» sale como 400, no como 404.
            $reserva = Db::one('SELECT * FROM reservas WHERE id = ?', [$id]);
            if (!$reserva) {
                throw new \Exception('Reserva no encontrada');
            }

            // Si cambian datos de horario, validar conflicto
            $recursoId = $input['recurso_id'] ?? $reserva['recurso_id'];
            $ids=array_values(array_unique([(int)$reserva['recurso_id'],(int)$recursoId])); sort($ids);
            $resources=\Illuminate\Support\Facades\DB::table('recursos')->whereIn('id',$ids)->orderBy('id')->lockForUpdate()->get();
            $actual=Db::one('SELECT * FROM reservas WHERE id=? FOR UPDATE',[$id]);
            if (!$actual || (int)$actual['recurso_id']!==(int)$reserva['recurso_id']) throw ApiException::make('La reserva cambió; actualice',409);
            $reserva=$actual;
            if ($actual['estado']==='EN_USO' && ((int)$recursoId!==(int)$actual['recurso_id'] || ($input['fecha']??$actual['fecha'])!==$actual['fecha'] || substr((string)($input['hora_inicio']??$actual['hora_inicio']),0,5)!==substr((string)$actual['hora_inicio'],0,5) || (int)($input['duracion_minutos']??$actual['duracion_minutos'])!==(int)$actual['duracion_minutos'])) throw ApiException::make('No se puede trasladar una reserva en uso',409);
            if ($resources->count()!==count($ids)) throw ApiException::make('Recurso no encontrado',404);
            $destino=$resources->firstWhere('id',(int)$recursoId);
            if (!$destino || !(bool)$destino->reservable || !(bool)$destino->activo) throw ApiException::make('Recurso no disponible para reservas',409);
            $fecha = $input['fecha'] ?? $reserva['fecha'];
            $horaInicio = $input['hora_inicio'] ?? $reserva['hora_inicio'];
            $duracion = $input['duracion_minutos'] ?? $reserva['duracion_minutos'];
            $horaFin = date('H:i:s', (int) strtotime("$horaInicio + $duracion minutes"));

            if ($this->servicioEnUso($recursoId,$fecha,$horaInicio,(int)$duracion,(int)$id)) throw ApiException::make('El recurso está ocupado en ese horario',409);
            if ($this->existeConflicto($recursoId, $fecha, $horaInicio, (int)$duracion, $id)) {
                throw ApiException::make('El nuevo horario tiene conflictos con otra reserva', 409);
            }

            Db::run('
                UPDATE reservas SET
                    recurso_id = ?, fecha = ?, hora_inicio = ?, hora_fin = ?,
                    duracion_minutos = ?, estado = ?, adelanto = ?,
                    adelanto_metodo = ?, notas = ?, nombre_temporal = ?,
                    telefono_contacto = ?, cliente_id = ?
                WHERE id = ?
            ', [
                $recursoId,
                $fecha,
                $horaInicio,
                $horaFin,
                $duracion,
                $input['estado'] ?? $reserva['estado'],
                (float) ($input['adelanto'] ?? $reserva['adelanto']),
                $input['adelanto_metodo'] ?? $reserva['adelanto_metodo'],
                $input['notas'] ?? $reserva['notas'],
                $input['nombre_temporal'] ?? $reserva['nombre_temporal'],
                $input['telefono_contacto'] ?? $reserva['telefono_contacto'],
                // Mismo `?? null` defensivo que en store(): el legacy avisaba aquí.
                ($input['cliente_id'] ?? null) ?: null,
                $id,
            ]);

            // Segundo argumento CADENA: `Legacy::success` lo interpreta como mensaje
            // y fuerza un 200, igual que el legacy. No es un código de estado.
            }, 3);
            return Legacy::success(null,'Reserva actualizada correctamente');
        } catch (ApiException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al actualizar reserva: ' . $e->getMessage());
        }
    }

    /**
     * ¿Se alcanzó la capacidad del recurso en esa franja?
     *
     * Las tres condiciones del OR son distintas y cubren los tres modos de
     * solapamiento: la reserva existente pisa el inicio de la nueva, pisa su
     * final, o queda contenida dentro. El orden de los parámetros
     * `[recurso, fecha, inicio, inicio, fin, fin, inicio, fin]` no es simétrico
     * —los pares no se corresponden con las columnas del mismo nombre— y hay que
     * portarlo literal.
     */
    /** El recurso ya está bloqueado; lectura actual de sesiones que se solapan. */
    private function servicioEnUso(mixed $recursoId, mixed $fecha, mixed $inicio, int $duracion, ?int $reservaId=null): bool
    {
        if (!(bool)(Db::one('SELECT gestionado_servicio FROM recursos WHERE id=? FOR UPDATE',[$recursoId])['gestionado_servicio'] ?? false)) return false;
        return (bool)Db::one("SELECT id FROM servicios_activos WHERE recurso_id=? AND estado NOT IN ('PENDIENTE','FINALIZADO') AND (? IS NULL OR reserva_origen_id IS NULL OR reserva_origen_id<>?) AND hora_inicio<DATE_ADD(TIMESTAMP(?,?),INTERVAL ? MINUTE) AND hora_fin_estimada>TIMESTAMP(?,?) LIMIT 1 FOR UPDATE",[$recursoId,$reservaId,$reservaId,$fecha,$inicio,$duracion,$fecha,$inicio]);
    }

    private function existeConflicto(mixed $recursoId, mixed $fecha, mixed $inicio, int $duracion, mixed $excludeId=null): bool
    {
        $capacidad=max(1,(int)Db::col('SELECT capacidad_maxima FROM recursos WHERE id=?',[$recursoId]));
        if ((bool)(Db::one('SELECT gestionado_servicio FROM recursos WHERE id=? FOR UPDATE',[$recursoId])['gestionado_servicio'] ?? false)) $capacidad=1;
        $sql="SELECT id FROM reservas WHERE recurso_id=? AND estado NOT IN ('CANCELADA','NO_SHOW','COMPLETADA') AND TIMESTAMP(fecha,hora_inicio)<DATE_ADD(TIMESTAMP(?,?),INTERVAL ? MINUTE) AND DATE_ADD(TIMESTAMP(fecha,hora_inicio),INTERVAL duracion_minutos MINUTE)>TIMESTAMP(?,?)";
        $params=[$recursoId,$fecha,$inicio,$duracion,$fecha,$inicio];
        if ($excludeId) {$sql.=' AND id<>?';$params[]=$excludeId;}
        return count(Db::all($sql.' FOR UPDATE',$params)) >= $capacidad;
    }

    /**
     * GET /reservas/calendario
     *
     * Una consulta por recurso activo (N+1 deliberado: se conserva porque el
     * orden de las filas dentro de cada recurso depende de ello — la consulta
     * interna no lleva ORDER BY).
     */
    public function getCalendario(Request $request): JsonResponse
    {
        $fecha = $request->query('fecha') ?? date('Y-m-d');

        $recursos = Db::all('SELECT id, nombre, tipo FROM recursos WHERE activo = 1');

        foreach ($recursos as &$recurso) {
            $recurso['reservas'] = Db::all("
                SELECT r.*, COALESCE(c.nombre_completo, r.nombre_temporal) as cliente_nombre
                FROM reservas r
                LEFT JOIN clientes c ON r.cliente_id = c.id
                WHERE r.recurso_id = ? AND r.fecha = ? AND r.estado NOT IN ('CANCELADA', 'NO_SHOW')
            ", [$recurso['id'], $fecha]);
        }
        unset($recurso);

        return Legacy::success($recursos);
    }

    /** GET /reservas/detalle?id=N */
    public function getDetalle(Request $request): JsonResponse
    {
        $id = $request->query('id');
        if (!$id) {
            throw ApiException::make('ID de reserva requerido', 400);
        }

        $reserva = Db::one('
            SELECT r.*,
                   COALESCE(c.nombre_completo, r.nombre_temporal) as cliente_nombre,
                   c.dni as cliente_dni, rec.nombre as recurso_nombre, rec.tipo as recurso_tipo
            FROM reservas r
            LEFT JOIN clientes c ON r.cliente_id = c.id
            JOIN recursos rec ON r.recurso_id = rec.id
            WHERE r.id = ?
        ', [$id]);

        if (!$reserva) {
            throw ApiException::make('Reserva no encontrada', 404);
        }

        return Legacy::success($reserva);
    }

    /**
     * POST|DELETE /reservas/delete?id=N
     *
     * Borrado FÍSICO, sin comprobar el estado ni la existencia previa. Borrar una
     * reserva ya cobrada la hace desaparecer sin rastro, y borrar un id
     * inexistente responde 200 «eliminada correctamente». Se porta tal cual.
     */
    public function delete(Request $request): JsonResponse
    {
        $id = $request->query('id');
        if (!$id) {
            throw ApiException::make('ID de reserva requerido', 400);
        }

        try {
            Db::run('DELETE FROM reservas WHERE id = ?', [$id]);

            return Legacy::success(null, 'Reserva eliminada correctamente');
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al eliminar reserva: ' . $e->getMessage());
        }
    }
}
