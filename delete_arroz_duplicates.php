<?php
// delete_arroz_duplicates.php
require_once __DIR__ . '/backend/src/Utils/Database.php';

try {
    $db = App\Utils\Database::getInstance();
    $idsToDelete = [518, 519]; // arroz a la cubana, arroz con huevo (minusculas)

    foreach ($idsToDelete as $id) {
        // Check if there are consumos
        $stmtCheck = $db->prepare("SELECT COUNT(*) FROM consumos WHERE producto_id = ?");
        $stmtCheck->execute([$id]);
        $count = (int)$stmtCheck->fetchColumn();

        if ($count > 0) {
            echo "Product ID $id has $count consumptions. Marking as INACTIVE instead of deleting.\n";
            $stmtUpd = $db->prepare("UPDATE productos SET activo = 0 WHERE id = ?");
            $stmtUpd->execute([$id]);
        } else {
            echo "Product ID $id has no consumptions. Deleting.\n";
            $stmtDel = $db->prepare("DELETE FROM productos WHERE id = ?");
            $stmtDel->execute([$id]);
        }
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
