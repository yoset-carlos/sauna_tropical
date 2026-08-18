<?php
// backend/public/check_recursos_full.php
require_once __DIR__ . '/../vendor/autoload.php';

use App\Utils\Database;

header('Content-Type: text/plain');

try {
    // Try connecting to sauna_tropical first, then sauna_db
    $host = 'localhost';
    $user = 'root';
    $pass = '';
    
    $dbName = 'sauna_tropical';
    try {
        $pdo = new PDO("mysql:host=$host;dbname=$dbName;charset=utf8mb4", $user, $pass);
    } catch (PDOException $e) {
        $dbName = 'sauna_db';
        $pdo = new PDO("mysql:host=$host;dbname=$dbName;charset=utf8mb4", $user, $pass);
    }
    
    echo "Connected to database: $dbName\n";
    
    $stmt = $pdo->query("SELECT id, nombre, tipo FROM recursos");
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    print_r($rows);
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
