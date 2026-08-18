<?php
require __DIR__ . '/../src/Utils/Database.php';
require __DIR__ . '/../src/Utils/Response.php';

use App\Utils\Database;

try {
    $db = Database::getInstance();
    $sql = "UPDATE categorias_producto SET activo = 1 WHERE id = 5";
    $stmt = $db->prepare($sql);
    $stmt->execute();
    
    echo "Rows affected: " . $stmt->rowCount() . "<br>";
    echo "Error Info: ";
    print_r($stmt->errorInfo());
    
    // Check current state
    $stmt2 = $db->query("SELECT * FROM categorias_producto WHERE id = 5");
    $cat = $stmt2->fetch(PDO::FETCH_ASSOC);
    echo "<br>Current State: <pre>";
    print_r($cat);
    echo "</pre>";

} catch (Exception $e) {
    echo "Exception: " . $e->getMessage();
}
