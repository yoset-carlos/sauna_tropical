-- ============================================================================
-- SCRIPT DE ACTUALIZACIÓN BASE DE DATOS - SAUNA TROPICAL (VERSIÓN 2.1)
-- Copia y pega esto en la pestaña SQL de tu phpMyAdmin en el HOSTING
-- ============================================================================

-- 1. Crear tabla falta solicitudes_ajustes
CREATE TABLE IF NOT EXISTS solicitudes_ajustes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ingreso_id INT,
    solicitante_id INT NOT NULL,
    motivo TEXT NOT NULL,
    monto DECIMAL(10,2) DEFAULT 0.00,
    tipo ENUM('ingreso', 'salida') DEFAULT 'salida',
    estado ENUM('PENDIENTE', 'APROBADA', 'RECHAZADA') DEFAULT 'PENDIENTE',
    resuelto_por INT,
    resuelto_at DATETIME,
    motivo_rechazo TEXT,
    vista_por_solicitante BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (ingreso_id) REFERENCES ingresos(id) ON DELETE SET NULL,
    FOREIGN KEY (solicitante_id) REFERENCES usuarios(id),
    FOREIGN KEY (resuelto_por) REFERENCES usuarios(id),
    INDEX idx_estado (estado),
    INDEX idx_solicitante (solicitante_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- 2. Corregir nombre de columna stock
-- El sistema espera 'stock' pero la base de datos tenía 'stock_actual'
DROP PROCEDURE IF EXISTS RenameStockColumn;
DELIMITER //
CREATE PROCEDURE RenameStockColumn()
BEGIN
    IF EXISTS (
        SELECT * FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_NAME = 'productos' AND COLUMN_NAME = 'stock_actual' AND TABLE_SCHEMA = DATABASE()
    ) THEN
        ALTER TABLE productos CHANGE COLUMN stock_actual stock INT DEFAULT 0;
    END IF;
END//
DELIMITER ;
CALL RenameStockColumn();
DROP PROCEDURE RenameStockColumn;


-- 3. Agregar columna ubicacion a productos (si no existe)
DROP PROCEDURE IF EXISTS AddUbicacionColumn;
DELIMITER //
CREATE PROCEDURE AddUbicacionColumn()
BEGIN
    IF NOT EXISTS (
        SELECT * FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_NAME = 'productos' AND COLUMN_NAME = 'ubicacion' AND TABLE_SCHEMA = DATABASE()
    ) THEN
        ALTER TABLE productos ADD COLUMN ubicacion ENUM('RECEPCION', 'COCINA') DEFAULT 'RECEPCION' AFTER stock_minimo;
    END IF;
END//
DELIMITER ;
CALL AddUbicacionColumn();
DROP PROCEDURE AddUbicacionColumn;


-- Confirmación visual
SELECT "Base de datos actualizada correctamente (Tabla solicitudes_ajustes + Columna stock + Columna ubicacion)" as Mensaje;
