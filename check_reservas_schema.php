<?php
$pdo = new PDO('mysql:host=localhost;dbname=sauna_tropical', 'root', '');
$stmt = $pdo->query('DESCRIBE reservas');
while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "Field: {$row['Field']} | Type: {$row['Type']} | Null: {$row['Null']}\n";
}
