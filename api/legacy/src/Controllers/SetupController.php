<?php
namespace App\Controllers;

use App\Utils\Database;
use App\Utils\Response;
use PDOException;

class SetupController
{
    public function fixSchema()
    {
        $db = Database::getInstance();
        $results = [];

        $updates = [
            // Ingresos
            "ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS pagado_inicio BOOLEAN DEFAULT 0",
            "ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS monto_pagado_inicio DECIMAL(10,2) DEFAULT 0.00",
            "ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS penalidad DECIMAL(10,2) DEFAULT 0.00",
            "ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS sesion_caja_id INT",
            "ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS metodo_pago ENUM('EFECTIVO', 'YAPE', 'MIXTO')",
            "ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS monto_efectivo DECIMAL(10,2) DEFAULT 0.00",
            "ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS monto_yape DECIMAL(10,2) DEFAULT 0.00",
            "ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS monto_plin DECIMAL(10,2) DEFAULT 0.00",
            "ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS monto_transferencia DECIMAL(10,2) DEFAULT 0.00",
            "ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS monto_tarjeta DECIMAL(10,2) DEFAULT 0.00",
            "ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS descuento DECIMAL(10,2) DEFAULT 0.00",
            
            // Boletas
            "ALTER TABLE boletas ADD COLUMN IF NOT EXISTS monto_plin DECIMAL(10,2) DEFAULT 0.00",
            "ALTER TABLE boletas ADD COLUMN IF NOT EXISTS monto_transferencia DECIMAL(10,2) DEFAULT 0.00",
            "ALTER TABLE boletas ADD COLUMN IF NOT EXISTS monto_tarjeta DECIMAL(10,2) DEFAULT 0.00",
            "ALTER TABLE boletas ADD COLUMN IF NOT EXISTS usuario_id INT",
            
            // Servicios Activos
            "ALTER TABLE servicios_activos MODIFY COLUMN hora_inicio DATETIME NULL",
            "ALTER TABLE servicios_activos MODIFY COLUMN hora_fin_estimada DATETIME NULL",
            "ALTER TABLE servicios_activos MODIFY COLUMN estado ENUM('PENDIENTE', 'EN_CURSO', 'POR_VENCER', 'VENCIDO', 'FINALIZADO') DEFAULT 'PENDIENTE'",
            
            // Ajuste de duraciones (Ducha y Sillón a 20 min) - Usando LIKE y TIPO para asegurar cobertura total
            "UPDATE productos SET duracion_minutos = 20 WHERE (nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%' OR nombre LIKE '%Masa%')",
            "UPDATE recursos SET duracion_default = 20 WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%' OR tipo IN ('DUCHA', 'SILLON')",
            
            // Actualizar también reservas PENDIENTES para que reflejen el cambio (ayuda a visualizar el cambio en lo ya agendado)
            "UPDATE reservas SET duracion_minutos = 20, hora_fin = DATE_FORMAT(DATE_ADD(CONCAT('2000-01-01 ', hora_inicio), INTERVAL 20 MINUTE), '%H:%i:%s') WHERE estado = 'PENDIENTE' AND recurso_id IN (SELECT id FROM recursos WHERE tipo IN ('DUCHA', 'SILLON') OR nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%')"
        ];

        foreach ($updates as $sql) {
            try {
                // MariaDB 10.2+ supports IF NOT EXISTS in ALTER TABLE
                // If standard MySQL < 8, we handle error
                $db->exec($sql);
                $results[] = "Success: $sql";
            } catch (\PDOException $e) {
                // Ignore "Unknown column", "Duplicate column"
                // 42S21: Duplicate column name
                if ($e->getCode() == '42S21' || strpos($e->getMessage(), 'Duplicate column') !== false) {
                     $results[] = "Skipped (Exists): $sql";
                } else {
                     $results[] = "Error: " . $e->getMessage() . " in $sql";
                }
            }
        }

        // Obtener estado final para diagnóstico del usuario
        $recursos = $db->query("SELECT id, nombre, tipo, duracion_default FROM recursos WHERE tipo IN ('DUCHA', 'SILLON') OR nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%'")->fetchAll(\PDO::FETCH_ASSOC);
        $productos = $db->query("SELECT id, nombre, tipo, duracion_minutos FROM productos WHERE (tipo = 'SERVICIO' OR nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%')")->fetchAll(\PDO::FETCH_ASSOC);

        Response::success([
            'log' => $results,
            'check_recursos' => $recursos,
            'check_productos' => $productos
        ]);
    }
}
