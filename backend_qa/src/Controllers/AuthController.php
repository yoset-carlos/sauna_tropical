<?php
// backend/src/Controllers/AuthController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use App\Utils\JWT;
use PDO;

class AuthController
{
    public function login(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        
        $username = $input['username'] ?? '';
        $password = $input['password'] ?? '';

        if (empty($username) || empty($password)) {
            Response::error('Usuario y contraseña son requeridos', 422);
        }

        $db = Database::getInstance();
        $stmt = $db->prepare("SELECT id, username, password_hash, nombre_completo, activo FROM usuarios WHERE username = ?");
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            Response::error('Credenciales inválidas', 401);
        }

        if (!$user['activo']) {
            Response::error('Cuenta inactiva', 403);
        }

        // Obtener roles
        $stmtRoles = $db->prepare("
            SELECT r.id, r.nombre 
            FROM roles r
            JOIN usuario_roles ur ON r.id = ur.rol_id
            WHERE ur.usuario_id = ? AND r.activo = 1
        ");
        $stmtRoles->execute([$user['id']]);
        $roles = $stmtRoles->fetchAll();

        // Generar Token
        $tokenPayload = [
            'sub' => $user['id'],
            'username' => $user['username'],
            'roles' => array_column($roles, 'nombre')
        ];
        
        $token = JWT::encode($tokenPayload, (int)($_ENV['JWT_ACCESS_TTL'] ?? 3600));

        Response::success([
            'user' => [
                'id' => $user['id'],
                'username' => $user['username'],
                'nombre_completo' => $user['nombre_completo']
            ],
            'roles' => $roles,
            'access_token' => $token,
            'expires_in' => (int)($_ENV['JWT_ACCESS_TTL'] ?? 3600)
        ]);
    }

    public function loginWithPin(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $pin = $input['pin'] ?? '';

        if (empty($pin) || strlen($pin) !== 4) {
            Response::error('PIN de 4 dígitos es requerido', 422);
        }

        $db = Database::getInstance();
        
        // Get all active users with PINs
        $stmt = $db->query("SELECT id, username, nombre_completo, pin_code, activo FROM usuarios WHERE activo = 1 AND pin_code IS NOT NULL");
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $user = null;
        foreach ($users as $u) {
            if (password_verify($pin, $u['pin_code'])) {
                $user = $u;
                break;
            }
        }

        if (!$user) {
            Response::error('PIN incorrecto', 401);
        }

        // Get roles
        $stmtRoles = $db->prepare("
            SELECT r.id, r.nombre 
            FROM roles r
            JOIN usuario_roles ur ON r.id = ur.rol_id
            WHERE ur.usuario_id = ? AND r.activo = 1
        ");
        $stmtRoles->execute([$user['id']]);
        $roles = $stmtRoles->fetchAll();

        // Generate Token
        $tokenPayload = [
            'sub' => $user['id'],
            'username' => $user['username'],
            'roles' => array_column($roles, 'nombre')
        ];
        
        $token = JWT::encode($tokenPayload, (int)($_ENV['JWT_ACCESS_TTL'] ?? 3600));

        Response::success([
            'user' => [
                'id' => $user['id'],
                'username' => $user['username'],
                'nombre_completo' => $user['nombre_completo'],
                'roles' => $roles
            ],
            'roles' => $roles,
            'access_token' => $token,
            'token' => $token, // Alias for compatibility
            'expires_in' => (int)($_ENV['JWT_ACCESS_TTL'] ?? 3600)
        ]);
    }
}
