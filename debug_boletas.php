<?php
require 'backend/vendor/autoload.php';
require 'backend/src/Utils/Database.php';

use App\Utils\Database;
use Dotenv\Dotenv;

// Cargar variables de entorno si es necesario, aunque Database.php suele hacerlo o tener defaults
$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();

$db = Database::getInstance();

echo "--- ULTIMAS 10 BOLETAS ---\n";
try {
    $stmt = $db->query("SELECT id, created_at, serie, numero, total, anulada FROM boletas ORDER BY created_at DESC LIMIT 10");
    $boletas = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (empty($boletas)) {
        echo "No se encontraron boletas en la tabla 'boletas'.\n";
    } else {
        foreach ($boletas as $b) {
            echo "ID: {$b['id']} | Fecha: {$b['created_at']} | {$b['serie']}-{$b['numero']} | Total: {$b['total']} | Anulada: {$b['anulada']}\n";
        }
    }

    // Verificar rango de fechas de la consulta del frontend
    echo "\n--- CONTEO POR FECHA (2026-01-01 a 2026-01-31) ---\n";
    $stmt2 = $db->query("SELECT COUNT(*) as count FROM boletas WHERE DATE(created_at) BETWEEN '2026-01-01' AND '2026-01-31' AND anulada = 0");
    $count = $stmt2->fetchColumn();
    echo "Boletas activas en Enero 2026: " . $count . "\n";

} catch (Exception $e) {
    echo "Error SQL: " . $e->getMessage() . "\n";
}
