-- ============================================================================
-- SISTEMA SAUNA TROPICAL - BASE DE DATOS COMPLETA
-- Archivo de importación para reinstalación de XAMPP
-- Fecha: 2026-01-22
-- ============================================================================

-- ============================================================================
-- 1. CREACIÓN DE BASE DE DATOS
-- ============================================================================
DROP DATABASE IF EXISTS sauna_tropical;

CREATE DATABASE sauna_tropical
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE sauna_tropical;

-- ============================================================================
-- 2. CREACIÓN DE TABLAS
-- ============================================================================

-- Tabla: usuarios
CREATE TABLE usuarios (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nombre_completo VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    telefono VARCHAR(20),
    activo BOOLEAN DEFAULT TRUE,
    ultimo_login DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: roles
CREATE TABLE roles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(255),
    permisos JSON NOT NULL COMMENT 'Array de permisos en formato JSON',
    es_admin BOOLEAN DEFAULT FALSE,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: usuario_roles
CREATE TABLE usuario_roles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    rol_id INT NOT NULL,
    asignado_por INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (rol_id) REFERENCES roles(id) ON DELETE CASCADE,
    FOREIGN KEY (asignado_por) REFERENCES usuarios(id) ON DELETE SET NULL,
    UNIQUE KEY uk_usuario_rol (usuario_id, rol_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: clientes
CREATE TABLE clientes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    dni VARCHAR(20) UNIQUE,
    nombre_completo VARCHAR(150) NOT NULL,
    telefono VARCHAR(20),
    email VARCHAR(100),
    direccion VARCHAR(255),
    es_academia BOOLEAN DEFAULT FALSE,
    total_visitas INT DEFAULT 0,
    total_gastado DECIMAL(10,2) DEFAULT 0.00,
    ultima_visita DATE,
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_dni (dni),
    INDEX idx_nombre (nombre_completo),
    INDEX idx_telefono (telefono),
    FULLTEXT idx_busqueda (nombre_completo, dni, telefono)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: categorias_producto
CREATE TABLE categorias_producto (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(50) NOT NULL,
    descripcion VARCHAR(255),
    orden INT DEFAULT 0,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: productos
CREATE TABLE productos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    categoria_id INT,
    tipo ENUM('VENTA', 'ALQUILER', 'SERVICIO') NOT NULL,
    descripcion TEXT,
    precio_venta DECIMAL(10,2) DEFAULT 0.00,
    precio_alquiler DECIMAL(10,2) DEFAULT 0.00,
    costo DECIMAL(10,2) DEFAULT 0.00,
    stock INT DEFAULT 0,
    stock_minimo INT DEFAULT 3,
    ubicacion ENUM('RECEPCION', 'COCINA') DEFAULT 'RECEPCION',
    duracion_minutos INT DEFAULT NULL COMMENT 'Para servicios con tiempo',
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (categoria_id) REFERENCES categorias_producto(id) ON DELETE SET NULL,
    INDEX idx_codigo (codigo),
    INDEX idx_tipo (tipo),
    INDEX idx_categoria (categoria_id),
    INDEX idx_stock_bajo (stock_actual, stock_minimo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: recursos
CREATE TABLE recursos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    tipo ENUM('SAUNA_FAMILIAR', 'SAUNA_PAREJA', 'JACUZZI') NOT NULL,
    capacidad_maxima INT DEFAULT 6,
    duracion_default INT DEFAULT 90 COMMENT 'Minutos',
    precio DECIMAL(10,2) NOT NULL,
    descripcion TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_tipo (tipo),
    INDEX idx_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: tarifas
CREATE TABLE tarifas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    categoria VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(255),
    precio DECIMAL(10,2) NOT NULL,
    edad_minima INT,
    edad_maxima INT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: sesiones_caja
CREATE TABLE sesiones_caja (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    monto_inicial DECIMAL(10,2) NOT NULL,
    monto_final DECIMAL(10,2),
    total_ingresos_efectivo DECIMAL(10,2) DEFAULT 0.00,
    total_ingresos_yape DECIMAL(10,2) DEFAULT 0.00,
    total_egresos DECIMAL(10,2) DEFAULT 0.00,
    diferencia DECIMAL(10,2),
    fecha_apertura DATETIME NOT NULL,
    fecha_cierre DATETIME,
    estado ENUM('ABIERTA', 'CERRADA') DEFAULT 'ABIERTA',
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    INDEX idx_usuario (usuario_id),
    INDEX idx_estado (estado),
    INDEX idx_fecha (fecha_apertura)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: ingresos
CREATE TABLE ingresos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    cliente_id INT,
    reserva_id INT,
    cantidad_ninos INT DEFAULT 0,
    cantidad_adolescentes INT DEFAULT 0,
    cantidad_adultos INT DEFAULT 0,
    cantidad_adultos_mayores INT DEFAULT 0,
    cantidad_academia INT DEFAULT 0,
    total_personas INT GENERATED ALWAYS AS (cantidad_ninos + cantidad_adolescentes + cantidad_adultos + cantidad_adultos_mayores + cantidad_academia) STORED,
    llaves_entregadas INT DEFAULT 0,
    llaves_devueltas INT DEFAULT 0,
    subtotal_acceso DECIMAL(10,2) DEFAULT 0.00,
    subtotal_consumos DECIMAL(10,2) DEFAULT 0.00,
    subtotal_servicios DECIMAL(10,2) DEFAULT 0.00,
    descuento DECIMAL(10,2) DEFAULT 0.00,
    penalidad DECIMAL(10,2) DEFAULT 0.00,
    total DECIMAL(10,2) GENERATED ALWAYS AS (subtotal_acceso + subtotal_consumos + subtotal_servicios - descuento + penalidad) STORED,
    fecha_ingreso DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_salida DATETIME,
    estado ENUM('ACTIVO', 'PENDIENTE_PAGO', 'CERRADO', 'ANULADO') DEFAULT 'ACTIVO',
    metodo_pago ENUM('EFECTIVO', 'YAPE', 'MIXTO'),
    monto_efectivo DECIMAL(10,2),
    monto_yape DECIMAL(10,2),
    usuario_id INT NOT NULL,
    sesion_caja_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    FOREIGN KEY (sesion_caja_id) REFERENCES sesiones_caja(id),
    INDEX idx_codigo (codigo),
    INDEX idx_cliente (cliente_id),
    INDEX idx_estado (estado),
    INDEX idx_fecha (fecha_ingreso),
    INDEX idx_sesion (sesion_caja_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: consumos
CREATE TABLE consumos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ingreso_id INT NOT NULL,
    producto_id INT NOT NULL,
    tipo ENUM('VENTA', 'ALQUILER', 'SERVICIO') NOT NULL,
    cantidad INT NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(10,2) NOT NULL,
    total DECIMAL(10,2) GENERATED ALWAYS AS (cantidad * precio_unitario) STORED,
    estado_alquiler ENUM('EN_USO', 'DEVUELTO', 'PERDIDO'),
    hora_inicio DATETIME,
    hora_fin_estimada DATETIME,
    hora_fin_real DATETIME,
    extensiones INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (ingreso_id) REFERENCES ingresos(id) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id),
    INDEX idx_ingreso (ingreso_id),
    INDEX idx_producto (producto_id),
    INDEX idx_tipo (tipo),
    INDEX idx_alquiler_pendiente (estado_alquiler)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: reservas
CREATE TABLE reservas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    cliente_id INT,
    nombre_temporal VARCHAR(150),
    telefono_contacto VARCHAR(20),
    recurso_id INT NOT NULL,
    fecha DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    duracion_minutos INT NOT NULL DEFAULT 90,
    estado ENUM('PENDIENTE', 'CONFIRMADA', 'EN_USO', 'COMPLETADA', 'CANCELADA', 'NO_SHOW') DEFAULT 'PENDIENTE',
    precio_total DECIMAL(10,2) NOT NULL,
    adelanto DECIMAL(10,2) DEFAULT 0.00,
    adelanto_metodo ENUM('EFECTIVO', 'YAPE'),
    ingreso_id INT,
    origen ENUM('PRESENCIAL', 'TELEFONO', 'WHATSAPP', 'WEB') DEFAULT 'PRESENCIAL',
    notas TEXT,
    creado_por INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL,
    FOREIGN KEY (recurso_id) REFERENCES recursos(id),
    FOREIGN KEY (ingreso_id) REFERENCES ingresos(id) ON DELETE SET NULL,
    FOREIGN KEY (creado_por) REFERENCES usuarios(id),
    INDEX idx_codigo (codigo),
    INDEX idx_fecha (fecha),
    INDEX idx_recurso_fecha (recurso_id, fecha),
    INDEX idx_estado (estado),
    INDEX idx_cliente (cliente_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: servicios_activos
CREATE TABLE servicios_activos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    consumo_id INT NOT NULL UNIQUE,
    recurso_id INT NOT NULL,
    ingreso_id INT NOT NULL,
    hora_inicio DATETIME NOT NULL,
    hora_fin_estimada DATETIME NOT NULL,
    duracion_original INT NOT NULL,
    extensiones_minutos INT DEFAULT 0,
    estado ENUM('EN_CURSO', 'POR_VENCER', 'VENCIDO', 'FINALIZADO') DEFAULT 'EN_CURSO',
    notificacion_10min BOOLEAN DEFAULT FALSE,
    notificacion_5min BOOLEAN DEFAULT FALSE,
    notificacion_vencido BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (consumo_id) REFERENCES consumos(id) ON DELETE CASCADE,
    FOREIGN KEY (recurso_id) REFERENCES recursos(id),
    FOREIGN KEY (ingreso_id) REFERENCES ingresos(id) ON DELETE CASCADE,
    INDEX idx_estado (estado),
    INDEX idx_hora_fin (hora_fin_estimada),
    INDEX idx_recurso (recurso_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: movimientos_caja
CREATE TABLE movimientos_caja (
    id INT PRIMARY KEY AUTO_INCREMENT,
    sesion_caja_id INT NOT NULL,
    tipo ENUM('INGRESO', 'EGRESO') NOT NULL,
    concepto VARCHAR(255) NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    metodo_pago ENUM('EFECTIVO', 'YAPE'),
    referencia_tipo ENUM('INGRESO', 'RESERVA', 'EGRESO_MANUAL'),
    referencia_id INT,
    categoria_egreso ENUM('COMPRAS', 'TRANSPORTE', 'SERVICIOS', 'MANTENIMIENTO', 'OTROS'),
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sesion_caja_id) REFERENCES sesiones_caja(id),
    INDEX idx_sesion (sesion_caja_id),
    INDEX idx_tipo (tipo),
    INDEX idx_fecha (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: boletas
CREATE TABLE boletas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    serie VARCHAR(4) NOT NULL DEFAULT 'B001',
    numero INT NOT NULL,
    ingreso_id INT NOT NULL,
    cliente_nombre VARCHAR(150),
    cliente_dni VARCHAR(20),
    cliente_direccion VARCHAR(255),
    subtotal DECIMAL(10,2) NOT NULL,
    descuento DECIMAL(10,2) DEFAULT 0.00,
    total DECIMAL(10,2) NOT NULL,
    metodo_pago ENUM('EFECTIVO', 'YAPE', 'MIXTO') NOT NULL,
    monto_efectivo DECIMAL(10,2),
    monto_yape DECIMAL(10,2),
    anulada BOOLEAN DEFAULT FALSE,
    anulada_por INT,
    anulada_at DATETIME,
    motivo_anulacion VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ingreso_id) REFERENCES ingresos(id),
    FOREIGN KEY (anulada_por) REFERENCES usuarios(id),
    UNIQUE KEY uk_serie_numero (serie, numero),
    INDEX idx_ingreso (ingreso_id),
    INDEX idx_fecha (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: solicitudes_ajustes
CREATE TABLE solicitudes_ajustes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ingreso_id INT,
    solicitante_id INT NOT NULL,
    motivo TEXT NOT NULL,
    monto DECIMAL(10,2) DEFAULT 0.00,
    tipo ENUM('ingreso', 'salida') DEFAULT 'salida',
    estado ENUM('PENDIENTE', 'APROBADA', 'RECHAZADA') DEFAULT 'PENDIENTE',
    resuelto_por INT,
    resuelto_at DATETIME,
    motivo_rechazo TEXT,
    vista_por_solicitante BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (ingreso_id) REFERENCES ingresos(id) ON DELETE SET NULL,
    FOREIGN KEY (solicitante_id) REFERENCES usuarios(id),
    FOREIGN KEY (resuelto_por) REFERENCES usuarios(id),
    INDEX idx_estado (estado),
    INDEX idx_solicitante (solicitante_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: solicitudes_perdida
CREATE TABLE solicitudes_perdida (
    id INT PRIMARY KEY AUTO_INCREMENT,
    consumo_id INT NOT NULL,
    solicitado_por INT NOT NULL,
    motivo TEXT NOT NULL,
    monto_sugerido DECIMAL(10,2),
    estado ENUM('PENDIENTE', 'APROBADA', 'RECHAZADA') DEFAULT 'PENDIENTE',
    aprobado_por INT,
    monto_aprobado DECIMAL(10,2),
    notas_resolucion TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resuelto_at DATETIME,
    FOREIGN KEY (consumo_id) REFERENCES consumos(id),
    FOREIGN KEY (solicitado_por) REFERENCES usuarios(id),
    FOREIGN KEY (aprobado_por) REFERENCES usuarios(id),
    INDEX idx_estado (estado),
    INDEX idx_fecha (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: auditoria
CREATE TABLE auditoria (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    tabla VARCHAR(50) NOT NULL,
    registro_id INT NOT NULL,
    accion ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
    datos_anteriores JSON,
    datos_nuevos JSON,
    campos_modificados JSON,
    usuario_id INT,
    ip_address VARCHAR(45),
    user_agent VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_tabla_registro (tabla, registro_id),
    INDEX idx_usuario (usuario_id),
    INDEX idx_fecha (created_at),
    INDEX idx_accion (accion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: configuracion_sistema
CREATE TABLE configuracion_sistema (
    id INT PRIMARY KEY AUTO_INCREMENT,
    clave VARCHAR(50) NOT NULL UNIQUE,
    valor TEXT NOT NULL,
    tipo ENUM('STRING', 'NUMBER', 'BOOLEAN', 'JSON') DEFAULT 'STRING',
    descripcion VARCHAR(255),
    grupo VARCHAR(50),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by INT,
    FOREIGN KEY (updated_by) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. DATOS INICIALES (SEED DATA)
-- ============================================================================

-- Roles del sistema
INSERT INTO roles (nombre, descripcion, permisos, es_admin, activo) VALUES
('ADMIN', 'Administrador del sistema con acceso total', '["*"]', TRUE, TRUE),
('GERENTE', 'Gerente con acceso a reportes y configuración', '["reportes.*", "configuracion.*", "usuarios.view", "caja.*"]', FALSE, TRUE),
('RECEPCION', 'Personal de recepción', '["ingresos.*", "clientes.*", "consumos.*", "reservas.*", "caja.view"]', FALSE, TRUE),
('VENDEDOR', 'Personal de ventas', '["consumos.create", "productos.view", "clientes.view"]', FALSE, TRUE);

-- Usuario admin (password: admin)
-- Hash de bcrypt para 'admin': $2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
INSERT INTO usuarios (username, password_hash, nombre_completo, email, activo) VALUES
('admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Administrador del Sistema', 'admin@saunatropical.com', TRUE);

-- Asignar rol ADMIN al usuario admin
INSERT INTO usuario_roles (usuario_id, rol_id) VALUES (1, 1);

-- Categorías de productos
INSERT INTO categorias_producto (nombre, descripcion, orden, activo) VALUES
('Bebidas', 'Bebidas y refrescos', 1, TRUE),
('Snacks', 'Snacks y golosinas', 2, TRUE),
('Comidas', 'Comidas y platos preparados', 3, TRUE),
('Alquiler', 'Artículos de alquiler', 4, TRUE),
('Servicios', 'Servicios adicionales', 5, TRUE);

-- Productos base
INSERT INTO productos (codigo, nombre, categoria_id, tipo, precio_venta, stock_actual, activo) VALUES
('BEB001', 'Agua San Luis 625ml', 1, 'VENTA', 2.00, 50, TRUE),
('BEB002', 'Inca Kola 500ml', 1, 'VENTA', 3.00, 30, TRUE),
('BEB003', 'Coca Cola 500ml', 1, 'VENTA', 3.00, 30, TRUE),
('BEB004', 'Cusqueña 330ml', 1, 'VENTA', 8.00, 24, TRUE),
('BEB005', 'Pilsen 330ml', 1, 'VENTA', 7.00, 24, TRUE),
('SNK001', 'Papas Lays', 2, 'VENTA', 2.50, 20, TRUE),
('SNK002', 'Galletas Oreo', 2, 'VENTA', 3.00, 15, TRUE);

-- Artículos de alquiler
INSERT INTO productos (codigo, nombre, categoria_id, tipo, precio_alquiler, stock_actual, activo) VALUES
('ALQ001', 'Toalla Grande', 4, 'ALQUILER', 5.00, 50, TRUE),
('ALQ002', 'Bata de Baño', 4, 'ALQUILER', 10.00, 20, TRUE),
('ALQ003', 'Chancletas', 4, 'ALQUILER', 3.00, 30, TRUE);

-- Recursos (Saunas y Jacuzzi)
INSERT INTO recursos (codigo, nombre, tipo, capacidad_maxima, duracion_default, precio, descripcion, activo) VALUES
('SAU001', 'Sauna Familiar 1', 'SAUNA_FAMILIAR', 6, 90, 120.00, 'Sauna familiar con capacidad para 6 personas', TRUE),
('SAU002', 'Sauna Familiar 2', 'SAUNA_FAMILIAR', 6, 90, 120.00, 'Sauna familiar con capacidad para 6 personas', TRUE),
('SAU003', 'Sauna Pareja 1', 'SAUNA_PAREJA', 2, 60, 80.00, 'Sauna para parejas, ambiente íntimo', TRUE),
('SAU004', 'Sauna Pareja 2', 'SAUNA_PAREJA', 2, 60, 80.00, 'Sauna para parejas, ambiente íntimo', TRUE),
('JAC001', 'Jacuzzi Principal', 'JACUZZI', 4, 60, 100.00, 'Jacuzzi con hidromasaje', TRUE);

-- Tarifas de ingreso
INSERT INTO tarifas (categoria, descripcion, precio, edad_minima, edad_maxima, activo) VALUES
('NIÑO', 'Niños de 3 a 11 años', 8.00, 3, 11, TRUE),
('ADOLESCENTE', 'Adolescentes de 12 a 17 años', 12.00, 12, 17, TRUE),
('ADULTO', 'Adultos de 18 a 59 años', 10.00, 18, 59, TRUE),
('ADULTO_MAYOR', 'Adultos mayores de 60 años en adelante', 10.00, 60, 999, TRUE),
('ACADEMIA', 'Tarifa especial para academias', 10.00, 0, 999, TRUE);

-- Configuración del sistema
INSERT INTO configuracion_sistema (clave, valor, tipo, descripcion, grupo) VALUES
('empresa_nombre', 'Sauna Tropical', 'STRING', 'Nombre de la empresa', 'general'),
('empresa_ruc', '20123456789', 'STRING', 'RUC de la empresa', 'general'),
('empresa_direccion', 'Av. Principal 123, Lima', 'STRING', 'Dirección de la empresa', 'general'),
('empresa_telefono', '987654321', 'STRING', 'Teléfono de contacto', 'general'),
('empresa_email', 'info@saunatropical.com', 'STRING', 'Email de contacto', 'general'),
('boleta_serie', 'B001', 'STRING', 'Serie de boletas', 'facturacion'),
('boleta_correlativo', '1', 'NUMBER', 'Último número de boleta emitida', 'facturacion'),
('tiempo_advertencia_minutos', '10', 'NUMBER', 'Minutos antes de notificar vencimiento de servicio', 'operaciones'),
('penalidad_llave_perdida', '20.00', 'NUMBER', 'Monto de penalidad por llave perdida', 'operaciones'),
('permitir_sobreventa', 'false', 'BOOLEAN', 'Permitir ventas con stock negativo', 'operaciones');

-- ============================================================================
-- 4. VISTAS
-- ============================================================================

-- Vista de cuentas activas
CREATE VIEW v_cuentas_activas AS
SELECT 
    i.id, 
    i.codigo, 
    i.cliente_id, 
    c.nombre_completo as cliente_nombre, 
    c.dni as cliente_dni,
    i.total_personas, 
    i.llaves_entregadas, 
    i.llaves_devueltas, 
    i.total, 
    i.fecha_ingreso,
    TIMESTAMPDIFF(MINUTE, i.fecha_ingreso, NOW()) as minutos_transcurridos
FROM ingresos i 
LEFT JOIN clientes c ON i.cliente_id = c.id
WHERE i.estado = 'ACTIVO';

-- ============================================================================
-- IMPORTACIÓN COMPLETADA
-- ============================================================================
-- 
-- Para importar este archivo en MySQL:
-- 1. Abre MySQL desde la línea de comandos: mysql -u root
-- 2. Ejecuta: source C:/xampp/htdocs/sistema_s/sauna_tropical_COMPLETO.sql
-- 
-- O desde phpMyAdmin:
-- 1. Selecciona "Importar"
-- 2. Elige este archivo
-- 3. Haz clic en "Continuar"
-- 
-- CREDENCIALES DE ACCESO:
-- Usuario: admin
-- Contraseña: admin
-- 
-- ============================================================================
