<?php
require 'backend/src/Utils/Database.php';
use App\Utils\Database;

try {
    $db = Database::getInstance();
    $stmt = $db->query("SELECT * FROM usuarios WHERE id = 1");
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($user) {
        echo "User 1 FOUND: " . print_r($user, true);
    } else {
        echo "User 1 NOT FOUND! This is likely the issue.\n";
        echo "Users available:\n";
        $stmt = $db->query("SELECT id, username FROM usuarios LIMIT 5");
        print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
