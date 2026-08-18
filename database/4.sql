-- Inserción: siguientes 35 productos NO existentes (batch 4)
-- Fuente: Sistema_Sauna_Tropical_COMPLETO.pdf (sección 1. PRODUCTOS)
-- Reglas: COCINA => stock 0; RECEPCION => stock 15; evita duplicados por nombre.
START TRANSACTION;

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'Sauna privada 1h 30min', NULL, 'VENTA', 'RECEPCION', NULL, 35.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('Sauna privada 1h 30min'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'AGUA SAN LUIS(500ML)', NULL, 'VENTA', 'COCINA', NULL, 1.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('AGUA SAN LUIS(500ML)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'BAHIA BLOQUEADOR (90)', NULL, 'VENTA', 'RECEPCION', NULL, 2.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('BAHIA BLOQUEADOR (90)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'BONAWELL REACONDICCIONADOR', NULL, 'VENTA', 'RECEPCION', NULL, 1.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('BONAWELL REACONDICCIONADOR'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'CHICLE TROME (1UND)', NULL, 'VENTA', 'COCINA', NULL, 0.20, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('CHICLE TROME (1UND)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'CHICLE TROME (3UND)', NULL, 'VENTA', 'COCINA', NULL, 0.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('CHICLE TROME (3UND)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'CHICLES TRIDENT FRESA (8,5G)', NULL, 'VENTA', 'COCINA', NULL, 1.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('CHICLES TRIDENT FRESA (8,5G)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'CHICLES TRIDENT MORA AZUL (8,5G)', NULL, 'VENTA', 'COCINA', NULL, 1.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('CHICLES TRIDENT MORA AZUL (8,5G)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'CHOCO CREAM BAINILLA', NULL, 'VENTA', 'COCINA', NULL, 1.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('CHOCO CREAM BAINILLA'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'CONCHA DE NACAR (Jabon)', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('CONCHA DE NACAR (Jabon)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'CUADRADITO (Guantes)', NULL, 'VENTA', 'RECEPCION', NULL, 3.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('CUADRADITO (Guantes)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'FRUGO DEL VALLE (350 ml)', NULL, 'VENTA', 'RECEPCION', NULL, 1.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('FRUGO DEL VALLE (350 ml)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'GALLETA MARGARITA', NULL, 'VENTA', 'COCINA', NULL, 1.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('GALLETA MARGARITA'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'GLAX NATURAL(Jabon)', NULL, 'VENTA', 'RECEPCION', NULL, 3.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('GLAX NATURAL(Jabon)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'GLAX ALOE VERA(Jabon)', NULL, 'VENTA', 'RECEPCION', NULL, 3.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('GLAX ALOE VERA(Jabon)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'GLAX BABY(Jabon)', NULL, 'VENTA', 'RECEPCION', NULL, 3.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('GLAX BABY(Jabon)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'HENO DE PRAVIA (Grande)', NULL, 'VENTA', 'RECEPCION', NULL, 6.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('HENO DE PRAVIA (Grande)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'HENO DE PRAVIA (Pequeño)', NULL, 'VENTA', 'RECEPCION', NULL, 4.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('HENO DE PRAVIA (Pequeño)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'HIT', NULL, 'VENTA', 'RECEPCION', NULL, 7.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('HIT'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'INKA KOLA DE VIDRIO(1L)', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('INKA KOLA DE VIDRIO(1L)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'INKA KOLA(2L)', NULL, 'VENTA', 'RECEPCION', NULL, 12.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('INKA KOLA(2L)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'salchipapa', NULL, 'VENTA', 'RECEPCION', NULL, 7.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('salchipapa'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'loa normal', NULL, 'VENTA', 'RECEPCION', NULL, 0.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('loa normal'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'agua loa', NULL, 'VENTA', 'COCINA', NULL, 1.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('agua loa'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'TRAPITO PARA FROTARSE', NULL, 'VENTA', 'RECEPCION', NULL, 3.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('TRAPITO PARA FROTARSE'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'TRAPITO PARA FROTARSE (Asatex)', NULL, 'VENTA', 'RECEPCION', NULL, 3.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('TRAPITO PARA FROTARSE (Asatex)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'ensalada de FRUTA', NULL, 'VENTA', 'COCINA', NULL, 5.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('ensalada de FRUTA'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'limonada FROZEN', NULL, 'VENTA', 'COCINA', NULL, 10.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('limonada FROZEN'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'JOHNSONS(JABON)', NULL, 'VENTA', 'RECEPCION', NULL, 4.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('JOHNSONS(JABON)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'REXONA(JABON)', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('REXONA(JABON)'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'DUCHA', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('DUCHA'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SANDALIAS', NULL, 'ALQUILER', 'RECEPCION', NULL, 0.00, 2.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SANDALIAS'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'lentes', NULL, 'VENTA', 'RECEPCION', NULL, 12.00, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('lentes'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'toalla cotex', NULL, 'VENTA', 'RECEPCION', NULL, 0.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('toalla cotex'));

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'shampo bebe', NULL, 'VENTA', 'RECEPCION', NULL, 1.50, 0.00, 0.00, 15, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('shampo bebe'));

COMMIT;
