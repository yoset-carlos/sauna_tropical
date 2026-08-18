<?php
// backend/public/fix_reservas.php
declare(strict_types=1);

require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;

header('Content-Type: text/plain');
echo "--- CORRECCIÓN AUTOMÁTICA DE RESERVAS (20 MIN) ---\n\n";

try {
    $db = Database::getInstance();
    $db->beginTransaction();

    $count = 0;
    $maxIterations = 5; // Evitar bucles infinitos en casos extremos
    $totalFixed = 0;

    for ($i = 0; $i < $maxIterations; $i++) {
        // Encontrar el primer conflicto por recurso y fecha
        $sql = "SELECT r1.id as id1, r1.hora_fin as hf1, r2.id as id2, r2.hora_inicio as hi2, r2.duracion_minutos as d2
                FROM reservas r1 
                JOIN reservas r2 ON r1.recurso_id = r2.recurso_id AND r1.fecha = r2.fecha AND r1.id < r2.id
                WHERE r1.estado NOT IN ('CANCELADA', 'NO_SHOW', 'COMPLETADA') 
                  AND r2.estado NOT IN ('CANCELADA', 'NO_SHOW', 'COMPLETADA') 
                  AND (r2.hora_inicio < r1.hora_fin AND r2.hora_fin > r1.hora_inicio)
                ORDER BY r1.fecha ASC, r1.hora_inicio ASC
                LIMIT 1";
        
        $conflict = $db->query($sql)->fetch(PDO::FETCH_ASSOC);
        
        if (!$conflict) break;

        // Corregir: Mover el inicio de la segunda reserva al final de la primera
        $newStart = $conflict['hf1'];
        $duracion = (int)$conflict['d2'];
        $newEnd = date('H:i:s', strtotime("$newStart + $duracion minutes"));

        $stmt = $db->prepare("UPDATE reservas SET hora_inicio = ?, hora_fin = ? WHERE id = ?");
        $stmt->execute([$newStart, $newEnd, $conflict['id2']]);
        
        echo " - Ajustado ID {$conflict['id2']}: Nueva hora {$newStart} - {$newEnd}\n";
        $totalFixed++;
        
        if ($totalFixed > 50) break; // Límite de seguridad
    }

    $db->commit();
    echo "\nTotal de reservas corregidas: $totalFixed\n";
    echo "--- PROCESO FINALIZADO ---";

} catch (Exception $e) {
    if (isset($db)) $db->rollBack();
    echo "ERROR: " . $e->getMessage() . "\n";
}
