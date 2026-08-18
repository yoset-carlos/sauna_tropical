<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
try {
    $db = Database::getInstance();
    $db->beginTransaction();

    // 1. Ducha (S/ 5.00)
    $db->prepare("UPDATE recursos SET precio = 5 WHERE nombre = 'Ducha' OR tipo = 'DUCHA'")->execute();
    $db->prepare("UPDATE productos SET precio_venta = 5 WHERE nombre = 'Ducha'")->execute();

    // 2. Sillón (1P: S/ 8.00, 2P: S/ 15.00)
    $db->prepare("UPDATE recursos SET precio = 8 WHERE nombre = 'Sillón Masajeador' OR tipo = 'SILLON'")->execute();
    $db->prepare("UPDATE productos SET precio_venta = 8 WHERE id = 531 OR nombre = 'Sillón Masajeador'")->execute();
    $db->prepare("UPDATE productos SET precio_venta = 15 WHERE id = 532 OR nombre LIKE 'Sillón Masajeador (2%'")->execute();

    $db->commit();
    echo "PRECIOS LOCALES ACTUALIZADOS EXITOSAMENTE\n";
} catch (Exception $e) {
    if (isset($db)) $db->rollBack();
    echo "ERROR: " . $e->getMessage() . "\n";
}
