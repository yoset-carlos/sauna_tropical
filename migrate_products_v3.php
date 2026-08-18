<?php
// migrate_products_v3.php

$db_host = '127.0.0.1';
$db_user = 'root';
$db_pass = '';
$db_dest = 'sauna_tropical';
$db_source = 'sauna_tropical_db'; // Source with 115 products

try {
    // 1. Connect
    $source = new PDO("mysql:host=$db_host;dbname=$db_source;charset=utf8mb4", $db_user, $db_pass);
    $source->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    $dest = new PDO("mysql:host=$db_host;dbname=$db_dest;charset=utf8mb4", $db_user, $db_pass);
    $dest->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "Connected DBs.\n";

    // 2. Fetch Source Products
    $stmt = $source->query("SELECT * FROM productos");
    $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo "Source products count: " . count($products) . "\n";

    // 3. Ensure Category
    $catName = 'Productos Migrados';
    $stmt = $dest->prepare("SELECT id FROM categorias_producto WHERE nombre = ?");
    $stmt->execute([$catName]);
    $catId = $stmt->fetchColumn();

    if (!$catId) {
        $stmt = $dest->prepare("INSERT INTO categorias_producto (nombre, ubicacion) VALUES (?, ?)");
        $stmt->execute([$catName, 'RECEPCION']);
        $catId = $dest->lastInsertId();
        echo "Created category ID: $catId\n";
    } else {
        echo "Using category ID: $catId\n";
    }

    // 4. Batch Insert
    $inserted = 0;
    foreach ($products as $p) {
        $name = $p['nombre'];
        
        // Skip if exists
        $check = $dest->prepare("SELECT id FROM productos WHERE nombre = ?");
        $check->execute([$name]);
        if ($check->fetch()) {
            // echo "Skipping $name (exists)\n";
            continue; 
        }

        // Map Fields
        $price = $p['precio_venta'] ?? 0;
        $stock = ($p['stock_venta'] ?? 0) + ($p['stock_alquiler'] ?? 0);
        $tipo = 'VENTA';
        if (($p['tipo'] ?? '') === 'SERVICIO') $tipo = 'SERVICIO';
        
        // Generate Code: 3 chars of name + source ID to ensure unique
        $code = strtoupper(substr(preg_replace('/[^a-zA-Z0-9]/', '', $name), 0, 3)) . '-' . $p['id'];

        $sql = "INSERT INTO productos (
            categoria_id, nombre, precio_venta, costo, stock, stock_current, codigo, tipo, ubicacion, unidad_medida, activo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        
        // Wait! 'stock_current' or 'stock_actual'?
        // Schema said 'stock_actual'.
        // Let's check schema carefully from file I saved.
        // File says: 'stock_actual'.
        
        $sql = "INSERT INTO productos (
            categoria_id, nombre, precio_venta, costo, stock, stock_actual, codigo, tipo, ubicacion, unidad_medida, activo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

        try {
            $insert = $dest->prepare($sql);
            $insert->execute([
                $catId,
                $name,
                $price,
                0, // costo
                $stock, // stock (limit?)
                $stock, // stock_actual (current qty)
                $code,
                $tipo,
                'RECEPCION',
                'UND',
                1
            ]);
            $inserted++;
            // echo "Inserted $name\n";
        } catch (Exception $e) {
            echo "Error inserting $name: " . $e->getMessage() . "\n";
        }
    }

    echo "Migration Done. Inserted: $inserted\n";

} catch (Exception $e) {
    echo "Fatal Error: " . $e->getMessage() . "\n";
}
