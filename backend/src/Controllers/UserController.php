<?php
// backend/src/Controllers/UserController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;

class UserController
{
    public function index(): void
    {
        $db = Database::getInstance();
        // Obtener usuarios con sus roles concatenados
        $stmt = $db->query("
            SELECT u.id, u.username, u.nombre_completo, u.activo, u.created_at, u.foto_perfil, u.disponible,
                   GROUP_CONCAT(r.nombre SEPARATOR ', ') as roles,
                   GROUP_CONCAT(r.nombre SEPARATOR ', ') as roles,
                   GROUP_CONCAT(r.id) as role_ids
            FROM usuarios u
            LEFT JOIN usuario_roles ur ON u.id = ur.usuario_id
            LEFT JOIN roles r ON ur.rol_id = r.id
            GROUP BY u.id
        ");
        Response::success($stmt->fetchAll());
    }

    public function store(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (empty($input['username']) || empty($input['password']) || empty($input['nombre_completo']) || empty($input['roles'])) {
            Response::error('Faltan datos requeridos', 422);
        }

        $db = Database::getInstance();
        try {
            $db->beginTransaction();

            // Verificar duplicado
            $stmtCheck = $db->prepare("SELECT id FROM usuarios WHERE username = ?");
            $stmtCheck->execute([$input['username']]);
            if ($stmtCheck->fetch()) {
                throw new \Exception('El nombre de usuario ya existe');
            }

            // Crear usuario
            $stmt = $db->prepare("
                INSERT INTO usuarios (username, password_hash, nombre_completo, pin_code, foto_perfil, activo)
                VALUES (?, ?, ?, ?, ?, 1)
            ");
            $stmt->execute([
                $input['username'],
                password_hash($input['password'], PASSWORD_DEFAULT),
                $input['nombre_completo'],
                !empty($input['pin_code']) ? password_hash($input['pin_code'], PASSWORD_DEFAULT) : null,
                $input['foto_perfil'] ?? null
            ]);
            $userId = $db->lastInsertId();

            // Asignar roles
            $stmtRole = $db->prepare("INSERT INTO usuario_roles (usuario_id, rol_id) VALUES (?, ?)");
            foreach ($input['roles'] as $rolId) {
                $stmtRole->execute([$userId, $rolId]);
            }

            $db->commit();
            Response::success(['id' => $userId], 201);
        } catch (\Exception $e) {
            $db->rollBack();
            Response::error('Error creando usuario', 500, $e->getMessage());
        }
    }

    public function update(): void
    {
        // Obtener ID de la URL (implementación simplificada asumiendo paso de ID en query o URI)
        // Por ahora lo tomaremos del body para simplificar el router genérico, o parsear URI en router
        // En index.php actual, se espera recibir ID en body o query. Mejor asumimos body para este estilo.
        // Pero para ser consistent con REST, debería ser PUT /usuarios/ID. 
        // Vamos a leer el ID de $_GET['id'] si existe (configurar router).
        
        $id = $_GET['id'] ?? null;
        if (!$id) Response::error('ID requerido', 422);

        $input = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance();

        try {
            $db->beginTransaction();

            // Update user info
            $sql = "UPDATE usuarios SET nombre_completo = ?, foto_perfil = ? WHERE id = ?";
            $params = [$input['nombre_completo'], $input['foto_perfil'] ?? null, $id];

            if (!empty($input['password'])) {
                $sql = "UPDATE usuarios SET nombre_completo = ?, foto_perfil = ?, password_hash = ? WHERE id = ?";
                $params = [$input['nombre_completo'], $input['foto_perfil'] ?? null, password_hash($input['password'], PASSWORD_DEFAULT), $id];
            }

            if (!empty($input['pin_code'])) {
                // Determine if we are updating password also
                if (!empty($input['password'])) {
                    $sql = "UPDATE usuarios SET nombre_completo = ?, foto_perfil = ?, password_hash = ?, pin_code = ? WHERE id = ?";
                    $params = [
                        $input['nombre_completo'], 
                        $input['foto_perfil'] ?? null, 
                        password_hash($input['password'], PASSWORD_DEFAULT), 
                        password_hash($input['pin_code'], PASSWORD_DEFAULT), 
                        $id
                    ];
                } else {
                    $sql = "UPDATE usuarios SET nombre_completo = ?, foto_perfil = ?, pin_code = ? WHERE id = ?";
                    $params = [
                        $input['nombre_completo'], 
                        $input['foto_perfil'] ?? null, 
                        password_hash($input['pin_code'], PASSWORD_DEFAULT), 
                        $id
                    ];
                }
            }
            
            $stmt = $db->prepare($sql);
            $stmt->execute($params);

            // Update roles if provided
            if (isset($input['roles']) && is_array($input['roles'])) {
                $db->prepare("DELETE FROM usuario_roles WHERE usuario_id = ?")->execute([$id]);
                $stmtRole = $db->prepare("INSERT INTO usuario_roles (usuario_id, rol_id) VALUES (?, ?)");
                foreach ($input['roles'] as $rolId) {
                    $stmtRole->execute([$id, $rolId]);
                }
            }

            $db->commit();
            Response::success(['message' => 'Usuario actualizado']);
        } catch (\Exception $e) {
            $db->rollBack();
            Response::error('Error actualizando usuario', 500, $e->getMessage());
        }
    }

    public function toggleActivo(): void
    {
        $id = $_GET['id'] ?? null;
        if (!$id) Response::error('ID requerido', 422);

        $db = Database::getInstance();
        $db->prepare("UPDATE usuarios SET activo = NOT activo WHERE id = ?")->execute([$id]);
        Response::success(['message' => 'Estado cambiado']);
    }
}
