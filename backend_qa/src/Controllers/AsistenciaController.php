<?php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;

class AsistenciaController
{
    public function marcar(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $pin = $input['pin'] ?? '';
        $tipo = $input['tipo'] ?? ''; // ENTRADA, SALIDA, INICIO_DESCANSO, FIN_DESCANSO
        $foto = $input['foto'] ?? null; // URL or base64 if implementing camera

        if (empty($pin) || empty($tipo)) {
            Response::error('PIN y tipo de marcación requeridos', 422);
        }

        $db = Database::getInstance();

        // 1. Verify PIN (Scan all active users securely)
        // Note: For large user bases this is inefficient, but for a Sauna staff (10-50) it's fine and secure.
        $stmt = $db->query("SELECT id, nombre_completo, pin_code, foto_perfil FROM usuarios WHERE activo = 1 AND pin_code IS NOT NULL");
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $user = null;
        foreach ($users as $u) {
            if (password_verify($pin, $u['pin_code'])) {
                $user = $u;
                break;
            }
        }

        if (!$user) {
            Response::error('Código PIN incorrecto', 401);
        }

        $userId = $user['id'];
        $today = date('Y-m-d');
        $now = date('Y-m-d H:i:s');

        // Buscar asistencia abierta hoy (sin hora salida)
        $stmtCheck = $db->prepare("SELECT * FROM asistencias WHERE usuario_id = ? AND fecha = ? AND hora_salida IS NULL ORDER BY id DESC LIMIT 1");
        $stmtCheck->execute([$userId, $today]);
        $asistencia = $stmtCheck->fetch(PDO::FETCH_ASSOC);

        $msg = '';
        $action = ''; // For frontend animation

        try {
            $db->beginTransaction();

            if ($tipo === 'ENTRADA') {
                if ($asistencia) {
                    $db->rollBack();
                    Response::error("Hola {$user['nombre_completo']}, ya marcaste entrada hoy a las " . date('H:i', strtotime($asistencia['hora_entrada'])), 400);
                }
                
                // Calcular tardanza (Ej: turno empieza 8:00 AM, permitir config o hardcode)
                // Por ahora simple.
                
                $stmtIns = $db->prepare("
                    INSERT INTO asistencias (usuario_id, fecha, hora_entrada, estado, foto_entrada) 
                    VALUES (?, ?, ?, 'ACTIVO', ?)
                ");
                $stmtIns->execute([$userId, $today, $now, $foto]);
                
                // Marcar como disponible al entrar
                $db->prepare("UPDATE usuarios SET disponible = 1 WHERE id = ?")->execute([$userId]);
                
                $msg = "¡Bienvenido, {$user['nombre_completo']}! Entrada registrada.";
                $action = 'check_in';

            } elseif ($tipo === 'SALIDA') {
                if (!$asistencia) {
                    $db->rollBack();
                    Response::error("No tienes una entrada registrada pendiente de cierre hoy.", 400);
                }

                $stmtUpd = $db->prepare("UPDATE asistencias SET hora_salida = ?, estado = 'FINALIZADO' WHERE id = ?");
                $stmtUpd->execute([$now, $asistencia['id']]);

                // Marcar como NO disponible
                $db->prepare("UPDATE usuarios SET disponible = 0 WHERE id = ?")->execute([$userId]);

                $msg = "¡Hasta mañana, {$user['nombre_completo']}! Salida registrada.";
                $action = 'check_out';

            } elseif ($tipo === 'INICIO_DESCANSO') {
                if (!$asistencia) {
                    $db->rollBack();
                    Response::error("Debes marcar entrada primero.", 400);
                }
                if ($asistencia['estado'] === 'DESCANSO') {
                    $db->rollBack();
                    Response::error("Ya estás en descanso.", 400);
                }

                $stmtUpd = $db->prepare("UPDATE asistencias SET inicio_descanso = ?, estado = 'DESCANSO' WHERE id = ?");
                $stmtUpd->execute([$now, $asistencia['id']]);
                
                // No disponible durante descanso
                $db->prepare("UPDATE usuarios SET disponible = 0 WHERE id = ?")->execute([$userId]);

                $msg = "Que disfrutes tu descanso, {$user['nombre_completo']}.";
                $action = 'break_start';

            } elseif ($tipo === 'FIN_DESCANSO') {
                if (!$asistencia || $asistencia['estado'] !== 'DESCANSO') {
                    $db->rollBack();
                    Response::error("No estás marcado en descanso.", 400);
                }

                $stmtUpd = $db->prepare("UPDATE asistencias SET fin_descanso = ?, estado = 'ACTIVO' WHERE id = ?");
                $stmtUpd->execute([$now, $asistencia['id']]);
                
                // Disponible de nuevo
                $db->prepare("UPDATE usuarios SET disponible = 1 WHERE id = ?")->execute([$userId]);

                $msg = "Bienvenido de vuelta, {$user['nombre_completo']}.";
                $action = 'break_end';
            }

            $db->commit();
            
            Response::success([
                'message' => $msg,
                'user' => $user,
                'action' => $action
            ]);

        } catch (\Exception $e) {
            $db->rollBack();
            Response::error('Error al registrar asistencia: ' . $e->getMessage(), 500);
        }
    }

    public function dashboard(): void
    {
        $db = Database::getInstance();
        $today = date('Y-m-d');

        // Obtener todos los usuarios activos y su asistencia de hoy (si la tienen)
        // Join con roles
        $stmt = $db->prepare("
            SELECT 
                u.id, u.nombre_completo, u.foto_perfil, u.disponible,
                GROUP_CONCAT(r.nombre SEPARATOR ', ') as cargo,
                a.hora_entrada, a.hora_salida, a.inicio_descanso,
                a.estado as estado_asistencia
            FROM usuarios u
            LEFT JOIN usuario_roles ur ON u.id = ur.usuario_id
            LEFT JOIN roles r ON ur.rol_id = r.id
            LEFT JOIN asistencias a ON u.id = a.usuario_id AND a.fecha = ? AND a.hora_salida IS NULL
            WHERE u.activo = 1
            GROUP BY u.id
            ORDER BY a.hora_entrada DESC, u.nombre_completo ASC
        ");
        $stmt->execute([$today]);
        $staff = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Process status for frontend
        $result = array_map(function($s) {
            $status = 'OFFLINE'; // Rojo
            if ($s['hora_entrada']) {
                if ($s['estado_asistencia'] === 'DESCANSO') {
                    $status = 'BREAK'; // Amarillo
                } else {
                    $status = 'ONLINE'; // Verde
                }
            }
            // Overwrite availability logic if needed
            // If ONLINE but disponible=0 (manual toggle), maybe show specialized icons
            
            return [
                'id' => $s['id'],
                'nombre' => $s['nombre_completo'],
                'foto' => $s['foto_perfil'],
                'cargo' => $s['cargo'] ?: 'Staff',
                'status' => $status, // ONLINE, BREAK, OFFLINE
                'is_available' => (bool)$s['disponible'],
                'check_in_time' => $s['hora_entrada'],
                'break_start_time' => $s['inicio_descanso']
            ];
        }, $staff);
        
        Response::success($result);
    }

    public function toggleDisponibilidad(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $usuarioId = $input['usuario_id'] ?? null; // If admin toggles
        $pin = $input['pin'] ?? null; // If user toggles via kiosk

        $db = Database::getInstance();
        $user = null;

        if ($pin) {
            // Validate PIN
             $stmt = $db->query("SELECT id, pin_code, disponible FROM usuarios WHERE activo = 1");
             $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
             foreach ($users as $u) {
                 if ($u['pin_code'] && password_verify($pin, $u['pin_code'])) {
                     $user = $u;
                     break;
                 }
             }
             if (!$user) Response::error('PIN incorrecto', 401);
        } elseif ($usuarioId) {
             $stmt = $db->prepare("SELECT id, disponible FROM usuarios WHERE id = ?");
             $stmt->execute([$usuarioId]);
             $user = $stmt->fetch(PDO::FETCH_ASSOC);
        }

        if (!$user) Response::error('Usuario no identificado', 422);

        $newState = $user['disponible'] ? 0 : 1;
        $db->prepare("UPDATE usuarios SET disponible = ? WHERE id = ?")->execute([$newState, $user['id']]);

        Response::success([
            'new_state' => $newState, 
            'message' => $newState ? 'Ahora estás DISPONIBLE' : 'Ahora estás OCUPADO'
        ]);
    }
}
