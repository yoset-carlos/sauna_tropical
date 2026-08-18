-- Script generado automáticamente: primeros 35 productos del PDF (excluyendo los que ya existen)
-- Reglas: stock=15 para RECEPCION; stock=0 para COCINA (comida/bebida)
START TRANSACTION;

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'Sauna privada 1h',5,'SERVICIO','RECEPCION','',35.00,0.00,0.00,15,3,60,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('Sauna privada 1h'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'Top',4,'ALQUILER','RECEPCION','',0.00,3.00,0.00,15,1,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('Top'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'SANDALIAS ALQUILER',4,'ALQUILER','RECEPCION','',0.00,2.00,0.00,15,1,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('SANDALIAS ALQUILER'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'Brazitos',4,'ALQUILER','RECEPCION','',0.00,3.00,0.00,15,1,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('Brazitos'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'Tabla',4,'ALQUILER','RECEPCION','',0.00,3.00,0.00,15,1,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('Tabla'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'360 ISM(360)',NULL,'VENTA','RECEPCION','',2.50,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('360 ISM(360)'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'ACLARA-T (Jabon)',NULL,'VENTA','RECEPCION','',5.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('ACLARA-T (Jabon)'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'AGUA CIELO(1L)',6,'VENTA','COCINA','',3.00,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('AGUA CIELO(1L)'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'AGUA CIELO(2,5L)',6,'VENTA','COCINA','',5.00,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('AGUA CIELO(2,5L)'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'AGUA CIELO(625)',6,'VENTA','COCINA','',1.50,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('AGUA CIELO(625)'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'AGUA SAN',6,'VENTA','COCINA','',1.00,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('AGUA SAN'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'AMARAS SHAMPOO',NULL,'VENTA','RECEPCION','',1.50,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('AMARAS SHAMPOO'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'BAHIA BLOQUEADOR',NULL,'VENTA','RECEPCION','',2.50,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('BAHIA BLOQUEADOR'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'BONAWELL',NULL,'VENTA','RECEPCION','',1.50,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('BONAWELL'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'BOXER',NULL,'VENTA','RECEPCION','',10.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('BOXER'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CAMAY (Jabon)',NULL,'VENTA','RECEPCION','',4.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CAMAY (Jabon)'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CASINO',6,'VENTA','COCINA','',1.00,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CASINO'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CHICLE TROME',6,'VENTA','COCINA','',0.20,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CHICLE TROME'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CHICLES BOOGLE',6,'VENTA','COCINA','',0.20,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CHICLES BOOGLE'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CHICLES TRIDENT',6,'VENTA','COCINA','',1.50,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CHICLES TRIDENT'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CHOCMAN',6,'VENTA','COCINA','',1.00,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CHOCMAN'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CHOCO CREAM',6,'VENTA','COCINA','',1.00,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CHOCO CREAM'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CHUPETES',6,'VENTA','COCINA','',0.50,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CHUPETES'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'COCA COLA(2.5L)',6,'VENTA','COCINA','',10.00,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('COCA COLA(2.5L)'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'COCA COLA(300ML)',6,'VENTA','COCINA','',3.00,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('COCA COLA(300ML)'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'COLA COLA(1L)',NULL,'VENTA','RECEPCION','',6.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('COLA COLA(1L)'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CONCHA DE NACAR',NULL,'VENTA','RECEPCION','',5.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CONCHA DE NACAR'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CUADRADITO',NULL,'VENTA','RECEPCION','',3.00,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CUADRADITO'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CUSQUEÑA (310ml)',6,'VENTA','COCINA','',6.50,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CUSQUEÑA (310ml)'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CUSQUEÑA (620ml)',6,'VENTA','COCINA','',8.50,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CUSQUEÑA (620ml)'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'CUSQUEÑA LATA',6,'VENTA','COCINA','',6.50,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('CUSQUEÑA LATA'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'DORITO',6,'VENTA','COCINA','',1.00,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('DORITO'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'DORITOS FLAMAS',6,'VENTA','COCINA','',1.00,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('DORITOS FLAMAS'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'DORITOS MEGA QUESO',6,'VENTA','COCINA','',1.00,0.00,0.00,0,5,NULL,1,0,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('DORITOS MEGA QUESO'));

INSERT INTO `productos` (`codigo`,`nombre`,`categoria_id`,`tipo`,`ubicacion`,`descripcion`,`precio_venta`,`precio_alquiler`,`costo`,`stock_actual`,`stock_minimo`,`duracion_minutos`,`activo`,`stock`,`unidad_medida`,`imagen`)
SELECT NULL,'ETIQUET',NULL,'VENTA','RECEPCION','',3.50,0.00,0.00,15,3,NULL,1,15,'UND',NULL
WHERE NOT EXISTS (SELECT 1 FROM `productos` WHERE LOWER(`nombre`) = LOWER('ETIQUET'));

COMMIT;
