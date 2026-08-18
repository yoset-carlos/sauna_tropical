-- Inserción: siguientes 35 productos NO existentes (batch 2)
-- Fuente: Sistema_Sauna_Tropical_COMPLETO.pdf (sección 1. PRODUCTOS)
START TRANSACTION;

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'DORITOS FLAMAS', NULL, 'VENTA', 'COCINA', NULL, 1.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('DORITOS FLAMAS') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'DORITOS MEGA QUESO', NULL, 'VENTA', 'COCINA', NULL, 1.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('DORITOS MEGA QUESO') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'ETIQUET', NULL, 'VENTA', 'RECEPCION', NULL, 3.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('ETIQUET') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'FLOTADOR DE ÑIÑO', NULL, 'VENTA', 'RECEPCION', NULL, 18.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('FLOTADOR DE ÑIÑO') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'FRUGO DEL VALLE', NULL, 'VENTA', 'COCINA', NULL, 1.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('FRUGO DEL VALLE') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, '(350 ml) GALLETA MARGARITA', NULL, 'VENTA', 'COCINA', NULL, 1.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('(350 ml) GALLETA MARGARITA') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'GALLETA SODA', NULL, 'VENTA', 'COCINA', NULL, 1.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('GALLETA SODA') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'GLAX AVENA(Jabon)', NULL, 'VENTA', 'COCINA', NULL, 3.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('GLAX AVENA(Jabon)') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'GLAX FLORAL(Jabon)', NULL, 'VENTA', 'RECEPCION', NULL, 3.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('GLAX FLORAL(Jabon)') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'GLAX', NULL, 'VENTA', 'RECEPCION', NULL, 3.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('GLAX') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'NATURAL(Jabon) GLAX ALOE', NULL, 'VENTA', 'RECEPCION', NULL, 3.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('NATURAL(Jabon) GLAX ALOE') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'VERA(Jabon) GLAX BABY(Jabon)', NULL, 'VENTA', 'RECEPCION', NULL, 3.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('VERA(Jabon) GLAX BABY(Jabon)') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'gorro de natacion', NULL, 'VENTA', 'RECEPCION', NULL, 12.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('gorro de natacion') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'HS PEQUEÑO', NULL, 'VENTA', 'RECEPCION', NULL, 1.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('HS PEQUEÑO') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'HENO DE PRAVIA', NULL, 'VENTA', 'RECEPCION', NULL, 6.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('HENO DE PRAVIA') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, '(Grande) HENO DE PRAVIA', NULL, 'VENTA', 'RECEPCION', NULL, 4.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('(Grande) HENO DE PRAVIA') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, '(Pequeño) HIT', NULL, 'VENTA', 'RECEPCION', NULL, 7.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('(Pequeño) HIT') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'INCA KOLA (600ML)', NULL, 'VENTA', 'COCINA', NULL, 3.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('INCA KOLA (600ML)') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'INKA KOLA DE', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('INKA KOLA DE') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'VIDRIO(1L) INKA KOLA(2L)', NULL, 'VENTA', 'RECEPCION', NULL, 12.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('VIDRIO(1L) INKA KOLA(2L)') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'INTERIOR', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('INTERIOR') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'INTERIOR NIÑOS', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('INTERIOR NIÑOS') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'JABON PERSONAL', NULL, 'VENTA', 'RECEPCION', NULL, 1.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('JABON PERSONAL') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'JOMSOM SHAMPOO', NULL, 'VENTA', 'RECEPCION', NULL, 1.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('JOMSOM SHAMPOO') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'KR (350 ml.)', NULL, 'VENTA', 'RECEPCION', NULL, 1.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('KR (350 ml.)') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'KR NARANJA(350ML)', NULL, 'VENTA', 'RECEPCION', NULL, 1.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('KR NARANJA(350ML)') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'KR SABOR LIMON', NULL, 'VENTA', 'COCINA', NULL, 1.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('KR SABOR LIMON') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'LOA CON GAS(625ML)', NULL, 'VENTA', 'RECEPCION', NULL, 1.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('LOA CON GAS(625ML)') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'LOA DE MEZA(625ML)', NULL, 'VENTA', 'RECEPCION', NULL, 1.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('LOA DE MEZA(625ML)') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'LOA LIMON(625ML)', NULL, 'VENTA', 'COCINA', NULL, 1.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('LOA LIMON(625ML)') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'LOA MANZANA', NULL, 'VENTA', 'COCINA', NULL, 1.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('LOA MANZANA') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'LOA PIÑA', NULL, 'VENTA', 'COCINA', NULL, 1.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('LOA PIÑA') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'MANITO(Guantes)', NULL, 'VENTA', 'COCINA', NULL, 2.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('MANITO(Guantes)') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'MANOPLA(Guantes)', NULL, 'VENTA', 'RECEPCION', NULL, 3.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('MANOPLA(Guantes)') LIMIT 1);

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'MEDIAS', NULL, 'VENTA', 'RECEPCION', NULL, 3.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('MEDIAS') LIMIT 1);

COMMIT;
