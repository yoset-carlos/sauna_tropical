<?php
declare(strict_types=1);
require_once __DIR__ . '/backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$stmt = $db->query("DESCRIBE reservas");
$cols = $stmt->fetchAll(PDO::FETCH_ASSOC);
foreach ($cols as $col) {
    if ($col['Field'] === 'estado') {
        echo "ESTADO TYPE: " . $col['Type'] . "\n";
    }
}
file_put_contents('reservas_cols.txt', print_r($cols, true));
echo "Done\n";
