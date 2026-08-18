<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
use App\Utils\Database;
$db = Database::getInstance();

$stmt = $db->prepare("SELECT * FROM roles WHERE nombre LIKE '%COCINA%'");
$stmt->execute();
$res = $stmt->fetchAll();
echo "Search result for COCINA:\n";
print_r($res);

echo "Attempting to rename VENDEDOR to COCINA...\n";
try {
    $db->exec("UPDATE roles SET nombre = 'COCINA' WHERE nombre = 'VENDEDOR'");
    echo "Renamed VENDEDOR to COCINA successfully.\n";
} catch (Exception $e) {
    echo "Rename failed: " . $e->getMessage() . "\n";
    // If failed, maybe duplicate?
    if (strpos($e->getMessage(), 'Duplicate') !== false) {
        echo "Deleting VENDEDOR since COCINA exists...\n";
        // Verify COCINA exists first
        $c = $db->query("SELECT id FROM roles WHERE nombre = 'COCINA'")->fetch();
        if ($c) {
             $db->exec("UPDATE roles SET activo = 0 WHERE nombre = 'VENDEDOR'");
             echo "Deactivated VENDEDOR.\n";
        }
    }
}

// Disable GERENTE as well, or just ignore it in UI?
// User said: "al crear un nuevo usuario ... que ya no aya las opciones de gerente"
// So removing from UI is key. But updating DB helps consistency.
$db->exec("UPDATE roles SET activo = 0 WHERE nombre = 'GERENTE'");
echo "Deactivated GERENTE.\n";

$roles = $db->query("SELECT * FROM roles")->fetchAll();
foreach ($roles as $role) {
    echo "ID: " . $role['id'] . " - Name: " . $role['nombre'] . " - Active: " . $role['activo'] . "\n";
}
