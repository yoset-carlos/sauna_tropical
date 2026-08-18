<?php
try {
    require 'backend/src/Utils/Database.php';
    $db = App\Utils\Database::getInstance();
    $stmt = $db->query('SELECT id, nombre, tipo FROM recursos');
    print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
} catch(Exception $e) {
    echo $e->getMessage();
}
