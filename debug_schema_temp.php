<?php
$pdo = new PDO('mysql:host=localhost;dbname=sauna_tropical', 'root', '');
$stmt = $pdo->query('DESCRIBE ingresos');
while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "{$row['Field']} | {$row['Type']} | {$row['Null']}\n";
}
echo "-------------------\n";
$stmt = $pdo->query('DESCRIBE reservas');
while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "{$row['Field']} | {$row['Type']} | {$row['Null']}\n";
}
