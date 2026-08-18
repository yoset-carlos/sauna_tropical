<?php
try {
    $pdo = new PDO('mysql:host=127.0.0.1;dbname=sauna_tropical_db', 'root', '');
    $stmt = $pdo->query('SELECT * FROM productos LIMIT 1');
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($row) {
        print_r(array_keys($row));
    } else {
        echo "Table is empty.\n";
    }
} catch (Exception $e) {
    echo $e->getMessage();
}
