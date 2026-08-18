<?php
require_once __DIR__ . '/vendor/autoload.php';
$db = \App\Utils\Database::getInstance();

echo "--- CONFIGURACION ---\n";
$stmt = $db->query("SELECT * FROM configuracion WHERE codigo LIKE '%duracion%' OR codigo LIKE '%tiempo%'");
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    print_r($row);
}
