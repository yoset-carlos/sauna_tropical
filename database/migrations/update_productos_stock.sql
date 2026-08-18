-- FASE 2: Módulo de Productos y Stock
-- Refinamiento de tablas para productos y gestión de stock

-- Tabla de categorías (si no existe)
CREATE TABLE IF NOT EXISTS categorias (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(50) NOT NULL UNIQUE,
    descripcion TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insertar categorías por defecto
INSERT IGNORE INTO categorias (nombre) VALUES ('BEBIDAS'), ('SNACKS'), ('ALQUILER'), ('SERVICIOS');

-- Modificar tabla productos para incluir stock
ALTER TABLE productos 
ADD COLUMN IF NOT EXISTS stock INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS stock_minimo INT DEFAULT 5,
ADD COLUMN IF NOT EXISTS imagen VARCHAR(255) NULL;

-- Tabla para historial de movimientos de stock
CREATE TABLE IF NOT EXISTS historial_stock (
    id INT PRIMARY KEY AUTO_INCREMENT,
    producto_id INT NOT NULL,
    tipo_movimiento ENUM('INGRESO', 'SALIDA', 'AJUSTE_MANUAL') NOT NULL,
    cantidad INT NOT NULL,
    stock_anterior INT NOT NULL,
    stock_actual INT NOT NULL,
    motivo VARCHAR(255),
    usuario_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (producto_id) REFERENCES productos(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
