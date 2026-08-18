<?php
try {
    require 'backend/src/Utils/Database.php';
    $db = App\Utils\Database::getInstance();
    $stmt = $db->query('SELECT DISTINCT tipo FROM recursos');
    print_r($stmt->fetchAll(PDO::FETCH_COLUMN));
} catch(Exception $e) {
    echo $e->getMessage();
}
