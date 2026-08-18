<?php
require_once __DIR__ . '/../vendor/autoload.php';

use App\Utils\Database;

/**
 * SCRIPT DE ACTUALIZACIÓN DE PRECIOS PARA HOSTING (REDISEÑO)
 * --------------------------------------------------------
 * Este script actualiza los precios en la nube para coincidir con el nuevo diseño.
 */

try {
    $db = Database::getInstance();
    $db->beginTransaction();

    // 1. DUCHA (S/ 5.00)
    // Actualizar en recursos
    $db->prepare("UPDATE recursos SET precio = 5 WHERE nombre = 'Ducha' OR tipo = 'DUCHA'")->execute();
    // Actualizar en productos (precio_venta)
    $db->prepare("UPDATE productos SET precio_venta = 5 WHERE nombre = 'Ducha'")->execute();

    // 2. SILLÓN MASAJEADOR (1 Persona: S/ 8.00, 2 Personas: S/ 15.00)
    // El precio base en recursos es para 1 persona
    $db->prepare("UPDATE recursos SET precio = 8 WHERE nombre = 'Sillón Masajeador' OR tipo = 'SILLON'")->execute();
    // En productos tenemos IDs específicos o nombres
    $db->prepare("UPDATE productos SET precio_venta = 8 WHERE nombre = 'Sillón Masajeador'")->execute();
    $db->prepare("UPDATE productos SET precio_venta = 15 WHERE nombre LIKE 'Sillón Masajeador (2%'")->execute();

    $db->commit();
    echo "✅ PRECIOS EN HOSTING ACTUALIZADOS CORRECTAMENTE\n";
    echo "- Ducha: S/ 5.00\n";
    echo "- Sillón (1P): S/ 8.00\n";
    echo "- Sillón (2P): S/ 15.00\n";

} catch (Exception $e) {
    if (isset($db)) $db->rollBack();
    echo "❌ ERROR: " . $e->getMessage() . "\n";
}
?>
