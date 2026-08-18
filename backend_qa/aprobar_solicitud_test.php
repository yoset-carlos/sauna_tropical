<?php
// backend/aprobar_solicitud_test.php
require_once __DIR__ . '/vendor/autoload.php';
require_once __DIR__ . '/src/Utils/Database.php';

use App\Utils\Database;
use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__);
$dotenv->safeLoad();

$db = Database::getInstance();

try {
    
    $stmt = $db->query("SELECT id FROM solicitudes_ajustes WHERE estado = 'PENDIENTE' LIMIT 1");
    $solicitud = $stmt->fetch();
    
    if (!$solicitud) {
        echo "❌ No hay solicitudes pendientes.\n";
        exit;
    }
    
    $id = $solicitud['id'];
    
    $stmt = $db->prepare("
        UPDATE solicitudes_ajustes 
        SET estado = 'APROBADA', 
            resuelto_por = 1,
            resuelto_at = NOW(),
            vista_por_solicitante = 0
        WHERE id = ?
    ");
    $stmt->execute([$id]);
    
    echo "✅ Solicitud ID $id aprobada exitosamente!\n";
    echo "La recepcionista verá esta notificación en su Dashboard.\n";
    
} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
