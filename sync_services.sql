-- 1. Crear/Actualizar la categoría SERVICIOS (Asegurando que sea visible en Recepción)
REPLACE INTO categorias (id, nombre, ubicacion, activo, descripcion) 
VALUES (4, 'SERVICIOS', 'RECEPCION', 1, 'Servicios del establecimiento (Sauna, Jacuzzi, Masajes, etc.)');

-- 2. Insertar/Actualizar los servicios solicitados
-- Sillón Masajeador (1 Persona)
REPLACE INTO productos (id, codigo, nombre, categoria_id, tipo, ubicacion, precio_venta, precio_alquiler, costo, stock_actual, stock_minimo, duracion_minutos, activo, solo_fines_semana, unidad_medida)
VALUES (400, 'SIL-001', 'Sillón Masajeador (1 Persona)', 4, 'SERVICIO', 'RECEPCION', 8.00, 0, 0, 0, 0, 20, 1, 0, 'UND');

-- Sillón Masajeador (2 Personas)
REPLACE INTO productos (id, codigo, nombre, categoria_id, tipo, ubicacion, precio_venta, precio_alquiler, costo, stock_actual, stock_minimo, duracion_minutos, activo, solo_fines_semana, unidad_medida)
VALUES (531, 'SIL-002', 'Sillón Masajeador (2 Personas)', 4, 'SERVICIO', 'RECEPCION', 15.00, 0, 0, 0, 0, 20, 1, 0, 'UND');

-- Sauna Privado
REPLACE INTO productos (id, codigo, nombre, categoria_id, tipo, ubicacion, precio_venta, precio_alquiler, costo, stock_actual, stock_minimo, duracion_minutos, activo, solo_fines_semana, unidad_medida)
VALUES (25, 'SAU-001', 'Sauna Privado (Servicio)', 4, 'SERVICIO', 'RECEPCION', 35.00, 0, 0, 0, 0, 90, 1, 0, 'UND');

-- Jacuzzi
REPLACE INTO productos (id, codigo, nombre, categoria_id, tipo, ubicacion, precio_venta, precio_alquiler, costo, stock_actual, stock_minimo, duracion_minutos, activo, solo_fines_semana, unidad_medida)
VALUES (26, 'JAC-001', 'Jacuzzi (Servicio)', 4, 'SERVICIO', 'RECEPCION', 60.00, 0, 0, 0, 0, 60, 1, 0, 'UND');

-- Ducha
REPLACE INTO productos (id, codigo, nombre, categoria_id, tipo, ubicacion, precio_venta, precio_alquiler, costo, stock_actual, stock_minimo, duracion_minutos, activo, solo_fines_semana, unidad_medida)
VALUES (57, 'DUC-001', 'Ducha', 4, 'SERVICIO', 'RECEPCION', 5.00, 0, 0, 0, 0, 20, 1, 0, 'UND');

-- 3. Limpieza de IDs antiguos o mal categorizados si los hubiera (Opcional pero recomendado para consistencia)
-- Si el ID 400 antes estaba en categoría 5 (Frutas), ahora está en 4 (Servicios).
