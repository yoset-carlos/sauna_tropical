<?php
require 'backend/vendor/autoload.php';
require 'backend/src/Utils/Database.php';

use App\Utils\Database;
use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__ . '/backend');
$dotenv->safeLoad();

$db = Database::getInstance();

echo "--- DEBUG QUERY REPORTE ---\n";
try {
    $inicio = '2026-01-01';
    $fin = '2026-01-31';
    
    $sql = "
            SELECT 
                b.id,
                b.ingreso_id,
                b.created_at as fecha,
                CONCAT(b.serie, '-', LPAD(b.numero, 8, '0')) as comprobante,
                b.cliente_nombre,
                b.metodo_pago,
                b.monto_efectivo,
                b.monto_yape,
                b.monto_plin,
                b.total
            FROM boletas b
            WHERE DATE(b.created_at) BETWEEN ? AND ?
            AND b.anulada = 0
            ORDER BY b.created_at DESC
    ";

    $stmt = $db->prepare($sql);
    $stmt->execute([$inicio, $fin]);
    $res = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo "Registros encontrados: " . count($res) . "\n";
    if (count($res) > 0) {
        print_r($res[0]);
    } else {
        // Verificar sin filtro de fechas
        echo "Verificando sin filtro de fechas...\n";
        $stmt2 = $db->query("SELECT COUNT(*) FROM boletas WHERE anulada=0");
        echo "Total boletas no anuladas: " . $stmt2->fetchColumn() . "\n";
    }

} catch (Exception $e) {
    echo "Error SQL: " . $e->getMessage() . "\n";
}
