<?php
// backend/public/nuclear_fix.php
declare(strict_types=1);

require_once __DIR__ . '/../vendor/autoload.php';

use App\Utils\Database;

header('Content-Type: text/plain');
echo "--- INICIANDO ACTUALIZACION NUCLEAR DE TIEMPOS ---\n\n";

try {
    $db = Database::getInstance();
    $db->beginTransaction();

    // 0. VERIFICAR Y CREAR COLUMNA duracion_minutos EN PRODUCTOS
    $checkCol = $db->query("SHOW COLUMNS FROM productos LIKE 'duracion_minutos'");
    if ($checkCol->rowCount() == 0) {
        $db->exec("ALTER TABLE productos ADD COLUMN duracion_minutos INT NULL AFTER stock_minimo");
        echo "0. Columna 'duracion_minutos' agregada a tabla productos.\n";
    } else {
        echo "0. La columna 'duracion_minutos' ya existe.\n";
    }

    // 1. Actualizar PRODUCTOS
    $sqlProd = "UPDATE productos SET duracion_minutos = 20 WHERE (nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%' OR nombre LIKE '%Masa%')";
    $db->exec($sqlProd);
    echo "1. Productos actualizados.\n";

    // 1.1 ACTIVAR CATEGORIA SERVICIOS (ID 5)
    $db->exec("UPDATE categorias_producto SET activo = 1 WHERE id = 5");
    echo "1.1 Categoría Servicios activada.\n";

    // 2. Actualizar RECURSOS
    $sqlRec = "UPDATE recursos SET duracion_default = 20 WHERE (nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%' OR tipo IN ('DUCHA', 'SILLON'))";
    $db->exec($sqlRec);
    echo "2. Recursos actualizados.\n";

    // 3. Actualizar RESERVAS PENDIENTES
    $sqlRes = "UPDATE reservas SET duracion_minutos = 20, hora_fin = DATE_FORMAT(DATE_ADD(CONCAT('2000-01-01 ', hora_inicio), INTERVAL 20 MINUTE), '%H:%i:%s') 
               WHERE estado = 'PENDIENTE' AND recurso_id IN (SELECT id FROM recursos WHERE tipo IN ('DUCHA', 'SILLON') OR nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%')";
    $db->exec($sqlRes);
    echo "3. Reservas pendientes actualizadas.\n";

    $db->commit();
    echo "\n--- CAMBIOS GUARDADOS CORRECTAMENTE ---\n\n";

    // REPORTE DE VERIFICACION
    echo "ESTADO FINAL DE RECURSOS:\n";
    $stmt = $db->query("SELECT id, nombre, duracion_default FROM recursos WHERE tipo IN ('DUCHA', 'SILLON') OR nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%'");
    while ($r = $stmt->fetch(PDO::FETCH_ASSOC)) {
        echo " - [ID:{$r['id']}] {$r['nombre']}: {$r['duracion_default']} min\n";
    }

    echo "\nESTADO FINAL DE PRODUCTOS (SERVICIOS):\n";
    $stmt = $db->query("SELECT id, nombre, duracion_minutos FROM productos WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%' OR nombre LIKE '%Masa%'");
    while ($p = $stmt->fetch(PDO::FETCH_ASSOC)) {
        echo " - [ID:{$p['id']}] {$p['nombre']}: {$p['duracion_minutos']} min\n";
    }

} catch (Exception $e) {
    if (isset($db) && $db->inTransaction()) $db->rollBack();
    echo "\nERROR: " . $e->getMessage() . "\n";
}
