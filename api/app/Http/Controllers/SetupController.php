<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Support\Db;
use App\Support\Legacy;
use Illuminate\Http\JsonResponse;
use Throwable;

/**
 * Reparación de esquema en caliente.
 *
 * Port 1:1 de `App\Controllers\SetupController`.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **[D-16] Este endpoint es un GET sin autenticación que ejecuta DDL y UPDATEs
 * masivos.** Merece leerse dos veces:
 *
 *   - Es **GET**, así que basta con abrir la URL. Un `<img src>` en cualquier
 *     página, un enlace o un rastreador lo disparan sin más.
 *   - **No pide token ni rol.** Cualquiera que alcance el servidor lo ejecuta.
 *   - Hace `ALTER TABLE` sobre `ingresos`, `boletas` y `servicios_activos`.
 *   - Y, lo que de verdad duele, **reescribe datos de negocio en cada llamada**:
 *
 *     ```sql
 *     UPDATE productos SET duracion_minutos = 20 WHERE nombre LIKE '%Masa%' ...
 *     UPDATE reservas  SET duracion_minutos = 20, hora_fin = ... WHERE estado = 'PENDIENTE' ...
 *     ```
 *
 *     El `LIKE '%Masa%'` alcanza a todos los masajes. Cualquier duración que se
 *     haya ajustado a mano vuelve a 20 minutos, y las reservas PENDIENTES se
 *     reprograman con hora de fin nueva.
 *
 * **CERRADO desde la fase 12.** La ruta exige ahora rol de ADMINISTRADOR (ver
 * `routes/api.php` y `App\Http\Middleware\RequiereRol`). Es la única divergencia
 * deliberada respecto al legacy en todo el proyecto.
 *
 * Durante la migración se conservó abierto a propósito, porque la ruta seguía
 * viva en el legacy y cerrarla aquí no reducía la exposición. Retirado el
 * puente, cerrarla sí sirve.
 *
 * El cuerpo del método NO cambió: sigue siendo el port 1:1. Lo que cambió es
 * quién puede llegar hasta él. Si algún día se decide además que deje de tocar
 * datos de negocio —los tres UPDATE del final—, eso es otra decisión y hay que
 * tomarla aparte.
 * ─────────────────────────────────────────────────────────────────────────────
 */
final class SetupController extends Controller
{
    /** GET /setup/fix-schema */
    public function fixSchema(): JsonResponse
    {
        if (\Illuminate\Support\Facades\Schema::hasTable('servicio_recursos')) throw \App\Exceptions\ApiException::make('La reparación heredada no está disponible con recursos de servicio configurados.',409);
        $results = [];

        $updates = [
            // Ingresos
            'ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS pagado_inicio BOOLEAN DEFAULT 0',
            'ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS monto_pagado_inicio DECIMAL(10,2) DEFAULT 0.00',
            'ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS penalidad DECIMAL(10,2) DEFAULT 0.00',
            'ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS sesion_caja_id INT',
            "ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS metodo_pago ENUM('EFECTIVO', 'YAPE', 'MIXTO')",
            'ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS monto_efectivo DECIMAL(10,2) DEFAULT 0.00',
            'ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS monto_yape DECIMAL(10,2) DEFAULT 0.00',
            'ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS monto_plin DECIMAL(10,2) DEFAULT 0.00',
            'ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS monto_transferencia DECIMAL(10,2) DEFAULT 0.00',
            'ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS monto_tarjeta DECIMAL(10,2) DEFAULT 0.00',
            'ALTER TABLE ingresos ADD COLUMN IF NOT EXISTS descuento DECIMAL(10,2) DEFAULT 0.00',

            // Boletas
            'ALTER TABLE boletas ADD COLUMN IF NOT EXISTS monto_plin DECIMAL(10,2) DEFAULT 0.00',
            'ALTER TABLE boletas ADD COLUMN IF NOT EXISTS monto_transferencia DECIMAL(10,2) DEFAULT 0.00',
            'ALTER TABLE boletas ADD COLUMN IF NOT EXISTS monto_tarjeta DECIMAL(10,2) DEFAULT 0.00',
            'ALTER TABLE boletas ADD COLUMN IF NOT EXISTS usuario_id INT',

            // Servicios activos
            'ALTER TABLE servicios_activos MODIFY COLUMN hora_inicio DATETIME NULL',
            'ALTER TABLE servicios_activos MODIFY COLUMN hora_fin_estimada DATETIME NULL',
            "ALTER TABLE servicios_activos MODIFY COLUMN estado ENUM('PENDIENTE', 'EN_CURSO', 'POR_VENCER', 'VENCIDO', 'FINALIZADO') DEFAULT 'PENDIENTE'",

            // [D-16] A partir de aquí ya no es esquema: son datos de negocio.
            "UPDATE productos SET duracion_minutos = 20 WHERE (nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%' OR nombre LIKE '%Masa%')",
            "UPDATE recursos SET duracion_default = 20 WHERE nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%' OR tipo IN ('DUCHA', 'SILLON')",
            "UPDATE reservas SET duracion_minutos = 20, hora_fin = DATE_FORMAT(DATE_ADD(CONCAT('2000-01-01 ', hora_inicio), INTERVAL 20 MINUTE), '%H:%i:%s') WHERE estado = 'PENDIENTE' AND recurso_id IN (SELECT id FROM recursos WHERE tipo IN ('DUCHA', 'SILLON') OR nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%')",
        ];

        foreach ($updates as $sql) {
            try {
                Db::ddl($sql);
                $results[] = "Success: $sql";
            } catch (Throwable $e) {
                /*
                 * `42S21` es el SQLSTATE de «columna duplicada»: se ignora,
                 * porque significa que la reparación ya estaba aplicada.
                 * Cualquier otro error se anota en el log de la respuesta pero NO
                 * detiene el resto de sentencias.
                 *
                 * Se compara el SQLSTATE, no el número de driver: es lo que mira
                 * el legacy (`$e->getCode() == '42S21'`) y lo que Laravel deja en
                 * `getCode()` al envolver la PDOException.
                 */
                if ((string) $e->getCode() === '42S21' || str_contains($e->getMessage(), 'Duplicate column')) {
                    $results[] = "Skipped (Exists): $sql";
                } else {
                    $results[] = 'Error: ' . Db::mensajeDriver($e) . " in $sql";
                }
            }
        }

        $recursos = Db::all("SELECT id, nombre, tipo, duracion_default FROM recursos WHERE tipo IN ('DUCHA', 'SILLON') OR nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%'");
        $productos = Db::all("SELECT id, nombre, tipo, duracion_minutos FROM productos WHERE (tipo = 'SERVICIO' OR nombre LIKE '%Ducha%' OR nombre LIKE '%Sillon%' OR nombre LIKE '%Sillón%')");

        return Legacy::success([
            'log'             => $results,
            'check_recursos'  => $recursos,
            'check_productos' => $productos,
        ]);
    }
}
