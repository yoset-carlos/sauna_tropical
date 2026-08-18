<?php
$pdo = new PDO('mysql:host=localhost;dbname=sauna_tropical', 'root', '');
$stmt = $pdo->query('SELECT id, codigo, hora_inicio, hora_fin FROM reservas WHERE hora_inicio IS NULL OR hora_fin IS NULL');
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
if (count($rows) > 0) {
    echo "Found " . count($rows) . " malformed records:\n";
    print_r($rows);
} else {
    echo "No malformed records found.\n";
}
