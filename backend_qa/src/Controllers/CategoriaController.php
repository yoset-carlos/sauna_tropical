<?php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;
use Exception;

class CategoriaController
{
    public function index(): void
    {
        $db = Database::getInstance();
        $stmt = $db->query("SELECT * FROM categorias_producto WHERE activo = 1 ORDER BY nombre ASC");
        Response::success($stmt->fetchAll());
    }

    public function store(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance();

        if (empty($input['nombre'])) {
            Response::error('Nombre es requerido', 400);
            return;
        }

        try {
            $stmt = $db->prepare("INSERT INTO categorias_producto (nombre, descripcion, ubicacion, activo) VALUES (?, ?, ?, 1)");
            $stmt->execute([
                $input['nombre'],
                $input['descripcion'] ?? null,
                $input['ubicacion'] ?? 'RECEPCION'
            ]);
            Response::success(['id' => $db->lastInsertId()], 'Categoría creada');
        } catch (Exception $e) {
            Response::error('Error al crear categoría: ' . $e->getMessage());
        }
    }
}
