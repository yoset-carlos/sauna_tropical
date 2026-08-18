<?php
// backend/src/Controllers/ConfigController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDO;

class ConfigController
{
    public function index(): void
    {
        $db = Database::getInstance();
        $stmt = $db->query("SELECT * FROM configuracion ORDER BY categoria, codigo");
        $configs = $stmt->fetchAll();
        Response::success($configs);
    }

    public function update(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        if (empty($input) || !is_array($input)) {
            Response::error('Datos inválidos', 422);
        }

        $db = Database::getInstance();
        try {
            $db->beginTransaction();

            $stmt = $db->prepare("UPDATE configuracion SET valor = ? WHERE codigo = ?");
            foreach ($input as $codigo => $valor) {
                $stmt->execute([$valor, $codigo]);
            }

            $db->commit();
            Response::success(['message' => 'Configuración actualizada']);
        } catch (\Exception $e) {
            $db->rollBack();
            Response::error('Error al actualizar configuración', 500, $e->getMessage());
        }
    }
}
