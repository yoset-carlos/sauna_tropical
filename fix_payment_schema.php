<?php
// fix_schema.php
// Script to manually add missing columns that are causing crashes

$host = '127.0.0.1';
$db   = 'sauna_tropical';
$user = 'root';
$pass = '';
$charset = 'utf8mb4';

$dsn = "mysql:host=$host;dbname=$db;charset=$charset";
$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
    $pdo = new PDO($dsn, $user, $pass, $options);
    echo "Conexión exitosa. Iniciando reparación de esquema...\n";

    // Helper function to add column safely
    function addColumn($pdo, $table, $column, $definition) {
        try {
            $pdo->exec("ALTER TABLE $table ADD COLUMN $column $definition");
            echo "Columna '$column' agregada a '$table'.\n";
        } catch (PDOException $e) {
            // Check if error is "Duplicate column name" (Code 42S21)
            if ($e->getCode() == '42S21') {
                echo "Columna '$column' ya existe en '$table'. OK.\n";
            } else {
                echo "Error agregando '$column' a '$table': " . $e->getMessage() . "\n";
            }
        }
    }

    // --- INGRESOS ---
    addColumn($pdo, 'ingresos', 'penalidad', 'DECIMAL(10,2) DEFAULT 0.00');
    addColumn($pdo, 'ingresos', 'sesion_caja_id', 'INT');
    addColumn($pdo, 'ingresos', 'metodo_pago', "ENUM('EFECTIVO', 'YAPE', 'MIXTO')");
    addColumn($pdo, 'ingresos', 'monto_efectivo', 'DECIMAL(10,2)');
    addColumn($pdo, 'ingresos', 'monto_yape', 'DECIMAL(10,2)');
    // Columnas que pueden faltar en versiones antiguas
    addColumn($pdo, 'ingresos', 'subtotal_acceso', 'DECIMAL(10,2) DEFAULT 0.00');
    addColumn($pdo, 'ingresos', 'subtotal_consumos', 'DECIMAL(10,2) DEFAULT 0.00');
    addColumn($pdo, 'ingresos', 'subtotal_servicios', 'DECIMAL(10,2) DEFAULT 0.00');
    addColumn($pdo, 'ingresos', 'descuento', 'DECIMAL(10,2) DEFAULT 0.00');
    
    // --- BOLETAS ---
    addColumn($pdo, 'boletas', 'serie', "VARCHAR(4) NOT NULL DEFAULT 'B001'");
    addColumn($pdo, 'boletas', 'numero', 'INT NOT NULL');
    addColumn($pdo, 'boletas', 'cliente_nombre', 'VARCHAR(150)');
    addColumn($pdo, 'boletas', 'cliente_dni', 'VARCHAR(20)');
    addColumn($pdo, 'boletas', 'cliente_direccion', 'VARCHAR(255)');
    addColumn($pdo, 'boletas', 'metodo_pago', "ENUM('EFECTIVO', 'YAPE', 'MIXTO') NOT NULL");
    addColumn($pdo, 'boletas', 'monto_efectivo', 'DECIMAL(10,2)');
    addColumn($pdo, 'boletas', 'monto_yape', 'DECIMAL(10,2)');
    addColumn($pdo, 'boletas', 'sesion_caja_id', 'INT');
    addColumn($pdo, 'boletas', 'usuario_id', 'INT');
    
    // --- SESIONES CAJA (for reference) ---
    // If sesion_caja table is missing, insert fails.
    try {
        $pdo->query("SELECT 1 FROM sesiones_caja LIMIT 1");
    } catch (PDOException $e) {
        echo "Tabla sesiones_caja NO ENCONTRADA. Creando...\n";
        $sql = "CREATE TABLE IF NOT EXISTS sesiones_caja (
            id INT PRIMARY KEY AUTO_INCREMENT,
            usuario_id INT NOT NULL,
            monto_inicial DECIMAL(10,2) NOT NULL,
            monto_final DECIMAL(10,2),
            estado ENUM('ABIERTA', 'CERRADA') DEFAULT 'ABIERTA',
            fecha_apertura DATETIME NOT NULL
        )";
        $pdo->exec($sql);
    }
    
    echo "Reparación completada.\n";

} catch (PDOException $e) {
    echo "Error de conexión: " . $e->getMessage() . "\n";
}
