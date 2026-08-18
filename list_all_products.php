<?php
$pdo = new PDO('mysql:host=localhost;dbname=sauna_tropical', 'root', '');
$stmt = $pdo->query('SELECT id, nombre, tipo, precio_venta, precio_alquiler, duracion_minutos FROM productos');
while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo "ID: {$row['id']} | Nombre: {$row['nombre']} | Tipo: {$row['tipo']} | Venta: {$row['precio_venta']} | Alquiler: {$row['precio_alquiler']} | Mins: {$row['duracion_minutos']}\n";
}
