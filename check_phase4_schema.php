<?php
$host = 'localhost';
$db   = 'sauna_tropical';
$user = 'root';
$pass = '';
$charset = 'utf8mb4';

$dsn = "mysql:host=$host;dbname=$db;charset=$charset";
$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
     $pdo = new PDO($dsn, $user, $pass, $options);
     
     $tables = ['ingresos', 'consumos', 'servicios_activos'];
     
     foreach ($tables as $table) {
         echo "--- Table: $table ---\n";
         try {
             $stmt = $pdo->query("DESCRIBE $table");
             foreach ($stmt->fetchAll() as $row) {
                 echo "{$row['Field']} - {$row['Type']} - {$row['Null']} - {$row['Key']} - {$row['Default']} - {$row['Extra']}\n";
             }
         } catch (Exception $e) {
             echo "Error or Table not found: " . $e->getMessage() . "\n";
         }
         echo "\n";
     }

} catch (\PDOException $e) {
     throw new \PDOException($e->getMessage(), (int)$e->getCode());
}
