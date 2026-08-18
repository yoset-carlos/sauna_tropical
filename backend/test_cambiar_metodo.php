<?php
$ch = curl_init('http://localhost/sistema_s/backend/public/boletas/cambiar-metodo');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);

$pdo = new PDO("mysql:host=localhost;dbname=tropical", 'root', '');
$stmt = $pdo->query("SELECT ingreso_id FROM boletas WHERE anulada = 0 ORDER BY id DESC LIMIT 1");
$row = $stmt->fetch();
if (!$row) die("No boletas found");
$ingreso_id = $row['ingreso_id'];

echo "Testing changing method for ingreso_id: $ingreso_id\n";

$data = json_encode(['id' => $ingreso_id, 'metodo' => 'YAPE']);
curl_setopt($ch, CURLOPT_POSTFIELDS, $data);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);

$response = curl_exec($ch);
curl_close($ch);

echo "Response:\n$response\n";
