<?php
// backend/public/test_db.php
require_once __DIR__ . '/../vendor/autoload.php';

use App\Utils\Database;

header('Content-Type: text/plain');

try {
    echo "Testing Database Connection...\n";
    
    // Manually setting env vars to match what we expect (since .env might not be loaded in this standalone script if not using DotEnv library explicitly here, though Database.php uses $_ENV)
    // Actually Database.php uses $_ENV. Does the app use vlucas/phpdotenv?
    // Let's modify Database.php logic for the test or just instantiate PDO directly to match Database.php logic.
    
    $host = 'localhost';
    $db = 'sauna_db';
    $user = 'root';
    $pass = '';
    $port = '3306';
    
    echo "Config: Host=$host, DB=$db, User=$user\n";
    
    $dsn = "mysql:host=$host;dbname=$db;charset=utf8mb4;port=$port";
    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    $pdo = new PDO($dsn, $user, $pass, $options);
    
    echo "Connection SUCCESS!\n";
    
    echo "Listing Tables:\n";
    $stmt = $pdo->query("SHOW TABLES");
    while ($row = $stmt->fetch(PDO::FETCH_NUM)) {
        echo "- " . $row[0] . "\n";
    }

} catch (Exception $e) {
    echo "Connection FAILED: " . $e->getMessage() . "\n";
    echo "Trace:\n" . $e->getTraceAsString();
}
