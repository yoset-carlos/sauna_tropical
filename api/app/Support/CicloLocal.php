<?php

namespace App\Support;

use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

final class CicloLocal
{
    public const PRECIOS = ['Esencial' => [80, 800], 'Comercial' => [90, 900], 'Integral' => [100, 1000]];

    public const MOTIVOS = ['Incumplimiento contractual', 'Solicitud del cliente', 'Seguridad', 'Uso indebido', 'Falta de pago', 'Otro'];

    private const CAMPOS = ['comercial', 'revision', 'sesiones', 'dominio', 'plan', 'periodo', 'bloqueo', 'inicio_prueba', 'vence', 'suspendido', 'archivado', 'revision_baja', 'baja_hasta', 'eliminado'];

    private static function fecha(int $time): CarbonImmutable
    {
        return CarbonImmutable::createFromTimestamp($time, 'America/Lima');
    }

    public static function aviso(?object $a, int $now): ?string
    {
        if (! $a || $a->archivado) {
            return null;
        }
        if ($a->bloqueo === 'Falta de pago') {
            $days = intdiv($now - $a->suspendido, 86400);
            if ($days >= 60) {
                return 'Archivado previsto en '.(90 - $days).' días. Contacta a MYN Systems.';
            }
            if ($days >= 30) {
                return 'Renueva tu suscripción para recuperar la operación.';
            }
        }
        if ($a->comercial === 'En prueba' && $a->vence - $now <= 3 * 86400) {
            return $a->vence - $now <= 86400 ? 'Último día de prueba.' : 'Tu prueba vence en tres días o menos.';
        }
        if ($a->comercial === 'En tolerancia') {
            return 'Renovación pendiente. Tienes dos días de tolerancia desde el vencimiento.';
        }

        return null;
    }

    public static function evaluar(object $a, int $now): array
    {
        if ($a->archivado || ($a->bloqueo && $a->bloqueo !== 'Falta de pago')) {
            return [];
        }
        if ($a->suspendido) {
            return $now >= $a->suspendido + 90 * 86400 ? self::archivar($a, $a->suspendido + 90 * 86400) : [];
        }
        if (! $a->vence || $now < $a->vence) {
            return [];
        }
        $cut = $a->vence + ($a->plan ? 172800 : 0);
        if ($now < $cut) {
            return $a->comercial === 'En tolerancia' ? [] : ['comercial' => 'En tolerancia'];
        }
        $changes = ['comercial' => 'Suspendido', 'bloqueo' => 'Falta de pago', 'suspendido' => $cut];
        if ($now >= $cut + 90 * 86400) {
            $changes = self::archivar($a, $cut + 90 * 86400) + $changes;
        }

        return $changes;
    }

    private static function archivar(object $a, int $time): array
    {
        return ['comercial' => 'Archivado', 'archivado' => $time, 'sesiones' => $a->sesiones + 1,
            'revision_baja' => self::fecha($time)->addYearNoOverflow()->timestamp];
    }

    public static function guardar(object $a, array $changes, string $actor, string $action, string $reason, ?string $ref = null, ?int $amount = null): object
    {
        $db = DB::connection('central');
        $changes['revision'] = $a->revision + 1;
        $before = array_intersect_key((array) $a, array_flip(self::CAMPOS));
        $after = array_replace($before, $changes);
        $db->table('historial_local')->insert([
            'local' => $a->local, 'operador' => $actor, 'accion' => $action, 'motivo' => $reason,
            'fecha' => now()->timestamp, 'referencia' => $ref, 'soles' => $amount,
            'antes' => json_encode($before, JSON_THROW_ON_ERROR), 'despues' => json_encode($after, JSON_THROW_ON_ERROR),
        ]);
        $db->table('altas')->where('local', $a->local)->update($changes + ['updated_at' => now()]);

        return (object) array_replace((array) $a, $changes);
    }

    public static function actualizar(object $a): object
    {
        if ($a->estado !== 'Listo' || ! self::evaluar($a, now()->timestamp)) {
            return $a;
        }

        return DB::connection('central')->transaction(function () use ($a) {
            $row = DB::connection('central')->table('altas')->where('local', $a->local)->lockForUpdate()->first();
            $changes = self::evaluar($row, now()->timestamp);

            return $changes ? self::guardar($row, $changes, 'sistema', 'Calendario', 'Vencimiento de plazo') : $row;
        });
    }

