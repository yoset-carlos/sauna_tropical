<?php
// migrate_products.php

// 1. Database Configuration
$db_host = '127.0.0.1';
$db_user = 'root';
$db_pass = '';
$db_dest = 'sauna_tropical';
$db_source = 'sauna_tropical_db';

try {
    // 2. Connect to Source (sauna_tropical_db)
    $source = new PDO("mysql:host=$db_host;dbname=$db_source;charset=utf8mb4", $db_user, $db_pass);
    $source->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "Connected to source ($db_source)\n";

    // 3. Connect to Destination (sauna_tropical)
    $dest = new PDO("mysql:host=$db_host;dbname=$db_dest;charset=utf8mb4", $db_user, $db_pass);
    $dest->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "Connected to destination ($db_dest)\n";

    // 4. Create a Category for migrated products if it doesn't exist
    $catStmt = $dest->prepare("SELECT id FROM categorias WHERE nombre = ?");
    $catStmt->execute(['Productos Importados']);
    $catId = $catStmt->fetchColumn();

    if (!$catId) {
        $insertCat = $dest->prepare("INSERT INTO categorias (nombre, ubicacion) VALUES (?, ?)");
        $insertCat->execute(['Productos Importados', 'RECEPCION']);
        $catId = $dest->lastInsertId();
        echo "Created category 'Productos Importados' (ID: $catId)\n";
    } else {
        echo "Using existing category 'Productos Importados' (ID: $catId)\n";
    }

    // 5. Fetch ALL products from source
    $allProducts = $source->query("SELECT * FROM productos")->fetchAll(PDO::FETCH_ASSOC);
    echo "Found " . count($allProducts) . " products in source.\n";

    // 6. Insert into destination
    $count = 0;
    foreach ($allProducts as $p) {
        // Check if exists by name
        $check = $dest->prepare("SELECT id FROM productos WHERE nombre = ?");
        $check->execute([$p['nombre']]);
        if ($check->rowCount() > 0) {
            echo "Skipping existing: {$p['nombre']}\n";
            continue;
        }

        // Map data
        $nombre = $p['nombre'];
        $precio = $p['precio_venta'] ?? 0;
        // Handle stock columns safely
        $stockVenta = isset($p['stock_venta']) ? $p['stock_venta'] : 0;
        $stockAlquiler = isset($p['stock_alquiler']) ? $p['stock_alquiler'] : 0;
        $stock = $stockVenta + $stockAlquiler;
        
        $tipoDest = 'VENTA'; // Default to VENTA as PRODUCTO is not valid
        $tipoSource = isset($p['tipo']) ? $p['tipo'] : '';
        if ($tipoSource === 'SERVICIO') $tipoDest = 'SERVICIO';
        if ($tipoSource === 'ALQUILER') $tipoDest = 'ALQUILER';

        $stmt = $dest->prepare("INSERT INTO productos (
            categoria_id, nombre, precio_venta, costo, stock, stock_minimo, codigo, tipo, ubicacion, unidad_medida, activo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");

        try {
            $stmt->execute([
                $catId,
                $nombre,
                $precio,
                0, // Costo unknown
                $stock,
                5, // Stock minimo
                strtoupper(substr($nombre, 0, 3)) . rand(100, 999) . rand(10,99),
                $tipoDest,
                'RECEPCION',
                'UND',
                1 // ACTIVO
            ]);
            $count++;
            echo "Imported: $nombre\n";
        } catch (Exception $e) {
            echo "Failed to import $nombre: " . $e->getMessage() . "\n";
        }
    }

    echo "Migration complete. Imported $count new products.\n";

} catch (Exception $e) {
    echo "Fatal Error: " . $e->getMessage() . "\n";
}
