<?php
// backend/src/Controllers/ClientesController.php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use App\Services\FactilizaService;
use PDO;

class ClientesController
{
    public function search(): void
    {
        $q = $_GET['q'] ?? '';
        if (empty($q)) {
            Response::success([]);
        }

        $db = Database::getInstance();
        $stmt = $db->prepare("
            SELECT id, dni, nombre_completo, telefono, es_academia, total_visitas
            FROM clientes 
            WHERE dni LIKE ? OR nombre_completo LIKE ? OR telefono LIKE ?
            LIMIT 10
        ");
        $searchTerm = "%$q%";
        $stmt->execute([$searchTerm, $searchTerm, $searchTerm]);
        
        Response::success($stmt->fetchAll());
    }

    public function findByDni(): void
    {
        $dni = $_GET['dni'] ?? '';
        
        // DEBUG LOG
        file_put_contents('c:/xampp/htdocs/sistema_s/debug_log.txt', date('Y-m-d H:i:s') . " - URI: " . $_SERVER['REQUEST_URI'] . " - GET: " . print_r($_GET, true) . "\n", FILE_APPEND);

        if (empty($dni)) {
            Response::error('DNI es requerido', 422);
        }

        $db = Database::getInstance();
        $stmt = $db->prepare("SELECT * FROM clientes WHERE dni = ?");
        $stmt->execute([$dni]);
        $cliente = $stmt->fetch();

        file_put_contents('c:/xampp/htdocs/sistema_s/debug_log.txt', "Result: " . ($cliente ? 'FOUND' : 'NOT FOUND') . "\n", FILE_APPEND);

        if (!$cliente) {
            Response::error('Cliente no encontrado', 404);
        }

        Response::success($cliente);
    }

    public function consultarDni(): void
    {
        $dni = $_GET['dni'] ?? '';
        if (empty($dni)) {
            Response::error('DNI es requerido', 422);
        }

        if (!preg_match('/^\d{8}$/', $dni)) {
            Response::error('DNI debe tener 8 dígitos', 422);
        }

        $factiliza = new FactilizaService();
        $data = $factiliza->consultarDni($dni);

        if (!$data) {
            Response::error('No se pudo consultar el DNI. Verifique el número o intente más tarde.', 404);
        }

        // Construir nombre_completo si no viene en la respuesta
        $nombreCompleto = $data['nombre_completo'] ?? '';
        if (empty($nombreCompleto) && isset($data['apellido_paterno']) && isset($data['nombres'])) {
            $nombreCompleto = trim(
                ($data['apellido_paterno'] ?? '') . ' ' . 
                ($data['apellido_materno'] ?? '') . ' ' . 
                ($data['nombres'] ?? '')
            );
        }

        // Formatear la respuesta para el frontend
        $response = [
            'dni' => $data['numero'] ?? $dni,
            'nombre_completo' => $nombreCompleto,
            'nombres' => $data['nombres'] ?? '',
            'apellido_paterno' => $data['apellido_paterno'] ?? '',
            'apellido_materno' => $data['apellido_materno'] ?? '',
            'direccion' => $data['direccion_completa'] ?? $data['direccion'] ?? '',
            'departamento' => $data['departamento'] ?? '',
            'provincia' => $data['provincia'] ?? '',
            'distrito' => $data['distrito'] ?? '',
            'ubigeo' => $data['ubigeo'] ?? null,
        ];

        Response::success($response);
    }

    public function store(): void
    {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (empty($input['nombre_completo'])) {
            Response::error('El nombre completo es requerido', 422);
        }

        $db = Database::getInstance();
        
        try {
            // Use UPSERT strategy (Insert or Update) to handle duplicates gracefully
            // This avoids the "Duplicate entry" error and ensures we get an ID
            $stmt = $db->prepare("
                INSERT INTO clientes (dni, nombre_completo, telefono, email, direccion, es_academia)
                VALUES (?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE 
                nombre_completo = VALUES(nombre_completo),
                telefono = VALUES(telefono),
                email = VALUES(email),
                direccion = VALUES(direccion),
                es_academia = VALUES(es_academia),
                id = LAST_INSERT_ID(id)
            ");
            
            $stmt->execute([
                $input['dni'] ?? null,
                $input['nombre_completo'],
                $input['telefono'] ?? null,
                $input['email'] ?? null,
                $input['direccion'] ?? null,
                $input['es_academia'] ? 1 : 0
            ]);

            $id = $db->lastInsertId();
            
            // Refetch to be sure we have clean data
            $stmtGet = $db->prepare("SELECT * FROM clientes WHERE id = ?");
            $stmtGet->execute([$id]);
            $cliente = $stmtGet->fetch(\PDO::FETCH_ASSOC);

            Response::success($cliente, 201);

        } catch (\PDOException $e) {
            // Fallback for other errors
            Response::error('Error al guardar cliente', 500, $e->getMessage());
        }
    }
}
