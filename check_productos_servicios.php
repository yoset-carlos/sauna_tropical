<?php
$pdo = new PDO('mysql:host=localhost;dbname=sauna_tropical', 'root', '');
$stmt = $pdo->query('SELECT * FROM productos WHERE tipo = "SERVICIO"');
while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "ID: {$row['id']} | Nombre: {$row['nombre']} | Precio: {$row['precio_venta']} | Duracion: {$row['duracion_minutos']}\n";
}
