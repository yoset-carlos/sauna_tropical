<?php
declare(strict_types=1);
require_once __DIR__ . '/backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();
$stmt = $db->query("DESCRIBE productos");
$cols = $stmt->fetchAll(PDO::FETCH_COLUMN);
file_put_contents('productos_cols.txt', implode("\n", $cols));
echo "Done\n";
