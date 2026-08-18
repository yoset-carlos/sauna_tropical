<?php
$db = new PDO('mysql:host=localhost;dbname=sauna_tropical', 'root', '');
$stmt = $db->query("DESCRIBE tarifas");
echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC), JSON_PRETTY_PRINT);
