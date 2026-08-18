<?php
// backend/src/Controllers/SolicitudAjusteController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;

class SolicitudAjusteController
{
    private function getUserIdFromToken(?array $input = null): ?int
    {
        $token = null;
        $headers = function_exists('getallheaders') ? getallheaders() : [];
        $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        
        // 1. Check Authorization Header
        if (preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
            $token = $matches[1];
        } else if (!empty($authHeader)) {
             $token = $authHeader;
        }

        // 2. Fallback: Check X-Auth-Token header
        if (!$token) {
            $token = $headers['X-Auth-Token'] ?? $headers['x-auth-token'] ?? $_SERVER['HTTP_X_AUTH_TOKEN'] ?? null;
        }

        // 3. Fallback: Check Input Body (for POST/PUT)
        if (!$token && $input && isset($input['token'])) {
            $token = $input['token'];
        }

        // 4. Fallback: Check Query Param (for GET)
        if (!$token && isset($_GET['token'])) {
            $token = $_GET['token'];
        }

        if (!$token) {
            $errorInfo = [
                'headers' => $headers,
                'server' => $_SERVER,
                'input' => $input,
                'get' => $_GET
            ];
            error_log("SolicitudAjusteController: No token found. Details: " . json_encode($errorInfo));
            // Only return detailed info if DEBUG mode is on (which we assume for this issue)
            return null;
        }

        try {
            $decoded = \App\Utils\JWT::decode($token);
        } catch (\Exception $e) {
            error_log("SolicitudAjusteController: JWT Exception: " . $e->getMessage());
            // Store specific error to be returned if needed
            $GLOBALS['jwt_error'] = $e->getMessage();
            return null;
        }

        if (!$decoded) {
            error_log("SolicitudAjusteController: Invalid token (decode failed)");
             // Check if we captured an error in JWT class (if modified) or rely on catch above
             if (!isset($GLOBALS['jwt_error']) && class_exists('\App\Utils\JWT') && property_exists('\App\Utils\JWT', 'lastError')) {
                  $GLOBALS['jwt_error'] = \App\Utils\JWT::$lastError;
             }
            return null;
        }

        return $decoded['sub'] ?? null;
    }

