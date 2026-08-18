-- FASE 1: Sistema de Caja Completo
-- Tablas para gestión de sesiones de caja y egresos

-- Tabla de sesiones de caja
CREATE TABLE IF NOT EXISTS sesiones_caja (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    monto_inicial DECIMAL(8,2) NOT NULL,
    monto_final DECIMAL(8,2) NULL,
    diferencia DECIMAL(8,2) NULL,
    estado ENUM('ABIERTA', 'CERRADA') DEFAULT 'ABIERTA',
    fecha_apertura TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_cierre TIMESTAMP NULL,
    notas_apertura TEXT,
    notas_cierre TEXT,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    INDEX idx_usuario_estado (usuario_id, estado),
    INDEX idx_fecha_apertura (fecha_apertura),
    INDEX idx_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de egresos de caja
CREATE TABLE IF NOT EXISTS egresos_caja (
    id INT PRIMARY KEY AUTO_INCREMENT,
    sesion_caja_id INT NOT NULL,
    concepto VARCHAR(200) NOT NULL,
    monto DECIMAL(8,2) NOT NULL,
    categoria ENUM('COMPRAS', 'SERVICIOS', 'SUELDOS', 'MANTENIMIENTO', 'OTROS') DEFAULT 'OTROS',
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by INT NOT NULL,
    FOREIGN KEY (sesion_caja_id) REFERENCES sesiones_caja(id),
    FOREIGN KEY (created_by) REFERENCES usuarios(id),
    INDEX idx_sesion (sesion_caja_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Agregar campo sesion_caja_id a tabla ingresos si no existe
ALTER TABLE ingresos 
ADD COLUMN IF NOT EXISTS sesion_caja_id INT NULL,
ADD FOREIGN KEY IF NOT EXISTS fk_ingresos_sesion (sesion_caja_id) REFERENCES sesiones_caja(id);

-- Agregar campo sesion_caja_id a tabla boletas si no existe  
ALTER TABLE boletas
ADD COLUMN IF NOT EXISTS sesion_caja_id INT NULL,
ADD FOREIGN KEY IF NOT EXISTS fk_boletas_sesion (sesion_caja_id) REFERENCES sesiones_caja(id);
