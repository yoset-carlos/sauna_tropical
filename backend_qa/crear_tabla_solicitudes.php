<?php
require_once __DIR__ . '/vendor/autoload.php';

use Dotenv\Dotenv;

$dotenv = Dotenv::createImmutable(__DIR__);
$dotenv->load();

$host = $_ENV['DB_HOST'] ?? '127.0.0.1';
$db = $_ENV['DB_DATABASE'] ?? 'tropical';
$user = $_ENV['DB_USERNAME'] ?? 'root';
$pass = $_ENV['DB_PASSWORD'] ?? '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $sql = "CREATE TABLE IF NOT EXISTS `solicitudes_ajuste` (
      `id` int(11) NOT NULL AUTO_INCREMENT,
      `ingreso_id` int(11) DEFAULT NULL,
      `solicitante_id` int(11) DEFAULT NULL,
      `usuario_id` int(11) NOT NULL DEFAULT '1',
      `motivo` text NOT NULL,
      `monto` decimal(10,2) DEFAULT '0.00',
      `tipo` enum('ingreso','salida') DEFAULT 'salida',
      `estado` enum('PENDIENTE','APROBADA','RECHAZADA','COMPLETADA') DEFAULT 'PENDIENTE',
      `resuelto_por` int(11) DEFAULT NULL,
      `resuelto_at` timestamp NULL DEFAULT NULL,
      `motivo_rechazo` text,
      `vista_por_solicitante` tinyint(1) DEFAULT '0',
      `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
      `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (`id`),
      KEY `ingreso_id` (`ingreso_id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;";

    $pdo->exec($sql);
    echo "Tabla 'solicitudes_ajuste' creada exitosamente en la base de datos '$db'.\n";

} catch (PDOException $e) {
    die("Error al crear tabla: " . $e->getMessage() . "\n");
}
