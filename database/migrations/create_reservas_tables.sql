-- FASE 3: Módulo de Reservas
-- Creación de tablas para recursos (habitaciones/jacuzzi) y reservas

CREATE TABLE IF NOT EXISTS recursos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    tipo ENUM('SAUNA_FAMILIAR', 'SAUNA_PAREJA', 'JACUZZI') NOT NULL,
    capacidad_max INT NOT NULL,
    duracion_default INT NOT NULL COMMENT 'minutos',
    precio DECIMAL(6,2) NOT NULL,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reservas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    cliente_id INT NOT NULL,
    recurso_id INT NOT NULL,
    fecha DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    duracion_minutos INT NOT NULL,
    estado ENUM('PENDIENTE', 'CONFIRMADA', 'EN_USO', 'COMPLETADA', 'CANCELADA', 'NO_SHOW') DEFAULT 'PENDIENTE',
    adelanto DECIMAL(6,2) DEFAULT 0,
    adelanto_metodo ENUM('EFECTIVO', 'YAPE', 'TRANSFERENCIA'),
    ingreso_id INT NULL,
    origen ENUM('PRESENCIAL', 'TELEFONO', 'WHATSAPP', 'WEB') DEFAULT 'PRESENCIAL',
    notas TEXT,
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id),
    FOREIGN KEY (recurso_id) REFERENCES recursos(id),
    FOREIGN KEY (ingreso_id) REFERENCES ingresos(id),
    FOREIGN KEY (created_by) REFERENCES usuarios(id),
    INDEX idx_fecha_hora (fecha, hora_inicio),
    INDEX idx_estado (estado),
    INDEX idx_recurso_fecha (recurso_id, fecha)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos iniciales de recursos
INSERT IGNORE INTO recursos (codigo, nombre, tipo, capacidad_max, duracion_default, precio, activo) VALUES
('SF-01', 'Sauna Familiar 1', 'SAUNA_FAMILIAR', 6, 90, 35.00, TRUE),
('SF-02', 'Sauna Familiar 2', 'SAUNA_FAMILIAR', 6, 90, 35.00, TRUE),
('SP-01', 'Sauna Pareja', 'SAUNA_PAREJA', 2, 90, 35.00, TRUE),
('JAC-01', 'Jacuzzi', 'JACUZZI', 4, 60, 25.00, TRUE);
