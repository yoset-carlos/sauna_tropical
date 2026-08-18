<?php
// backend/public/final_fix_cloud.php
declare(strict_types=1);

require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;

header('Content-Type: text/plain');
echo "--- INICIANDO REPARACIÓN INTEGRAL (PRECIOS + DURACIÓN + CONFLICTOS) ---\n\n";

try {
    $db = Database::getInstance();
    $db->beginTransaction();

    // 1. AJUSTE DE DURACIONES (20 MIN)
    echo "1. Ajustando duraciones a 20 min...\n";
    $db->exec("UPDATE productos SET duracion_minutos = 20 WHERE (nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%')");
    $db->exec("UPDATE recursos SET duracion_default = 20 WHERE (nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%' OR tipo IN ('DUCHA', 'SILLON'))");

    // 2. AJUSTE DE PRECIOS SEGÚN LO SOLICITADO
    echo "2. Ajustando precios...\n";
    
    // Sauna Familiar/Pareja -> 35
    $db->exec("UPDATE recursos SET precio = 35 WHERE nombre LIKE '%Sauna%Familiar%' OR nombre LIKE '%Sauna%Pareja%'");
    $db->exec("UPDATE productos SET precio_venta = 35 WHERE nombre LIKE '%Sauna%Familiar%' OR nombre LIKE '%Sauna%Pareja%'");
    
    // Jacuzzi -> 60
    $db->exec("UPDATE recursos SET precio = 60 WHERE nombre LIKE '%Jacuzzi%'");
    $db->exec("UPDATE productos SET precio_venta = 60 WHERE nombre LIKE '%Jacuzzi%'");
    
    // Ducha -> 5
    $db->exec("UPDATE recursos SET precio = 5 WHERE nombre LIKE '%Ducha%' AND nombre NOT LIKE '%Sillon%'");
    $db->exec("UPDATE productos SET precio_venta = 5 WHERE nombre LIKE '%Ducha%' AND nombre NOT LIKE '%Sillon%'");
    
    // Sillón Masajeador 1 P -> 8
    $db->exec("UPDATE recursos SET precio = 8 WHERE (nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%') AND nombre NOT LIKE '%2%' AND nombre NOT LIKE '%Pareja%'");
    $db->exec("UPDATE productos SET precio_venta = 8 WHERE (nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%') AND nombre NOT LIKE '%2%' AND nombre NOT LIKE '%Pareja%'");
    
    // Sillón Masajeador 2 P -> 15
    $db->exec("UPDATE recursos SET precio = 15 WHERE (nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%') AND (nombre LIKE '%2%' OR nombre LIKE '%Pareja%')");
    $db->exec("UPDATE productos SET precio_venta = 15 WHERE (nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%') AND (nombre LIKE '%2%' OR nombre LIKE '%Pareja%')");

    // 3. CORRECCIÓN DE CONFLICTOS DE RESERVA
    echo "3. Corrigiendo potenciales choques de horario...\n";
    $totalFixed = 0;
    for ($i = 0; $i < 50; $i++) {
        $sql = "SELECT r1.id as id1, r1.hora_fin as hf1, r2.id as id2, r2.hora_inicio as hi2, r2.duracion_minutos as d2
                FROM reservas r1 
                JOIN reservas r2 ON r1.recurso_id = r2.recurso_id AND r1.fecha = r2.fecha AND r1.id < r2.id
                WHERE r1.estado NOT IN ('CANCELADA', 'NO_SHOW', 'COMPLETADA') 
                  AND r2.estado NOT IN ('CANCELADA', 'NO_SHOW', 'COMPLETADA') 
                  AND (r2.hora_inicio < r1.hora_fin AND r2.hora_fin > r1.hora_inicio)
                ORDER BY r1.fecha ASC, r1.hora_inicio ASC LIMIT 1";
        $conflict = $db->query($sql)->fetch(PDO::FETCH_ASSOC);
        if (!$conflict) break;
        $newStart = $conflict['hf1'];
        $duracion = (int)$conflict['d2'];
        $newEnd = date('H:i:s', strtotime("$newStart + $duracion minutes"));
        $stmt = $db->prepare("UPDATE reservas SET hora_inicio = ?, hora_fin = ? WHERE id = ?");
        $stmt->execute([$newStart, $newEnd, $conflict['id2']]);
        $totalFixed++;
    }
    echo " - Conflictos resueltos: $totalFixed\n";

    $db->commit();
    echo "\n--- TODO SE HA SOLUCIONADO CORRECTAMENTE ---\n";

} catch (Exception $e) {
    if (isset($db)) $db->rollBack();
    echo "\nERROR: " . $e->getMessage() . "\n";
}
