-- Inserción: siguientes 35 productos NO existentes (batch 5)
-- Fuente: Sistema_Sauna_Tropical_COMPLETO.pdf (sección 1. PRODUCTOS)
-- Reglas: COCINA => stock 0; RECEPCION => stock 15; evita duplicados por nombre.
START TRANSACTION;

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'bikini', NULL, 'ALQUILER', 'RECEPCION', NULL, 0.00, 5.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('bikini'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'AFEITADOR', NULL, 'VENTA', 'RECEPCION', NULL, 2.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('AFEITADOR'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'TOALLITAS NOSOTRAS', NULL, 'VENTA', 'RECEPCION', NULL, 0.50, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('TOALLITAS NOSOTRAS'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'DOVE (Jabon)', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('DOVE (Jabon)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'chocolate', NULL, 'VENTA', 'COCINA', NULL, 2.50, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('chocolate'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'HAMBURGUESA', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('HAMBURGUESA'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'Cerveza (CUSQUEÑA)620ML', NULL, 'VENTA', 'COCINA', NULL, 8.50, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('Cerveza (CUSQUEÑA)620ML'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'Cerveza(pilsen) 1L', NULL, 'VENTA', 'COCINA', NULL, 12.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('Cerveza(pilsen) 1L'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'HS GRANDE', NULL, 'VENTA', 'RECEPCION', NULL, 1.50, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('HS GRANDE'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'helado', NULL, 'VENTA', 'RECEPCION', NULL, 6.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('helado'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'helado especial', NULL, 'VENTA', 'RECEPCION', NULL, 9.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('helado especial'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'prestobarba GILLETE', NULL, 'VENTA', 'RECEPCION', NULL, 4.50, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('prestobarba GILLETE'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'crema PONS', NULL, 'VENTA', 'RECEPCION', NULL, 1.80, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('crema PONS'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'COLET', NULL, 'VENTA', 'RECEPCION', NULL, 0.50, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('COLET'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SANDALIA VENTA DAMA (PROMOCION)', NULL, 'VENTA', 'RECEPCION', NULL, 12.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SANDALIA VENTA DAMA (PROMOCION)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'papel suave', NULL, 'VENTA', 'RECEPCION', NULL, 1.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('papel suave'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'arroz a la cubana', NULL, 'VENTA', 'RECEPCION', NULL, 7.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('arroz a la cubana'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'jugo de piña', NULL, 'VENTA', 'COCINA', NULL, 10.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('jugo de piña'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'PRESTOBARBA SHIK', NULL, 'VENTA', 'RECEPCION', NULL, 2.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('PRESTOBARBA SHIK'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'miel vaso', NULL, 'VENTA', 'RECEPCION', NULL, 2.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('miel vaso'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'huevo (adicional)', NULL, 'VENTA', 'RECEPCION', NULL, 2.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('huevo (adicional)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'masaje', NULL, 'VENTA', 'RECEPCION', NULL, 15.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('masaje'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'sauna niño adicional (privado)', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('sauna niño adicional (privado)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'taper', NULL, 'VENTA', 'RECEPCION', NULL, 1.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('taper'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'mate (te, cafe)', NULL, 'VENTA', 'COCINA', NULL, 2.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('mate (te, cafe)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'cerveza TRIGO CUSQUEÑA (620ML)', NULL, 'VENTA', 'COCINA', NULL, 8.50, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('cerveza TRIGO CUSQUEÑA (620ML)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'jugo de papaya', NULL, 'VENTA', 'COCINA', NULL, 12.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('jugo de papaya'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, '1/2 limonada', NULL, 'VENTA', 'COCINA', NULL, 4.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('1/2 limonada'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'flotador', NULL, 'VENTA', 'RECEPCION', NULL, 15.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('flotador'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'sublime galleta', NULL, 'VENTA', 'COCINA', NULL, 1.50, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('sublime galleta'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'EXFOLIANTE( rostro)', NULL, 'VENTA', 'RECEPCION', NULL, 3.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('EXFOLIANTE( rostro)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'fanta 500ml', NULL, 'VENTA', 'COCINA', NULL, 3.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('fanta 500ml'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'jabon protex GRANDE', NULL, 'VENTA', 'RECEPCION', NULL, 6.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('jabon protex GRANDE'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'GALLETA CASINO', NULL, 'VENTA', 'COCINA', NULL, 1.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('GALLETA CASINO'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'VASO de yogurth', NULL, 'VENTA', 'COCINA', NULL, 5.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('VASO de yogurth'));

COMMIT;
