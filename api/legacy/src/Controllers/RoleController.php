<?php
// backend/src/Controllers/RoleController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;

class RoleController
{
    public function index(): void
    {
        $db = Database::getInstance();
        $stmt = $db->query("SELECT id, nombre, descripcion FROM roles WHERE activo = 1");
        Response::success($stmt->fetchAll());
    }
}
