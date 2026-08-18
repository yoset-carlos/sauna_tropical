<?php
$pdo = new PDO('mysql:host=localhost;dbname=sauna_tropical', 'root', '');

// Update Sauna Privado (Familiar/Pareja)
$count1 = $pdo->exec("UPDATE recursos SET precio = 35.00, duracion_default = 90 WHERE tipo IN ('SAUNA_FAMILIAR', 'SAUNA_PAREJA')");
echo "Updated $count1 sauna resources.\n";

// Update Jacuzzi
$count2 = $pdo->exec("UPDATE recursos SET precio = 60.00, duracion_default = 60 WHERE tipo = 'JACUZZI'");
echo "Updated $count2 jacuzzi resources.\n";
