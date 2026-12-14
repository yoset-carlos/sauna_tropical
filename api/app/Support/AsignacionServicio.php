<?php

declare(strict_types=1);
namespace App\Support;

use App\Exceptions\ApiException;
use Illuminate\Support\Facades\DB;

/** Se invoca dentro de la transacción, después de bloquear el ingreso. */
final class AsignacionServicio
{
    public static function iniciar(int $consumoId, int $ingresoId): void
    {
        $ref=DB::table('servicios_activos as sa')->join('consumos as c','c.id','=','sa.consumo_id')->where('sa.consumo_id',$consumoId)->first(['sa.*','c.producto_id']);
        if (!$ref || (int)$ref->ingreso_id!==$ingresoId) throw ApiException::make('Servicio no encontrado',404);
        $ids=$ref->recurso_id!==null ? [(int)$ref->recurso_id] : DB::table('servicio_recursos')->where('producto_id',$ref->producto_id)->orderBy('recurso_id')->pluck('recurso_id')->map(fn($v)=>(int)$v)->all();
        if (!$ids) throw ApiException::make('El servicio no tiene recursos compatibles configurados.',409);
        $recursos=DB::table('recursos')->whereIn('id',$ids)->orderBy('id')->lockForUpdate()->get();
        $timer=DB::table('servicios_activos')->where('consumo_id',$consumoId)->lockForUpdate()->first();
        if (!$timer || (int)$timer->ingreso_id!==$ingresoId) throw ApiException::make('Servicio no encontrado',404);
        if ($timer->estado==='EN_CURSO') return;
        if ($timer->estado!=='PENDIENTE' || (int)$timer->duracion_original<1) throw ApiException::make('El servicio no está pendiente',409);
        foreach ($recursos as $recurso) {
            if (!(bool)$recurso->activo) continue;
            if (!(bool)$recurso->gestionado_servicio && $ref->recurso_id!==null) {
                DB::update("UPDATE servicios_activos SET estado='EN_CURSO',hora_inicio=NOW(),hora_fin_estimada=DATE_ADD(NOW(),INTERVAL ? MINUTE) WHERE consumo_id=? AND estado='PENDIENTE'",[$timer->duracion_original,$consumoId]);
                return;
            }
            if ($ref->recurso_id===null && !DB::table('servicio_recursos')->where('producto_id',$ref->producto_id)->where('recurso_id',$recurso->id)->lockForUpdate()->first()) continue;
            $ocupado=DB::selectOne("SELECT id FROM servicios_activos WHERE recurso_id=? AND consumo_id<>? AND estado NOT IN ('FINALIZADO','PENDIENTE') AND hora_fin_estimada>NOW() LIMIT 1 FOR UPDATE",[$recurso->id,$consumoId]);
            $reserva=DB::selectOne("SELECT id FROM reservas WHERE recurso_id=? AND estado NOT IN ('CANCELADA','NO_SHOW','COMPLETADA') AND (? IS NULL OR id<>?) AND TIMESTAMP(fecha,hora_inicio)<DATE_ADD(NOW(),INTERVAL ? MINUTE) AND DATE_ADD(TIMESTAMP(fecha,hora_inicio),INTERVAL duracion_minutos MINUTE)>NOW() LIMIT 1 FOR UPDATE",[$recurso->id,$timer->reserva_origen_id,$timer->reserva_origen_id,$timer->duracion_original]);
            if ($ocupado || $reserva) continue;
            DB::update("UPDATE servicios_activos SET recurso_id=?,estado='EN_CURSO',hora_inicio=NOW(),hora_fin_estimada=DATE_ADD(NOW(),INTERVAL ? MINUTE) WHERE consumo_id=? AND estado='PENDIENTE'",[$recurso->id,$timer->duracion_original,$consumoId]);
            return;
        }
        throw ApiException::make('No hay recursos compatibles disponibles para este servicio.',409);
    }
    public static function extender(int $consumoId, int $minutos): void
    {
        $ref=DB::table('servicios_activos')->where('consumo_id',$consumoId)->first(['ingreso_id','recurso_id']);
        if (!$ref || $ref->recurso_id===null) throw ApiException::make('Servicio sin recurso asignado',409);
        ControlLlaves::configuracion(true,true);
        if (!DB::table('ingresos')->where('id',$ref->ingreso_id)->lockForUpdate()->first()) throw ApiException::make('Ingreso no encontrado',404);
        $recurso=DB::table('recursos')->where('id',$ref->recurso_id)->lockForUpdate()->first();
        if (!$recurso) throw ApiException::make('Recurso no encontrado',409);
        $timer=DB::table('servicios_activos')->where('consumo_id',$consumoId)->lockForUpdate()->first();
        if (!$timer || (int)$timer->recurso_id!==(int)$ref->recurso_id) throw ApiException::make('El servicio cambió; actualice',409);
        if (!(bool)$recurso->gestionado_servicio) { DB::update('UPDATE servicios_activos SET hora_fin_estimada=DATE_ADD(hora_fin_estimada,INTERVAL ? MINUTE) WHERE consumo_id=?',[$minutos,$consumoId]); return; }
        $vigente=DB::selectOne("SELECT id FROM servicios_activos WHERE consumo_id=? AND estado NOT IN ('PENDIENTE','FINALIZADO') AND hora_fin_estimada>NOW() FOR UPDATE",[$consumoId]);
        if (!$vigente) throw ApiException::make('No se puede extender un servicio vencido o finalizado',409);
        $otro=DB::selectOne("SELECT id FROM servicios_activos WHERE recurso_id=? AND consumo_id<>? AND estado NOT IN ('PENDIENTE','FINALIZADO') AND hora_inicio<DATE_ADD(?,INTERVAL ? MINUTE) AND hora_fin_estimada>? LIMIT 1 FOR UPDATE",[$timer->recurso_id,$consumoId,$timer->hora_fin_estimada,$minutos,$timer->hora_fin_estimada]);
        $reserva=DB::selectOne("SELECT id FROM reservas WHERE recurso_id=? AND estado NOT IN ('CANCELADA','NO_SHOW','COMPLETADA') AND (? IS NULL OR id<>?) AND TIMESTAMP(fecha,hora_inicio)<DATE_ADD(?,INTERVAL ? MINUTE) AND DATE_ADD(TIMESTAMP(fecha,hora_inicio),INTERVAL duracion_minutos MINUTE)>? LIMIT 1 FOR UPDATE",[$timer->recurso_id,$timer->reserva_origen_id,$timer->reserva_origen_id,$timer->hora_fin_estimada,$minutos,$timer->hora_fin_estimada]);
        if ($otro || $reserva) throw ApiException::make('La extensión coincide con otra ocupación o reserva',409);
        DB::update('UPDATE servicios_activos SET hora_fin_estimada=DATE_ADD(hora_fin_estimada,INTERVAL ? MINUTE) WHERE consumo_id=?',[$minutos,$consumoId]);
    }

}
