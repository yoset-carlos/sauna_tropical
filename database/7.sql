-- Script generado automáticamente: siguientes 35 productos del PDF que NO existen (batch 7)
-- Reglas: stock=15 para RECEPCION; stock=0 para COCINA (comida/bebida)
START TRANSACTION;

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'GLAX ALOE',NULL,'VENTA','RECEPCION','',3.50,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('GLAX ALOE'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'NEKO',NULL,'VENTA','RECEPCION','',4.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('NEKO'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'SAN LUIS SABOR',NULL,'VENTA','RECEPCION','',2.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('SAN LUIS SABOR'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'TRAPITO PARA',NULL,'VENTA','RECEPCION','',3.50,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('TRAPITO PARA'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'Cerveza',NULL,'VENTA','COCINA','',8.50,0.00,0.00,0,3,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('Cerveza'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'SANDALIA VENTA',NULL,'VENTA','RECEPCION','',12.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('SANDALIA VENTA'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'sauna niño adicional',NULL,'VENTA','RECEPCION','',5.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('sauna niño adicional'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'cerveza TRIGO',NULL,'VENTA','COCINA','',8.50,0.00,0.00,0,3,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('cerveza TRIGO'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'peine amarillo',NULL,'VENTA','RECEPCION','',2.50,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('peine amarillo'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'sauna PRIVADO (UNA',NULL,'VENTA','RECEPCION','',20.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('sauna PRIVADO (UNA'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'SERVICIO DE JACUZZI',NULL,'VENTA','RECEPCION','',35.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('SERVICIO DE JACUZZI'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'inca cola [MEDIO',NULL,'VENTA','RECEPCION','',4.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('inca cola [MEDIO'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'sandalia promocion',NULL,'VENTA','RECEPCION','',15.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('sandalia promocion'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'jacuzzy familiar',NULL,'VENTA','RECEPCION','',65.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('jacuzzy familiar'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'vick vaporub',NULL,'VENTA','RECEPCION','',4.50,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('vick vaporub'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'OTROS SAUNA',NULL,'VENTA','RECEPCION','',5.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('OTROS SAUNA'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'adicional jaccuzy',NULL,'VENTA','RECEPCION','',15.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('adicional jaccuzy'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CHETOS',NULL,'VENTA','RECEPCION','',2.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CHETOS'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CHINCHIN',NULL,'VENTA','RECEPCION','',1.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CHINCHIN'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'PRESTOBARBA SCHICK',NULL,'VENTA','RECEPCION','',5.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('PRESTOBARBA SCHICK'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'PRESTOBARBA ULTRA',NULL,'VENTA','RECEPCION','',3.50,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('PRESTOBARBA ULTRA'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'ENRGINA 400 ML',NULL,'VENTA','RECEPCION','',1.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('ENRGINA 400 ML'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'COCA COLA 1L',NULL,'VENTA','COCINA','',6.00,0.00,0.00,0,3,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('COCA COLA 1L'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'ropa de baño adulto',NULL,'ALQUILER','RECEPCION','',0.00,5.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('ropa de baño adulto'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'JABON PROTEX',NULL,'VENTA','COCINA','',4.00,0.00,0.00,0,3,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('JABON PROTEX'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'LIMONADA 2L',NULL,'VENTA','COCINA','',16.00,0.00,0.00,0,3,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('LIMONADA 2L'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'botella rota',NULL,'VENTA','COCINA','',2.00,0.00,0.00,0,3,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('botella rota'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'LIMON',NULL,'VENTA','RECEPCION','',0.20,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('LIMON'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'TOALLA PARA',NULL,'VENTA','RECEPCION','',7.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('TOALLA PARA'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'QUESO ADICIONAL',NULL,'VENTA','RECEPCION','',1.50,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('QUESO ADICIONAL'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'PRESTOBARBA',NULL,'VENTA','RECEPCION','',1.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('PRESTOBARBA'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'desodorante',NULL,'VENTA','COCINA','',2.50,0.00,0.00,0,3,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('desodorante'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'oreo limon',NULL,'VENTA','COCINA','',2.50,0.00,0.00,0,3,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('oreo limon'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'ACADEMIA',NULL,'VENTA','RECEPCION','',3.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('ACADEMIA'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CURITA',NULL,'VENTA','RECEPCION','',0.20,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CURITA'));

COMMIT;
