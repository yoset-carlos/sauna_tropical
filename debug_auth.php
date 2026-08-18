<?php
require 'backend/src/Utils/Database.php';
$db = \App\Utils\Database::getInstance();

echo "ROLES:\n";
$stmt = $db->query("SELECT * FROM roles");
$roles = $stmt->fetchAll(PDO::FETCH_ASSOC);
file_put_contents('debug_roles.json', json_encode($roles, JSON_PRETTY_PRINT));

echo "USUARIOS (Primeros 10):\n";
$stmt = $db->query("SELECT u.id, u.usuario, u.rol_id, r.nombre as rol_nombre FROM usuarios u LEFT JOIN roles r ON u.rol_id = r.id LIMIT 10");
$usuarios = $stmt->fetchAll(PDO::FETCH_ASSOC);
file_put_contents('debug_usuarios.json', json_encode($usuarios, JSON_PRETTY_PRINT));

echo "Done\n";
