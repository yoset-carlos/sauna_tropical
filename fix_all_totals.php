<?php
require_once 'backend/src/Utils/Database.php';
require_once 'backend/src/Controllers/ConsumosController.php';

use App\Utils\Database;
use App\Controllers\ConsumosController;

$db = Database::getInstance();
$consumosCtrl = new ConsumosController();

// 1. Update total for each item in consumos (just in case they were entered with 0 total)
$stmt = $db->query("UPDATE consumos SET total = cantidad * precio_unitario WHERE total = 0 OR total IS NULL");
echo "Updated consumos items.\n";

// 2. Refresh each active ingreso total
$stmt = $db->query("SELECT id FROM ingresos WHERE estado = 'ACTIVO'");
$ingresos = $stmt->fetchAll();

foreach ($ingresos as $ing) {
    echo "Updating ingreso ID: {$ing['id']}...\n";
    $consumosCtrl->updateIngresoTotals((int)$ing['id']);
}

echo "Done fixing totals.\n";
