-- Migración para agregar campos de pérdidas a boletas
-- Ejecutar en MySQL/MariaDB

USE sauna_tropical;

-- Agregar columnas para registrar las pérdidas
ALTER TABLE boletas 
ADD COLUMN cargo_perdida DECIMAL(10,2) DEFAULT 0.00 AFTER descuento,
ADD COLUMN detalle_perdidas JSON DEFAULT NULL AFTER cargo_perdida;

-- El campo detalle_perdidas guardará un JSON con formato:
-- [
--   {"tipo": "LLAVE", "cantidad": 1, "precio_unitario": 10.00, "total": 10.00},
--   {"tipo": "ALQUILER", "nombre": "Toalla", "cantidad": 1, "precio_unitario": 15.00, "total": 15.00}
-- ]
