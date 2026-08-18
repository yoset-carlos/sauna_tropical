<?php
// backend/public/fix_prices.php
declare(strict_types=1);

require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;

header('Content-Type: text/plain');
echo "--- AJUSTE DE PRECIOS DE SERVICIOS ---\n\n";

try {
    $db = Database::getInstance();

    // Si se pasan parámetros por URL, actualizamos
    if (isset($_GET['id']) && isset($_GET['precio'])) {
        $id = (int)$_GET['id'];
        $precio = (float)$_GET['precio'];
        
        // Actualizar en Recursos
        $stmt = $db->prepare("UPDATE recursos SET precio = ? WHERE id = ?");
        $stmt->execute([$precio, $id]);
        echo "RECURSO ID $id actualizado a S/ $precio\n";

        // Intentar actualizar producto asociado (basado en nombre aproximado)
        $stmtRec = $db->prepare("SELECT nombre FROM recursos WHERE id = ?");
        $stmtRec->execute([$id]);
        $nombre = $stmtRec->fetchColumn();
        
        if ($nombre) {
            $stmtProd = $db->prepare("UPDATE productos SET precio_venta = ? WHERE nombre = ?");
            $stmtProd->execute([$precio, $nombre]);
            echo "PRODUCTO '$nombre' actualizado a S/ $precio\n\n";
        }
    }

    echo "ESTADO ACTUAL DE PRECIOS:\n";
    echo "--------------------------\n";

    echo "\nRECURSOS:\n";
    $stmt = $db->query("SELECT id, nombre, precio, duracion_default FROM recursos WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%'");
    while ($r = $stmt->fetch(PDO::FETCH_ASSOC)) {
        echo " - [ID: {$r['id']}] {$r['nombre']}: S/ {$r['precio']} ({$r['duracion_default']} min)\n";
    }

    echo "\nPRODUCTOS (SERVICIOS):\n";
    $stmt = $db->query("SELECT id, nombre, precio_venta, duracion_minutos FROM productos WHERE (nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%')");
    while ($p = $stmt->fetch(PDO::FETCH_ASSOC)) {
        echo " - [ID: {$p['id']}] {$p['nombre']}: S/ {$p['precio_venta']} ({$p['duracion_minutos']} min)\n";
    }

    echo "\n--------------------------\n";
    echo "PARA CAMBIAR UN PRECIO, USA LA URL ASÍ:\n";
    echo "fix_prices.php?id=ID_DEL_RECURSO&precio=NUEVO_PRECIO\n";
    echo "Ejemplo: fix_prices.php?id=57&precio=9\n";

} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}
