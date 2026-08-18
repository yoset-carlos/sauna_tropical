<?php
// backend/src/Controllers/ReservaController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;
use Exception;

class ReservaController
{
    public function index(): void
    {
        $fecha = $_GET['fecha'] ?? date('Y-m-d');
        $db = Database::getInstance();
        
        $stmt = $db->prepare("
            SELECT r.*, 
                   COALESCE(c.nombre_completo, r.nombre_temporal) as cliente_nombre, 
                   rec.nombre as recurso_nombre, rec.tipo as recurso_tipo
            FROM reservas r
            LEFT JOIN clientes c ON r.cliente_id = c.id
            JOIN recursos rec ON r.recurso_id = rec.id
            WHERE r.fecha = ? AND r.estado NOT IN ('CANCELADA', 'NO_SHOW')
            ORDER BY r.hora_inicio ASC
        ");
        $stmt->execute([$fecha]);
        Response::success($stmt->fetchAll());
    }

    public function store(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance();

        if (empty($input['recurso_id']) || empty($input['fecha']) || empty($input['hora_inicio'])) {
            Response::error('Datos incompletos para la reserva. Verifique recurso, fecha y hora.', 400, [
                'received' => $input,
                'required' => ['recurso_id', 'fecha', 'hora_inicio']
            ]);
            return;
        }

        if (empty($input['cliente_id']) && empty($input['nombre_temporal'])) {
            Response::error('Debe seleccionar un cliente o ingresar un nombre temporal', 400);
            return;
        }

        try {
            // 0. Limpiar inputs
            $recurso_id = trim($input['recurso_id'] ?? '');

            // 0.1 Si viene nombre_temporal con DNI, buscar/crear cliente real
            $clienteId = $input['cliente_id'] ?: null;
            if (!$clienteId && !empty($input['nombre_temporal'])) {
                $nombreManual = trim($input['nombre_temporal']);
                $dniManual = !empty($input['cliente_dni']) ? trim($input['cliente_dni']) : null;

                // Buscar por DNI primero
                if ($dniManual) {
                    $stmtSearch = $db->prepare("SELECT id FROM clientes WHERE dni = ?");
                    $stmtSearch->execute([$dniManual]);
                    $existing = $stmtSearch->fetch();
                    if ($existing) $clienteId = $existing['id'];
                }

                // Si no encontró por DNI, buscar por nombre exacto
                if (!$clienteId) {
                    $stmtSearch = $db->prepare("SELECT id FROM clientes WHERE nombre_completo = ?");
                    $stmtSearch->execute([$nombreManual]);
                    $existing = $stmtSearch->fetch();
                    if ($existing) $clienteId = $existing['id'];
                }

                // Si aún no existe, crear cliente nuevo
                if (!$clienteId) {
                    $stmtInsert = $db->prepare("INSERT INTO clientes (dni, nombre_completo) VALUES (?, ?)");
                    $stmtInsert->execute([$dniManual, $nombreManual]);
                    $clienteId = $db->lastInsertId();
                }
            }

            // 1. Calcular hora_fin
            $stmtRec = $db->prepare("SELECT duracion_default, precio FROM recursos WHERE id = ?");
            $stmtRec->execute([$recurso_id]);
            $recurso = $stmtRec->fetch();
            
            if (!$recurso) throw new Exception("Recurso no encontrado (ID: " . ($recurso_id ?: 'NULL') . ")");

            $duracion = $input['duracion_minutos'] ?? $recurso['duracion_default'];
            $hora_inicio = $input['hora_inicio'];
            $hora_fin = date('H:i:s', strtotime("$hora_inicio + $duracion minutes"));

            // 2. Validar solapamientos
            if ($this->existeConflicto($recurso_id, $input['fecha'], $hora_inicio, $hora_fin)) {
                Response::error('El recurso ya se encuentra reservado en ese horario', 409);
                return;
            }

            // 3. Generar código
            $codigo = 'RES-' . date('Ymd') . '-' . strtoupper(substr(uniqid(), -4));

            // 4. Insertar
            $stmt = $db->prepare("
                INSERT INTO reservas (
                    codigo, cliente_id, nombre_temporal, telefono_contacto, recurso_id, fecha, 
                    hora_inicio, hora_fin, duracion_minutos, estado, adelanto, adelanto_metodo, 
                    precio_total, origen, notas, creado_por
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");

            $stmt->execute([
                $codigo,
                $clienteId,
                $input['nombre_temporal'] ?? null,
                $input['telefono_contacto'] ?? null,
                $recurso_id,
                $input['fecha'],
                $hora_inicio,
                $hora_fin,
                $duracion,
                $input['estado'] ?? 'PENDIENTE',
                (float)($input['adelanto'] ?? 0),
                $input['adelanto_metodo'] ?? null,
                (float)($input['precio_total'] ?? $recurso['precio']),
                $input['origen'] ?? 'PRESENCIAL',
                $input['notas'] ?? null,
                $input['creado_por'] ?? 1
            ]);

            Response::success(['id' => $db->lastInsertId(), 'codigo' => $codigo], 201);
        } catch (Exception $e) {
            Response::error('Error al crear reserva: ' . $e->getMessage());
        }
    }

    public function update(): void
    {
        $id = $_GET['id'] ?? null;
        if (!$id) {
            Response::error('ID de reserva requerido', 400);
            return;
        }

        $input = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance();

        try {
            // Validar existencia
            $stmtCheck = $db->prepare("SELECT * FROM reservas WHERE id = ?");
            $stmtCheck->execute([$id]);
            $reserva = $stmtCheck->fetch();
            if (!$reserva) throw new Exception("Reserva no encontrada");

            // Si cambian datos de horario, validar conflicto
            $recurso_id = $input['recurso_id'] ?? $reserva['recurso_id'];
            $fecha = $input['fecha'] ?? $reserva['fecha'];
            $hora_inicio = $input['hora_inicio'] ?? $reserva['hora_inicio'];
            $duracion = $input['duracion_minutos'] ?? $reserva['duracion_minutos'];
            $hora_fin = date('H:i:s', strtotime("$hora_inicio + $duracion minutes"));

            if ($this->existeConflicto($recurso_id, $fecha, $hora_inicio, $hora_fin, $id)) {
                Response::error('El nuevo horario tiene conflictos con otra reserva', 409);
                return;
            }

            $stmt = $db->prepare("
                UPDATE reservas SET 
                    recurso_id = ?, fecha = ?, hora_inicio = ?, hora_fin = ?, 
                    duracion_minutos = ?, estado = ?, adelanto = ?, 
                    adelanto_metodo = ?, notas = ?, nombre_temporal = ?,
                    telefono_contacto = ?, cliente_id = ?
                WHERE id = ?
            ");

            $stmt->execute([
                $recurso_id,
                $fecha,
                $hora_inicio,
                $hora_fin,
                $duracion,
                $input['estado'] ?? $reserva['estado'],
                (float)($input['adelanto'] ?? $reserva['adelanto']),
                $input['adelanto_metodo'] ?? $reserva['adelanto_metodo'],
                $input['notas'] ?? $reserva['notas'],
                $input['nombre_temporal'] ?? $reserva['nombre_temporal'],
                $input['telefono_contacto'] ?? $reserva['telefono_contacto'],
                $input['cliente_id'] ?: null,
                $id
            ]);

            Response::success(null, 'Reserva actualizada correctamente');
        } catch (Exception $e) {
            Response::error('Error al actualizar reserva: ' . $e->getMessage());
        }
    }

    private function existeConflicto($recurso_id, $fecha, $inicio, $fin, $exclude_id = null): bool
    {
        $db = Database::getInstance();
        
        // 1. Obtener capacidad máxima del recurso
        $stmtCap = $db->prepare("SELECT capacidad_maxima FROM recursos WHERE id = ?");
        $stmtCap->execute([$recurso_id]);
        $capacidad = (int)$stmtCap->fetchColumn();
        
        // Si no se encuentra el recurso (caso raro), asumimos capacidad 1 para evitar errores
        if ($capacidad <= 0) $capacidad = 1;

        // 2. Contar reservas superpuestas
        $params = [$recurso_id, $fecha, $inicio, $inicio, $fin, $fin, $inicio, $fin];
        
        $sql = "SELECT COUNT(*) FROM reservas 
                WHERE recurso_id = ? 
                AND fecha = ? 
                AND estado NOT IN ('CANCELADA', 'NO_SHOW', 'COMPLETADA')
                AND (
                    (hora_inicio < ? AND hora_fin > ?) OR
                    (hora_inicio < ? AND hora_fin > ?) OR
                    (hora_inicio >= ? AND hora_fin <= ?)
                )";
        
        if ($exclude_id) {
            $sql .= " AND id != ?";
            $params[] = $exclude_id;
        }

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $reservasExistentes = (int)$stmt->fetchColumn();

        // 3. Hay conflicto si las reservas existentes igualan o superan la capacidad
        return $reservasExistentes >= $capacidad;
    }

    public function getCalendario(): void
    {
        $fecha = $_GET['fecha'] ?? date('Y-m-d');
        $db = Database::getInstance();

        // Obtener recursos y sus reservas del día
        $stmtRec = $db->query("SELECT id, nombre, tipo FROM recursos WHERE activo = 1");
        $recursos = $stmtRec->fetchAll();

        foreach ($recursos as &$recurso) {
            $stmtRes = $db->prepare("
                SELECT r.*, COALESCE(c.nombre_completo, r.nombre_temporal) as cliente_nombre 
                FROM reservas r
                LEFT JOIN clientes c ON r.cliente_id = c.id
                WHERE r.recurso_id = ? AND r.fecha = ? AND r.estado NOT IN ('CANCELADA', 'NO_SHOW')
            ");
            $stmtRes->execute([$recurso['id'], $fecha]);
            $recurso['reservas'] = $stmtRes->fetchAll();
        }

        Response::success($recursos);
    }

    public function getDetalle(): void
    {
        $id = $_GET['id'] ?? null;
        if (!$id) {
            Response::error('ID de reserva requerido', 400);
            return;
        }

        $db = Database::getInstance();
        $stmt = $db->prepare("
            SELECT r.*, 
                   COALESCE(c.nombre_completo, r.nombre_temporal) as cliente_nombre, 
                   c.dni as cliente_dni, rec.nombre as recurso_nombre, rec.tipo as recurso_tipo
            FROM reservas r
            LEFT JOIN clientes c ON r.cliente_id = c.id
            JOIN recursos rec ON r.recurso_id = rec.id
            WHERE r.id = ?
        ");
        $stmt->execute([$id]);
        $reserva = $stmt->fetch();

        if (!$reserva) {
            Response::error('Reserva no encontrada', 404);
            return;
        }

        Response::success($reserva);
    }

    public function delete(): void
    {
        $id = $_GET['id'] ?? null;
        if (!$id) {
            Response::error('ID de reserva requerido', 400);
            return;
        }

        $db = Database::getInstance();
        try {
            $stmt = $db->prepare("DELETE FROM reservas WHERE id = ?");
            $stmt->execute([$id]);
            Response::success(null, 'Reserva eliminada correctamente');
        } catch (Exception $e) {
            Response::error('Error al eliminar reserva: ' . $e->getMessage());
        }
    }
}
