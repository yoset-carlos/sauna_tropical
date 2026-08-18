CREATE TABLE servicios_activos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    consumo_id INT NOT NULL,
    recurso_id INT NULL,
    ingreso_id INT NOT NULL,
    hora_inicio DATETIME NOT NULL,
    hora_fin_estimada DATETIME NOT NULL,
    duracion_original INT NOT NULL,
    estado ENUM('EN_CURSO', 'POR_VENCER', 'VENCIDO', 'FINALIZADO') DEFAULT 'EN_CURSO',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (consumo_id) REFERENCES consumos(id),
    FOREIGN KEY (ingreso_id) REFERENCES ingresos(id),
    FOREIGN KEY (recurso_id) REFERENCES recursos(id)
);
