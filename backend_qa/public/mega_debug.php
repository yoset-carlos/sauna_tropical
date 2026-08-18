<?php
// backend/public/mega_debug.php
declare(strict_types=1);

// Intentar cargar el entorno y la base de datos
try {
    require_once __DIR__ . '/../vendor/autoload.php';
    $db = \App\Utils\Database::getInstance();
} catch (\Throwable $e) {
    echo "ERROR CARGANDO APP: " . $e->getMessage() . "\n";
    // Si falla el autoload, intentar conexión manual básica para no quedarnos a ciegas
    // Esto es último recurso si el hosting tiene rutas raras
    exit;
}

header('Content-Type: text/plain');
echo "=== MEGA DEBUG DE DURACIONES ===\n\n";

function showStats($db) {
    echo "RECURSOS ACTUALES:\n";
    $stmt = $db->query("SELECT id, nombre, tipo, duracion_default FROM recursos");
    while ($r = $stmt->fetch(\PDO::FETCH_ASSOC)) {
        echo " - [ID:{$r['id']}] [TIPO:{$r['tipo']}] {$r['nombre']}: {$r['duracion_default']} min\n";
    }

    echo "\nPRODUCTOS (SERVICIOS) ACTUALES:\n";
    $stmt = $db->query("SELECT id, nombre, duracion_minutos FROM productos WHERE tipo = 'SERVICIO'");
    while ($p = $stmt->fetch(\PDO::FETCH_ASSOC)) {
        echo " - [ID:{$p['id']}] {$p['nombre']}: {$p['duracion_minutos']} min\n";
    }
}

echo "--- ESTADO ANTES DEL ARREGLO ---\n";
showStats($db);

echo "\n--- EJECUTANDO ACTUALIZACION TOTAL ---\n";

$queries = [
    "UPDATE recursos SET duracion_default = 20 WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%' OR tipo IN ('DUCHA', 'SILLON')",
    "UPDATE productos SET duracion_minutos = 20 WHERE (nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%' OR nombre LIKE '%Masa%') AND tipo = 'SERVICIO'",
    // Actualización nuclear: si tiene '15' y es de tipo servicio/ducha/sillon, pasarlo a 20 ipso facto
    "UPDATE recursos SET duracion_default = 20 WHERE duracion_default = 15 AND (tipo IN ('DUCHA', 'SILLON') OR nombre LIKE '%Sillon%' OR nombre LIKE '%Ducha%')"
];

foreach ($queries as $q) {
    $affected = $db->exec($q);
    echo "Query: $q\nResult: $affected filas afectadas.\n\n";
}

echo "--- ESTADO DESPUES DEL ARREGLO ---\n";
showStats($db);
