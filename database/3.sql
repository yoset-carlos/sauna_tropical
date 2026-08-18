-- Inserción: siguientes 35 productos NO existentes (batch 3)
-- Fuente: Sistema_Sauna_Tropical_COMPLETO.pdf (sección 1. PRODUCTOS)
START TRANSACTION;

INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'NEKO PEQUEÑO(Jabon)', NULL, 'VENTA', 'RECEPCION', NULL, 4.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('NEKO PEQUEÑO(Jabon)') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'NUTRIBELA SHAMPOO', NULL, 'VENTA', 'RECEPCION', NULL, 1.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('NUTRIBELA SHAMPOO') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'ORO', NULL, 'VENTA', 'RECEPCION', NULL, 1.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('ORO') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'PANTENE SHAMPOO', NULL, 'VENTA', 'COCINA', NULL, 1.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('PANTENE SHAMPOO') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'PETIT BEBE( Jabon)', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('PETIT BEBE( Jabon)') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'PILSEN (1Litro)', NULL, 'VENTA', 'RECEPCION', NULL, 12.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('PILSEN (1Litro)') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'PILSEN (305ml)', NULL, 'VENTA', 'RECEPCION', NULL, 6.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('PILSEN (305ml)') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'PILSEN LATA', NULL, 'VENTA', 'RECEPCION', NULL, 6.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('PILSEN LATA') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'PIQUEOS', NULL, 'VENTA', 'COCINA', NULL, 1.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('PIQUEOS') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'POND´S ACLARANT', NULL, 'VENTA', 'RECEPCION', NULL, 1.80, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('POND´S ACLARANT') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'POND´S REJUVENESS', NULL, 'VENTA', 'RECEPCION', NULL, 1.80, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('POND´S REJUVENESS') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'raspador de espalda', NULL, 'VENTA', 'RECEPCION', NULL, 10.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('raspador de espalda') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'ROSA VENUS (Jabon)', NULL, 'VENTA', 'RECEPCION', NULL, 3.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('ROSA VENUS (Jabon)') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'sal de baño (grande)', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('sal de baño (grande)') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'sal de baño (pequeño)', NULL, 'VENTA', 'RECEPCION', NULL, 3.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('sal de baño (pequeño)') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SAN LUIS (2.5 Litros)', NULL, 'VENTA', 'RECEPCION', NULL, 6.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SAN LUIS (2.5 Litros)') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SAN LUIS (500ml)', NULL, 'VENTA', 'RECEPCION', NULL, 5.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SAN LUIS (500ml)') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SAN LUIS SABOR ARANDANO (625ML)', NULL, 'VENTA', 'RECEPCION', NULL, 2.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SAN LUIS SABOR ARANDANO (625ML)') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SAN LUIS SABOR LIMON (625ML)', NULL, 'VENTA', 'RECEPCION', NULL, 2.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SAN LUIS SABOR LIMON (625ML)') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SAN LUIS SABOR MANZANA(625ML)', NULL, 'VENTA', 'RECEPCION', NULL, 2.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SAN LUIS SABOR MANZANA(625ML)') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SAN LUIS SABOR MARACUYA(625ML)', NULL, 'VENTA', 'RECEPCION', NULL, 2.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SAN LUIS SABOR MARACUYA(625ML)') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SANDALIAS MUJER', NULL, 'VENTA', 'RECEPCION', NULL, 17.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SANDALIAS MUJER') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SANDALIAS VARON', NULL, 'VENTA', 'RECEPCION', NULL, 37.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SANDALIAS VARON') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'PEINE GRANDE', NULL, 'VENTA', 'RECEPCION', NULL, 1.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('PEINE GRANDE') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SAVITAL SHAMPOO', NULL, 'VENTA', 'RECEPCION', NULL, 1.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SAVITAL SHAMPOO') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'sed de ganchos', NULL, 'VENTA', 'RECEPCION', NULL, 2.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('sed de ganchos') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SEDAL SHAMPOO', NULL, 'VENTA', 'RECEPCION', NULL, 1.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SEDAL SHAMPOO') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SOCOSANI(500)', NULL, 'VENTA', 'RECEPCION', NULL, 2.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SOCOSANI(500)') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SUBLIME GRANDE', NULL, 'VENTA', 'COCINA', NULL, 3.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SUBLIME GRANDE') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'SUBLIME PEQUEÑO', NULL, 'VENTA', 'COCINA', NULL, 2.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('SUBLIME PEQUEÑO') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'WILD APPLE', NULL, 'VENTA', 'RECEPCION', NULL, 4.00, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('WILD APPLE') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'WILD FRUID', NULL, 'VENTA', 'RECEPCION', NULL, 7.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('WILD FRUID') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'WILD ORANGE', NULL, 'VENTA', 'RECEPCION', NULL, 7.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('WILD ORANGE') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'WILD THE BEACH', NULL, 'VENTA', 'RECEPCION', NULL, 7.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 15, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('WILD THE BEACH') LIMIT 1);
INSERT INTO `productos` (`codigo`, `nombre`, `categoria_id`, `tipo`, `ubicacion`, `descripcion`, `precio_venta`, `precio_alquiler`, `costo`, `stock_actual`, `stock_minimo`, `duracion_minutos`, `activo`, `created_at`, `updated_at`, `stock`, `unidad_medida`, `imagen`)
SELECT NULL, 'ZOTE (Jabon)', NULL, 'VENTA', 'COCINA', NULL, 3.50, 0.00, 0.00, 0, 0, 0, 1, NOW(), NOW(), 0, 'UND', NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` p WHERE LOWER(p.`nombre`) = LOWER('ZOTE (Jabon)') LIMIT 1);

COMMIT;
