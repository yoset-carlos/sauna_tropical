<?php
$pdo = new PDO('mysql:host=localhost;dbname=sauna_tropical', 'root', '');
$stmt = $pdo->query('DESCRIBE consumos');
while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "Field: {$row['Field']} | Type: {$row['Type']} | Null: {$row['Null']} | Key: {$row['Key']} | Default: {$row['Default']}\n";
}
echo "--- DESCRIBE servicios_activos ---\n";
$stmt = $pdo->query('DESCRIBE servicios_activos');
while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "Field: {$row['Field']} | Type: {$row['Type']} | Null: {$row['Null']} | Key: {$row['Key']} | Default: {$row['Default']}\n";
}
