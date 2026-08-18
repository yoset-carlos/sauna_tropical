<?php
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;
$db = Database::getInstance();

echo "--- TARIFAS DE RECURSOS ---\n";
// Intentar encontrar la tabla de tarifas. Basado en el comportamiento, debe haber una tabla que asocie precios por persona.
// Revisando el código anterior de IngresosController, suele haber lógica de tarifas.
// Vamos a listar las tablas para estar seguros.
$stmt = $db->query("SHOW TABLES");
$tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
print_r($tables);

if (in_array('tarifas', $tables)) {
    echo "\n--- TABLA: tarifas ---\n";
    $stmt = $db->query("SELECT * FROM tarifas");
    print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
}

if (in_array('recurso_tarifas', $tables)) {
    echo "\n--- TABLA: recurso_tarifas ---\n";
    $stmt = $db->query("SELECT * FROM recurso_tarifas");
    print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
}

echo "\n--- DETALLE DE DUCHA (Recurso 57) ---\n";
$stmt = $db->prepare("SELECT * FROM recursos WHERE id = 57 OR nombre LIKE '%Ducha%'");
$stmt->execute();
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
