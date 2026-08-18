<?php
$pdo = new PDO('mysql:host=localhost;dbname=sauna_tropical', 'root', '');

function ensureProduct($pdo, $nombre, $precio, $duracion) {
    $stmt = $pdo->prepare("SELECT id FROM productos WHERE nombre = ?");
    $stmt->execute([$nombre]);
    $id = $stmt->fetchColumn();
    
    if (!$id) {
        $stmt = $pdo->prepare("INSERT INTO productos (nombre, tipo, precio_venta, duracion_minutos) VALUES (?, 'SERVICIO', ?, ?)");
        $stmt->execute([$nombre, $precio, $duracion]);
        $id = $pdo->lastInsertId();
        echo "Created product '$nombre' with ID $id.\n";
    } else {
        $stmt = $pdo->prepare("UPDATE productos SET precio_venta = ?, duracion_minutos = ?, tipo = 'SERVICIO' WHERE id = ?");
        $stmt->execute([$precio, $duracion, $id]);
        echo "Updated product '$nombre' (ID $id).\n";
    }
    return $id;
}

ensureProduct($pdo, "Sauna Privado (Servicio)", 35.00, 90);
ensureProduct($pdo, "Jacuzzi (Servicio)", 60.00, 60);
