<?php
// backend/public/check_overlaps.php
declare(strict_types=1);

require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;

header('Content-Type: text/plain');
echo "--- DIAGNOSTICO DE SOLAPAMIENTO DE RESERVAS ---\n\n";

try {
    $db = Database::getInstance();
    
    $sql = "SELECT r1.id as id1, r1.nombre_temporal as n1, r1.fecha as f1, r1.hora_inicio as hi1, r1.hora_fin as hf1, r1.estado as e1,
                   r2.id as id2, r2.nombre_temporal as n2, r2.hora_inicio as hi2, r2.hora_fin as hf2, r2.estado as e2,
                   rec.nombre as recurso
            FROM reservas r1 
            JOIN reservas r2 ON r1.recurso_id = r2.recurso_id AND r1.fecha = r2.fecha AND r1.id < r2.id
            JOIN recursos rec ON r1.recurso_id = rec.id
            WHERE r1.estado NOT IN ('CANCELADA', 'NO_SHOW', 'COMPLETADA') 
              AND r2.estado NOT IN ('CANCELADA', 'NO_SHOW', 'COMPLETADA') 
              AND (r1.hora_inicio < r2.hora_fin AND r1.hora_fin > r2.hora_inicio)
            ORDER BY r1.fecha DESC, r1.hora_inicio ASC";
            
    $stmt = $db->query($sql);
    $overlaps = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (empty($overlaps)) {
        echo "No se encontraron solapamientos activos.\n";
    } else {
        echo "Se encontraron " . count($overlaps) . " conflictos de horario:\n\n";
        foreach ($overlaps as $o) {
            echo "CONFLICTO en {$o['recurso']} ({$o['f1']}):\n";
            echo "  Ref 1 [ID:{$o['id1']} - {$o['e1']}]: {$o['n1']} ({$o['hi1']} - {$o['hf1']})\n";
            echo "  Ref 2 [ID:{$o['id2']} - {$o['e2']}]: {$o['n2']} ({$o['hi2']} - {$o['hf2']})\n";
            echo "  --------------------------------------------------\n";
        }
    }
    
    echo "\n--- ESTADOS DE RESERVAS EN CURSO ---\n";
    $stmt = $db->query("SELECT id, nombre_temporal, fecha, hora_inicio, hora_fin, estado FROM reservas WHERE estado NOT IN ('CANCELADA', 'NO_SHOW', 'COMPLETADA') ORDER BY fecha DESC, hora_inicio DESC LIMIT 10");
    while ($r = $stmt->fetch(PDO::FETCH_ASSOC)) {
        echo " - [ID:{$r['id']}] {$r['fecha']} {$r['hora_inicio']}-{$r['hora_fin']} ({$r['estado']}) - {$r['nombre_temporal']}\n";
    }

} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}
