<?php
// check_boletas_columns.php
require_once __DIR__ . '/backend/src/Utils/Database.php';

try {
    $db = App\Utils\Database::getInstance();
    $stmt = $db->query("DESCRIBE boletas");
    $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
    $out = "";
    foreach($columns as $col) {
        $out .= "{$col['Field']} | {$col['Type']}\n";
    }
    file_put_contents('boletas_schema.txt', $out);
    echo "Done. Results in boletas_schema.txt\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