    public function store(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (empty($input['motivo'])) {
            Response::error('El motivo es obligatorio', 422);
        }

        // Check if user is authenticated
        $userId = $this->getUserIdFromToken($input);
        
        if (!$userId) {
            Response::error('No autenticado', 401);
        }

        $db = Database::getInstance();
        $ingresoId = !empty($input['ingreso_id']) ? (int)$input['ingreso_id'] : null;
        $monto = !empty($input['monto']) ? (float)$input['monto'] : 0;
        $tipo = !empty($input['tipo']) ? $input['tipo'] : 'salida';

        // Verificar si ya existe una solicitud pendiente PARA ESTE INGRESO (solo si hay ingresoId)
        if ($ingresoId) {
            $stmtCheck = $db->prepare("SELECT id FROM solicitudes_ajustes WHERE ingreso_id = ? AND estado = 'PENDIENTE'");
            $stmtCheck->execute([$ingresoId]);
            if ($stmtCheck->fetch()) {
                Response::error('Ya existe una solicitud pendiente para este ingreso', 400);
            }
        }

        $stmt = $db->prepare("
            INSERT INTO solicitudes_ajustes (ingreso_id, motivo, solicitante_id, monto, tipo) 
            VALUES (?, ?, ?, ?, ?)
        ");
        
        try {
            $stmt->execute([
                $ingresoId, 
                $input['motivo'],
                $userId,
                $monto,
                $tipo
            ]);
            Response::success(['message' => 'Solicitud enviada al administrador']);
        } catch (\Exception $e) {
            Response::error('Error al crear solicitud', 500, $e->getMessage());
        }
    }

    public function index(): void
    {
        $db = Database::getInstance();
        
        // Obtener solicitudes pendientes con información del ingreso y cliente
        $stmt = $db->query("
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
        ");
        
        $solicitudes = $stmt->fetchAll();
        Response::success($solicitudes);
    }

    public function approve(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Support both JSON body and URL parameter
        $id = $input['id'] ?? $_POST['id'] ?? null;
        
        if (empty($id)) {
            Response::error('ID de solicitud requerido', 422);
        }

        $userId = $this->getUserIdFromToken($input);
        if (!$userId) {
            Response::error('No autenticado', 400);
        }

        $db = Database::getInstance();
        
        try {
            $db->beginTransaction();

            // Actualizar estado de la solicitud
            $stmt = $db->prepare("
                UPDATE solicitudes_ajustes 
                SET estado = 'APROBADA', 
                    resuelto_por = ?,
                    resuelto_at = NOW(),
                    vista_por_solicitante = 0
                WHERE id = ? AND estado = 'PENDIENTE'
            ");
            $stmt->execute([$userId, $id]);

            if ($stmt->rowCount() === 0) {
                throw new \Exception('Solicitud no encontrada o ya procesada');
            }

            $db->commit();
            Response::success(['message' => 'Solicitud aprobada. El usuario puede proceder con el ajuste.']);
        } catch (\Exception $e) {
            $db->rollBack();
            Response::error('Error al aprobar solicitud', 500, $e->getMessage());
        }
    }

    public function reject(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Support both JSON body and URL parameter
        $id = $input['id'] ?? $_POST['id'] ?? null;
        
        if (empty($id)) {
            Response::error('ID de solicitud requerido', 422);
        }

        $userId = $this->getUserIdFromToken($input);
        if (!$userId) {
            Response::error('No autenticado', 400);
        }

        $db = Database::getInstance();
        
        try {
            $db->beginTransaction();

            $stmt = $db->prepare("
                UPDATE solicitudes_ajustes 
                SET estado = 'RECHAZADA',
                    resuelto_por = ?,
                    resuelto_at = NOW(),
                    motivo_rechazo = ?,
                    vista_por_solicitante = 0
                WHERE id = ? AND estado = 'PENDIENTE'
            ");
            $stmt->execute([
                $userId,
                $input['motivo_rechazo'] ?? 'Sin motivo especificado',
                $id
            ]);

            if ($stmt->rowCount() === 0) {
                throw new \Exception('Solicitud no encontrada o ya procesada');
            }

            $db->commit();
            Response::success(['message' => 'Solicitud rechazada']);
        } catch (\Exception $e) {
            $db->rollBack();
            Response::error('Error al rechazar solicitud', 500, $e->getMessage());
        }
    }

    public function getMisResueltas(): void
    {
        $usuario_id = $_GET['usuario_id'] ?? null;
        
        // Si no envían usuario_id explicito, intentamos obtenerlo del token
        if (!$usuario_id) {
            $usuario_id = $this->getUserIdFromToken();
        }
        
        error_log("SolicitudAjusteController::getMisResueltas - User ID: " . ($usuario_id ?? 'NULL'));

        if (!$usuario_id) {
            Response::error('ID de usuario requerido', 400);
        }

        $db = Database::getInstance();
        
        // 1. Obtener las solicitudes básicas
        $stmt = $db->prepare("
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
        ");
        $stmt->execute([$usuario_id]);
        $solicitudes = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // 2. Enriquecer con datos de la boleta (solo si hay ingreso)
        foreach ($solicitudes as &$solicitud) {
            $solicitud['boleta_id'] = null;
            $solicitud['comprobante'] = null;

            if ($solicitud['ingreso_id']) {
                $stmtBoleta = $db->prepare("
                    SELECT id, serie, numero 
                    FROM boletas 
                    WHERE ingreso_id = ? 
                    LIMIT 1
                ");
                $stmtBoleta->execute([$solicitud['ingreso_id']]);
                $boleta = $stmtBoleta->fetch(PDO::FETCH_ASSOC);

                if ($boleta) {
                    $solicitud['boleta_id'] = $boleta['id'];
                    $solicitud['comprobante'] = $boleta['serie'] . '-' . $boleta['numero'];
                }
            }
        }
        
        Response::success($solicitudes);
    }

    public function marcarVista(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (empty($input['id'])) {
            Response::error('ID de solicitud requerido', 422);
        }

        $db = Database::getInstance();
        
        try {
            $stmt = $db->prepare("
                UPDATE solicitudes_ajustes 
                SET vista_por_solicitante = 1
                WHERE id = ?
            ");
            $stmt->execute([$input['id']]);
            
            Response::success(['message' => 'Marcada como vista']);
        } catch (\Exception $e) {
            Response::error('Error al marcar como vista', 500, $e->getMessage());
        }
    }
}
