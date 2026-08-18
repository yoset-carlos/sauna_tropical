<?php
$pdo = new PDO('mysql:host=localhost;dbname=sauna_tropical', 'root', '');

function checkTable($tableName) {
    global $pdo;
    $stmt = $pdo->query("SHOW TABLES LIKE '$tableName'");
    if ($stmt->fetch()) {
        echo "Table $tableName exists\n";
        $stmt = $pdo->query("DESCRIBE $tableName");
        while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            echo "{$row['Field']} | {$row['Type']} | {$row['Null']} | {$row['Key']} | {$row['Default']} | {$row['Extra']}\n";
        }
    } else {
        echo "Table $tableName does not exist\n";
    }
    echo "-------------------\n";
}

checkTable('recursos');
checkTable('reservas');
