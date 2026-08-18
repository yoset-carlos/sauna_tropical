-- Inserción: siguientes 35 productos NO existentes (batch 6)
-- Fuente: Sistema_Sauna_Tropical_COMPLETO.pdf (sección 1. PRODUCTOS)
-- Reglas: COCINA => stock 0; RECEPCION => stock 15; evita duplicados por nombre.
START TRANSACTION;

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'HS cafe', NULL, 'VENTA', 'COCINA', NULL, 1.50, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('HS cafe'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SANDALIAS NIÑO', NULL, 'ALQUILER', 'RECEPCION', NULL, 0.00, 1.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SANDALIAS NIÑO'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'CHALECO', NULL, 'VENTA', 'RECEPCION', NULL, 18.00, 5.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('CHALECO'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'PICARAS GALLETA', NULL, 'VENTA', 'COCINA', NULL, 1.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('PICARAS GALLETA'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'peine amarillo (grande)', NULL, 'VENTA', 'RECEPCION', NULL, 2.50, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('peine amarillo (grande)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'sauna PRIVADO (UNA SOLA PERSONA )', NULL, 'VENTA', 'RECEPCION', NULL, 20.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('sauna PRIVADO (UNA SOLA PERSONA )'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'RASURADOR MASIER', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('RASURADOR MASIER'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'INCA COLA 1/2 L', NULL, 'VENTA', 'COCINA', NULL, 4.50, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('INCA COLA 1/2 L'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SAN LUIS(1L)', NULL, 'VENTA', 'COCINA', NULL, 3.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SAN LUIS(1L)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SANDALIA VENTA NIÑOS', NULL, 'VENTA', 'RECEPCION', NULL, 16.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SANDALIA VENTA NIÑOS'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'PAÑO PARA CARA', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('PAÑO PARA CARA'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'FURY ENERGISANTE', NULL, 'VENTA', 'COCINA', NULL, 2.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('FURY ENERGISANTE'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'GENERADE 500ml', NULL, 'VENTA', 'RECEPCION', NULL, 3.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('GENERADE 500ml'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'POWER 600ml', NULL, 'VENTA', 'RECEPCION', NULL, 3.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('POWER 600ml'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'ELECTROLIGHT 475ml', NULL, 'VENTA', 'RECEPCION', NULL, 3.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('ELECTROLIGHT 475ml'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'ropa de baño niña', NULL, 'ALQUILER', 'RECEPCION', NULL, 0.00, 3.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('ropa de baño niña'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'pulp forti 145ml', NULL, 'VENTA', 'RECEPCION', NULL, 0.80, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('pulp forti 145ml'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'inka kola 1L', NULL, 'VENTA', 'COCINA', NULL, 5.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('inka kola 1L'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'interior niño', NULL, 'VENTA', 'RECEPCION', NULL, 2.50, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('interior niño'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, '', NULL, 'SERVICIO', 'RECEPCION', NULL, 35.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER(''));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'FLOTADOR LARGO', NULL, 'ALQUILER', 'RECEPCION', NULL, 0.00, 2.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('FLOTADOR LARGO'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'inca cola [MEDIO LITRO GIGANTE]', NULL, 'VENTA', 'COCINA', NULL, 4.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('inca cola [MEDIO LITRO GIGANTE]'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'sandalia promocion adulto', NULL, 'VENTA', 'RECEPCION', NULL, 15.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('sandalia promocion adulto'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'chaleco alquiler', NULL, 'ALQUILER', 'RECEPCION', NULL, 0.00, 5.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('chaleco alquiler'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'pelota de piscina', NULL, 'VENTA', 'RECEPCION', NULL, 12.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('pelota de piscina'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'inca kola GORDITA', NULL, 'VENTA', 'COCINA', NULL, 4.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('inca kola GORDITA'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'agua de cebada', NULL, 'VENTA', 'COCINA', NULL, 8.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('agua de cebada'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'FLOTADOR ALQUILER', NULL, 'ALQUILER', 'RECEPCION', NULL, 0.00, 3.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('FLOTADOR ALQUILER'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'jabon bebe', NULL, 'VENTA', 'RECEPCION', NULL, 4.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('jabon bebe'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'jacuzzy familiar (niñ@)', NULL, 'VENTA', 'RECEPCION', NULL, 65.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('jacuzzy familiar (niñ@)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'andrews verde', NULL, 'VENTA', 'RECEPCION', NULL, 1.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('andrews verde'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'frozen 1/2', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('frozen 1/2'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'DULCES MIXTOS X3', NULL, 'VENTA', 'RECEPCION', NULL, 0.50, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('DULCES MIXTOS X3'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'jugo de piña 1/2', NULL, 'VENTA', 'COCINA', NULL, 5.00, 0.00, 0.00, 0, 3, NULL, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('jugo de piña 1/2'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'DUCHA NIÑOS', NULL, 'VENTA', 'RECEPCION', NULL, 4.00, 0.00, 0.00, 15, 3, NULL, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('DUCHA NIÑOS'));

COMMIT;
