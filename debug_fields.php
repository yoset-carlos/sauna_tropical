<?php
require 'backend/src/Utils/Database.php';
use App\Utils\Database;

try {
    $db = Database::getInstance();
    $usuario_id = 1;
    
    // 1. Session
    $stmt = $db->prepare("SELECT id, created_at, fecha_apertura FROM sesiones_caja WHERE usuario_id = ? AND estado = 'ABIERTA'");
    $stmt->execute([$usuario_id]);
    $sesion = $stmt->fetch(PDO::FETCH_ASSOC);
    echo "SESSION:\n";
    print_r($sesion);
    
    // 2. Movimientos
    $fecha = date('Y-m-d');
    $sql = "SELECT id, created_at FROM boletas WHERE DATE(created_at) = ?";
    $stmt = $db->prepare($sql);
    $stmt->execute([$fecha]);
    $movs = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo "MOVIMIENTOS (First 3):\n";
    print_r(array_slice($movs, 0, 3));

} catch (Exception $e) {
    echo "ERR: " . $e->getMessage();
}
