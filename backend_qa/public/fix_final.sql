-- 1. Asegurar que existe la columna 'reserva_id' en consumos
ALTER TABLE consumos ADD COLUMN reserva_id INT NULL AFTER ingreso_id;

-- 2. Asegurar que existe la columna 'duracion_minutos' en productos
ALTER TABLE productos ADD COLUMN duracion_minutos INT NULL AFTER stock_minimo;

-- 3. Activar la categoría "SERVICIOS" (ID 5)
UPDATE categorias_producto SET activo = 1 WHERE id = 5;

-- 4. Corregir duraciones de servicios conocidos (Ducha, Sillón) a 20 minutos
UPDATE productos SET duracion_minutos = 20 WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%';
UPDATE recursos SET duracion_default = 20 WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%' OR tipo IN ('DUCHA', 'SILLON');

-- 5. Actualizar reservas pendientes para reflejar estos cambios
UPDATE reservas SET duracion_minutos = 20, hora_fin = DATE_FORMAT(DATE_ADD(CONCAT('2000-01-01 ', hora_inicio), INTERVAL 20 MINUTE), '%H:%i:%s') 
WHERE estado = 'PENDIENTE' AND recurso_id IN (SELECT id FROM recursos WHERE tipo IN ('DUCHA', 'SILLON') OR nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%');
