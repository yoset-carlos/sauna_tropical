-- Agregar campo para productos de fines de semana
ALTER TABLE productos 
ADD COLUMN solo_fines_semana TINYINT(1) DEFAULT 0 AFTER activo;

-- Marcar los productos de fines de semana
UPDATE productos 
SET solo_fines_semana = 1 
WHERE nombre IN ('Arroz a la Cubana', 'Arroz con Huevo');
