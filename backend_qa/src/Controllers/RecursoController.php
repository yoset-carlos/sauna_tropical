<?php
// backend/src/Controllers/RecursoController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;
use Exception;

class RecursoController
{
    public function index(): void
    {
        $db = Database::getInstance();
        $stmt = $db->query("SELECT * FROM recursos WHERE activo = 1 ORDER BY tipo, nombre");
        Response::success($stmt->fetchAll());
    }

    public function getDisponibilidad(): void
    {
        $id = $_GET['id'] ?? null;
        $fecha = $_GET['fecha'] ?? date('Y-m-d');

        if (!$id) {
            Response::error('ID de recurso requerido', 400);
            return;
        }

        $db = Database::getInstance();
        
        // Obtener reservas activas para ese recurso y fecha
        $stmt = $db->prepare("
            SELECT id, hora_inicio, hora_fin, estado 
            FROM reservas 
            WHERE recurso_id = ? 
            AND fecha = ? 
            AND estado NOT IN ('CANCELADA', 'NO_SHOW')
            ORDER BY hora_inicio
        ");
        $stmt->execute([$id, $fecha]);
        $ocupacion = $stmt->fetchAll();

        Response::success([
            'recurso_id' => $id,
            'fecha' => $fecha,
            'ocupacion' => $ocupacion
        ]);
    }
}
