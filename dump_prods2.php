<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();

$cats = $db->query("SELECT * FROM categorias WHERE id = 3 OR nombre LIKE '%Servicio%'")->fetchAll(PDO::FETCH_ASSOC);
$prods = $db->query("SELECT * FROM productos WHERE tipo = 'SERVICIO' OR categoria_id = 3")->fetchAll(PDO::FETCH_ASSOC);

$sql = "";

foreach ($cats as $c) {
    if ($c['id'] == 3) {
        $sql .= "REPLACE INTO categorias (id, nombre, descripcion, activo) VALUES (" . $c['id'] . ", '" . addslashes($c['nombre']) . "', '" . addslashes($c['descripcion']) . "', 1);\n";
    }
}

foreach ($prods as $p) {
    $nombre = addslashes($p['nombre'] ?? '');
    $descripcion = addslashes($p['descripcion'] ?? '');
    $codigo_barras = addslashes($p['codigo_barras'] ?? '');
    $imagen = addslashes($p['imagen'] ?? '');
    $unidad = addslashes($p['unidad_medida'] ?? 'UND');
    
    $precio_compra = (float)($p['precio_compra'] ?? 0);
    $precio_venta = (float)($p['precio_venta'] ?? 0);
    $categoria_id = (int)($p['categoria_id'] ?? 3);
    $duracion_minutos = (int)($p['duracion_minutos'] ?? 0);
    $control_stock = (int)($p['control_stock'] ?? 0);
    $stock_actual = (float)($p['stock_actual'] ?? 0);
    $stock_minimo = (float)($p['stock_minimo'] ?? 0);
    $estado = (int)($p['estado'] ?? 1);
    
    $sql .= "REPLACE INTO productos (id, codigo_barras, nombre, descripcion, precio_compra, precio_venta, categoria_id, tipo, duracion_minutos, control_stock, stock_actual, stock_minimo, imagen, unidad_medida, estado) ";
    $sql .= "VALUES ({$p['id']}, '{$codigo_barras}', '{$nombre}', '{$descripcion}', {$precio_compra}, {$precio_venta}, {$categoria_id}, '{$p['tipo']}', {$duracion_minutos}, {$control_stock}, {$stock_actual}, {$stock_minimo}, '{$imagen}', '{$unidad}', {$estado});\n";
}

file_put_contents('fix_servicios.sql', $sql);
echo "SQL File generated: fix_servicios.sql\n";