    public static function ejecutar(string $local, string $actor, array $data): void
    {
        $db = DB::connection('central');
        try {
            $db->transaction(function () use ($db, $local, $actor, $data) {
                $a = $db->table('altas')->where('local', $local)->where('estado', 'Listo')->lockForUpdate()->first();
                abort_unless($a, 409, 'La preparación debe estar completa.');
                $now = now()->timestamp;
                abort_if($a->revision !== (int) $data['revision'] || self::evaluar($a, $now), 409, 'Actualiza la lista antes de continuar.');
                $action = $data['accion'];
                $reason = trim($data['motivo']);
                $ref = $amount = null;
                abort_if($a->baja_hasta && $a->baja_hasta > $now && $action !== 'Cancelar baja', 409, 'Cancela la autorización de baja antes de continuar.');
                abort_if($a->eliminado, 409, 'El local fue retirado definitivamente.');
                abort_if($a->archivado && ! in_array($action, ['Restaurar', 'Autorizar baja', 'Cancelar baja'], true), 409, 'El local está archivado.');
                switch ($action) {
                    case 'Autorizar baja':
                        abort_unless($a->archivado && $a->revision_baja && $now >= $a->revision_baja && $a->baja_hasta <= $now, 409, 'Revisa el plazo de conservación y las autorizaciones vigentes.');
                        abort_unless($data['dominio'] === $a->dominio, 422, 'El dominio escrito no coincide.');
                        $changes = ['baja_hasta' => $now + 900];
                        break;
                    case 'Cancelar baja':
                        abort_unless($a->archivado && $a->baja_hasta, 409, 'No hay autorización pendiente.');
                        $changes = ['baja_hasta' => null];
                        break;
                    case 'Activar prueba':
                        abort_if($a->comercial !== 'En configuración' || $a->inicio_prueba || $a->plan, 409, 'La prueba no se puede reiniciar.');
                        $changes = ['comercial' => 'En prueba', 'inicio_prueba' => $now, 'vence' => $now + 20 * 86400];
                        break;
                    case 'Suspender':
                        $cause = $data['causa'];
                        abort_if($a->suspendido && ($cause !== 'Seguridad' || $a->bloqueo === 'Seguridad'), 409, 'El local ya está suspendido.');
                        $changes = ['comercial' => 'Suspendido', 'bloqueo' => $cause, 'suspendido' => $now,
                            'sesiones' => $a->sesiones + (int) ($cause === 'Seguridad')];
                        break;
                    case 'Reactivar':
                        abort_unless($a->suspendido, 409, 'El local no está suspendido.');
                        $changes = ['suspendido' => null, 'bloqueo' => null, 'comercial' => $a->plan ? 'Activo' : ($a->inicio_prueba ? 'En prueba' : 'En configuración')];
                        $changes = self::evaluar((object) array_replace((array) $a, $changes), $now) + $changes;
                        abort_if($a->bloqueo === 'Falta de pago' && ($changes['comercial'] ?? '') === 'Suspendido', 409, 'Registra el pago para reactivar.');
                        break;
                    case 'Archivar':
                        abort_if($a->bloqueo === 'Seguridad', 409, 'Primero resuelve el incidente de seguridad.');
                        $changes = self::archivar($a, $now);
                        break;
                    case 'Restaurar':
                    case 'Confirmar pago':
                        if ($action === 'Restaurar' && $a->archivado) {
                            ArchivoLocal::verificar($a);
                        }
                        abort_if(($action === 'Restaurar') !== (bool) $a->archivado, 409, 'Revisa el estado del local.');
                        abort_if(! $a->archivado && $a->bloqueo && $a->bloqueo !== 'Falta de pago', 409, 'Primero levanta el bloqueo manual.');
                        $plan = $data['plan'];
                        $period = $data['periodo'];
                        $ref = strtoupper(trim($data['referencia']));
                        $amount = self::PRECIOS[$plan][$period === 'Mensual' ? 0 : 1];
                        abort_if($amount !== (int) $data['soles'], 422, 'El importe no corresponde al plan.');
                        $base = $a->plan && ! $a->suspendido && ! $a->archivado ? $a->vence : $now;
                        abort_if($base > $now && ($plan !== $a->plan || $period !== $a->periodo), 409, 'El cambio anticipado de plan requiere revisión.');
                        $start = self::fecha($base);
                        $end = $period === 'Mensual' ? $start->addMonthNoOverflow() : $start->addYearNoOverflow();
                        $changes = ['plan' => $plan, 'periodo' => $period, 'comercial' => 'Activo', 'vence' => $end->timestamp,
                            'suspendido' => null, 'bloqueo' => null, 'archivado' => null, 'revision_baja' => null, 'baja_hasta' => null];
                        break;
                    case 'Cambiar subdominio':
                        $host = $data['subdominio'].'.'.config('tenancy.central_domains.0');
                        abort_if($host === $a->dominio || ! filter_var($host, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME), 422, 'Elige otro subdominio válido.');
                        $domains = $db->table('domains');
                        $owner = (clone $domains)->where('domain', $host)->lockForUpdate()->value('tenant_id');
                        abort_if($db->table('dominios_retirados')->where('dominio', $host)->exists() || ($owner && $owner !== $local) || $db->table('altas')->where('dominio', $host)->exists(), 409, 'Subdominio reservado.');
                        // Las filas anteriores permanecen reservadas. Solo altas.dominio recibe tráfico.
                        if (! $owner) {
                            $domains->insert(['domain' => $host, 'tenant_id' => $local, 'created_at' => now(), 'updated_at' => now()]);
                        }
                        $changes = ['dominio' => $host, 'sesiones' => $a->sesiones + 1];
                        break;
                    default:
                        abort(422);
                }
                self::guardar($a, $changes, $actor, $action, $reason, $ref, $amount);
            }, 3);
        } catch (UniqueConstraintViolationException) {
            abort(409,'El pago o subdominio ya está registrado.');
        }
    }
}
