<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

echo "--- REVISIÓN DE TARIFAS ---";
// Ver si hay tarifas asociadas a Ducha
$stmt = $db->query("SELECT * FROM tarifas WHERE recurso_id = 57 OR nombre_recurso LIKE '%Ducha%'");
$tarifasDucha = $stmt->fetchAll(PDO::FETCH_ASSOC);
print_r($tarifasDucha);

echo "\n--- REVISIÓN DE RECURSOS ---";
$stmt = $db->query("SELECT id, nombre, tipo, precio FROM recursos WHERE id = 57 OR nombre LIKE '%Ducha%'");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));

// SOLUCIÓN SQL
/*
-- 1. Eliminar tarifas por persona que se hayan colado en la Ducha
DELETE FROM tarifas WHERE recurso_id = 57 OR nombre_recurso LIKE '%Ducha%';

-- 2. Asegurar que el tipo de recurso de la Ducha no sea el mismo que el del Sillón (si el frontend usa tipos)
UPDATE recursos SET tipo = 'DUCHA', precio = 5 WHERE id = 57 OR nombre = 'Ducha';
UPDATE productos SET tipo = 'SERVICIO', precio_venta = 5 WHERE nombre = 'Ducha';
*/
