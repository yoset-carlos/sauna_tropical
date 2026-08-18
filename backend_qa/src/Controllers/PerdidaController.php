<?php
// backend/src/Controllers/PerdidaController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;

class PerdidaController
{
    public function index(): void
    {
        $db = Database::getInstance();
        $stmt = $db->query("
            SELECT p.id, p.cantidad, p.motivo, p.created_at,
                   prod.nombre as producto,
                   u.nombre_completo as responsable
            FROM perdidas p
            JOIN productos prod ON p.producto_id = prod.id
            JOIN usuarios u ON p.responsable_id = u.id
            ORDER BY p.created_at DESC
        ");
        Response::success($stmt->fetchAll());
    }

    public function store(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (empty($input['producto_id']) || empty($input['cantidad']) || empty($input['motivo']) || empty($input['usuario_id'])) {
            Response::error('Faltan datos requeridos', 422);
        }

        $db = Database::getInstance();
        try {
            $db->beginTransaction();

            // Registrar pérdida
            $stmt = $db->prepare("
                INSERT INTO perdidas (producto_id, cantidad, motivo, responsable_id)
                VALUES (?, ?, ?, ?)
            ");
            $stmt->execute([
                $input['producto_id'],
                $input['cantidad'],
                $input['motivo'],
                $input['usuario_id']
            ]);

            // Descontar stock
            $stmtStock = $db->prepare("UPDATE productos SET stock = stock - ? WHERE id = ?");
            $stmtStock->execute([$input['cantidad'], $input['producto_id']]);

            // Registrar auditoría (opcional aquí, o implícito)
            
            $db->commit();
            Response::success(['message' => 'Pérdida registrada']);
        } catch (\Exception $e) {
            $db->rollBack();
            Response::error('Error registrando pérdida', 500, $e->getMessage());
        }
    }
}
