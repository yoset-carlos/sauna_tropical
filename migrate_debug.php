<?php
// migrate_debug.php
$db_host = '127.0.0.1';
$db_user = 'root';
$db_pass = '';
$db_source = 'sauna_tropical_db';


try {
    $source = new PDO("mysql:host=$db_host;dbname=$db_source;charset=utf8mb4", $db_user, $db_pass);
    $source->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "Connected.\n";
    
    $stmt = $source->query("SELECT id, nombre, tipo FROM productos LIMIT 5");
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    print_r($rows);
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
