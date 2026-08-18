<?php
// backend/src/Services/TimerService.php
namespace App\Services;

use App\Utils\Database;
use PDO;

class TimerService
{
    public static function getTimerStatus(int $consumoId): ?array
    {
        $db = Database::getInstance();
        $stmt = $db->prepare("
            SELECT sa.*, p.nombre as producto_nombre, cli.nombre_completo as cliente_nombre, r.nombre as recurso_nombre
            FROM servicios_activos sa
            JOIN consumos c ON sa.consumo_id = c.id
            JOIN productos p ON c.producto_id = p.id
            JOIN ingresos i ON sa.ingreso_id = i.id
            LEFT JOIN clientes cli ON i.cliente_id = cli.id
            LEFT JOIN recursos r ON sa.recurso_id = r.id
            WHERE sa.consumo_id = ?
        ");
        $stmt->execute([$consumoId]);
        $timer = $stmt->fetch();

        if (!$timer) return null;

        $estado = $timer['estado'] ?? 'EN_CURSO';
        $minutosRestantes = 0;
        $segundosRestantes = 0;
        $vencido = false;

        if ($estado === 'PENDIENTE') {
            $minutosRestantes = (int)$timer['duracion_original'];
            $segundosRestantes = $minutosRestantes * 60;
        } else {
            $ahora = time();
            $fin = strtotime($timer['hora_fin_estimada']);
            $segundosRestantes = $fin - $ahora;
            $minutosRestantes = ceil($segundosRestantes / 60);
            $vencido = $segundosRestantes <= 0;
        }

        return [
            'id' => $timer['id'],
            'consumo_id' => $timer['consumo_id'],
            'producto_nombre' => $timer['recurso_nombre'] ?? $timer['producto_nombre'],
            'cliente_nombre' => $timer['cliente_nombre'] ?? 'Cliente Casual',
            'hora_inicio' => $timer['hora_inicio'],
            'hora_fin_estimada' => $timer['hora_fin_estimada'],
            'segundos_restantes' => max(0, $segundosRestantes),
            'minutos_restantes' => (int)max(0, $minutosRestantes),
            'vencido' => $vencido,
            'estado' => $estado, // Add state to response
            'alerta_amarilla' => $estado !== 'PENDIENTE' && $minutosRestantes <= 10 && $minutosRestantes > 5,
            'alerta_roja' => $estado !== 'PENDIENTE' && $minutosRestantes <= 5 && $minutosRestantes > 0
        ];
    }

    public static function getActiveTimersByIngreso(int $ingresoId): array
    {
        $db = Database::getInstance();
        $stmt = $db->prepare("
            SELECT sa.consumo_id
            FROM servicios_activos sa
            WHERE sa.ingreso_id = ? AND sa.estado != 'FINALIZADO'
        ");
        $stmt->execute([$ingresoId]);
        $consumos = $stmt->fetchAll();

        $timers = [];
        foreach ($consumos as $c) {
            $status = self::getTimerStatus($c['consumo_id']);
            if ($status) $timers[] = $status;
        }

        return $timers;
    }

    public static function getAllActiveTimers(): array
    {
        $db = Database::getInstance();
        $stmt = $db->query("
            SELECT sa.consumo_id
            FROM servicios_activos sa
            WHERE sa.estado != 'FINALIZADO'
        ");
        $consumos = $stmt->fetchAll();

        $timers = [];
        foreach ($consumos as $c) {
            $status = self::getTimerStatus($c['consumo_id']);
            if ($status) $timers[] = $status;
        }

        return $timers;
    }

    public static function extenderTiempo(int $consumoId, int $minutosExtra, float $costoExtra): bool
    {
        $db = Database::getInstance();
        try {
            $db->beginTransaction();

            // 1. Actualizar hora_fin_estimada
            $stmt = $db->prepare("
                UPDATE servicios_activos 
                SET hora_fin_estimada = DATE_ADD(hora_fin_estimada, INTERVAL ? MINUTE)
                WHERE consumo_id = ?
            ");
            $stmt->execute([$minutosExtra, $consumoId]);

            // 2. Opcional: Registrar el costo extra si se desea (podría ser un nuevo consumo)
            // Por ahora solo extendemos el tiempo. Si hay costo extra, el controlador debería registrar un nuevo consumo.

            $db->commit();
            return true;
        } catch (\Exception $e) {
            $db->rollBack();
            return false;
        }
    }
}
