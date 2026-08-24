CREATE TABLE configuracion (
    codigo VARCHAR(50) PRIMARY KEY,
    valor TEXT,
    descripcion VARCHAR(200),
    categoria ENUM('EMPRESA', 'SISTEMA', 'IMPRESION') DEFAULT 'SISTEMA',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO configuracion (codigo, valor, descripcion, categoria) VALUES
('EMPRESA_NOMBRE', 'Sauna Tropical', 'Nombre comercial', 'EMPRESA'),
-- El RUC del sauna. Lo imprime el ticket y es contra el que el panel de
-- facturación compara el emisor de la API: esta fila es la ÚNICA fuente.
('EMPRESA_RUC', '10480425109', 'RUC de la empresa', 'EMPRESA'),
('EMPRESA_DIRECCION', 'Av. Principal 123', 'Dirección fiscal', 'EMPRESA'),
('EMPRESA_TELEFONO', '987654321', 'Teléfono de contacto', 'EMPRESA'),
('MONEDA_PRINCIPAL', 'SOL', 'Moneda del sistema', 'SISTEMA'),
('IMPRESORA_TICKET', 'EPSON-TM-T20', 'Nombre de impresora de tickets', 'IMPRESION');
