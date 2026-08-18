<?php
header('Content-Type: text/plain');
echo "--- VERIFICACION DE VERSIONES ---\n";
echo "Fecha actual del servidor: " . date('Y-m-d H:i:s') . "\n\n";

$files = [
    'src/Controllers/IngresosController.php',
    'src/Controllers/ConsumosController.php',
    'public/nuclear_fix.php'
];

foreach ($files as $file) {
    $path = __DIR__ . '/../' . $file;
    if (file_exists($path)) {
        echo "[OK] $file\n";
        echo "     Ultima modificacion: " . date('Y-m-d H:i:s', filemtime($path)) . "\n";
        echo "     Tamaño: " . filesize($path) . " bytes\n";
    } else {
        echo "[ERROR] $file NO ENCONTRADO\n";
    }
    echo "\n";
}

echo "--- VERIFICACION DE BASE DE DATOS (CATEGORIAS) ---\n";
require_once __DIR__ . '/../vendor/autoload.php';
use App\Utils\Database;

try {
    $db = Database::getInstance();
    $stmt = $db->query("SELECT id, nombre, activo FROM categorias_producto WHERE id = 5");
    $cat = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($cat) {
        echo "Categoría ID 5 ({$cat['nombre']}): " . ($cat['activo'] == 1 ? 'ACTIVO (Correcto)' : 'INACTIVO (Error)') . "\n";
    } else {
        echo "Categoría ID 5 NO ENCONTRADA\n";
    }
} catch (Exception $e) {
    echo "Error de conexión BD: " . $e->getMessage() . "\n";
}
