<?php

declare(strict_types=1);
namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Support\Legacy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

/** Catálogo administrado de recursos físicos y sus servicios compatibles. */
final class RecursosServicioController extends Controller
{
    public function index(): JsonResponse
    {
        $recursos = DB::table('recursos as r')->select('r.*')->selectRaw("(SELECT MAX(sa.hora_fin_estimada) FROM servicios_activos sa WHERE sa.recurso_id=r.id AND sa.estado NOT IN ('FINALIZADO','PENDIENTE') AND sa.hora_fin_estimada>NOW()) AS ocupado_hasta")
            ->selectRaw("EXISTS (SELECT 1 FROM reservas rs WHERE rs.recurso_id=r.id AND rs.estado NOT IN ('CANCELADA','NO_SHOW','COMPLETADA') AND TIMESTAMP(rs.fecha,rs.hora_inicio)<=NOW() AND DATE_ADD(TIMESTAMP(rs.fecha,rs.hora_inicio),INTERVAL rs.duracion_minutos MINUTE)>NOW()) AS reserva_actual")
            ->selectRaw("(SELECT MIN(TIMESTAMP(rs.fecha,rs.hora_inicio)) FROM reservas rs WHERE rs.recurso_id=r.id AND rs.estado NOT IN ('CANCELADA','NO_SHOW','COMPLETADA') AND TIMESTAMP(rs.fecha,rs.hora_inicio)>NOW()) AS proxima_reserva")
            ->orderBy('r.nombre')->get();
        $asociaciones = DB::table('servicio_recursos')->orderBy('producto_id')->get()->groupBy('recurso_id');
        foreach ($recursos as $recurso) {
            $recurso->servicios = ($asociaciones[$recurso->id] ?? collect())->pluck('producto_id')->map(fn ($id) => (int)$id)->all();
            $recurso->estado_disponibilidad = !(bool)$recurso->activo ? 'INACTIVO'
                : ($recurso->ocupado_hasta ? 'OCUPADO'
                : ($recurso->reserva_actual ? 'RESERVADO' : 'LIBRE'));
        }
        return Legacy::success(['recursos'=>$recursos, 'servicios'=>DB::table('productos')->where('tipo','SERVICIO')->where('activo',1)->orderBy('nombre')->get(['id','nombre'])]);
    }

    public function guardar(Request $request): JsonResponse
    {
        $data = Validator::make($request->json()->all(), [
            'id'=>['nullable','integer','min:1'],
            'codigo'=>['required','string','max:20'],
            'nombre'=>['required','string','max:100'],
            'tipo'=>['required','in:SAUNA_FAMILIAR,SAUNA_PAREJA,JACUZZI,DUCHA,SILLON'],
            'activo'=>['required','boolean'],
            'servicios'=>['present','array','max:200'],
            'servicios.*'=>['required','integer','min:1','distinct'],
        ])->validate();
        try {
        $id = DB::transaction(function () use ($data): int {
            $id = (int)($data['id'] ?? 0);
            if ($id) {
                $resource = DB::table('recursos')->where('id',$id)->lockForUpdate()->first();
                if (!$resource) throw ApiException::make('Recurso no encontrado',404);
                if (!(bool)$resource->gestionado_servicio && !empty($data['servicios'])) {
                    $ocupado=DB::selectOne("SELECT id FROM servicios_activos WHERE recurso_id=? AND estado NOT IN ('PENDIENTE','FINALIZADO') AND hora_fin_estimada>NOW() LIMIT 1 FOR UPDATE",[$id]);
                    $solapadas=DB::selectOne("SELECT a.id FROM reservas a JOIN reservas b ON a.recurso_id=b.recurso_id AND a.id<b.id WHERE a.recurso_id=? AND a.estado NOT IN ('CANCELADA','NO_SHOW','COMPLETADA') AND b.estado NOT IN ('CANCELADA','NO_SHOW','COMPLETADA') AND DATE_ADD(TIMESTAMP(a.fecha,a.hora_inicio),INTERVAL a.duracion_minutos MINUTE)>NOW() AND DATE_ADD(TIMESTAMP(b.fecha,b.hora_inicio),INTERVAL b.duracion_minutos MINUTE)>NOW() AND TIMESTAMP(a.fecha,a.hora_inicio)<DATE_ADD(TIMESTAMP(b.fecha,b.hora_inicio),INTERVAL b.duracion_minutos MINUTE) AND TIMESTAMP(b.fecha,b.hora_inicio)<DATE_ADD(TIMESTAMP(a.fecha,a.hora_inicio),INTERVAL a.duracion_minutos MINUTE) LIMIT 1 FOR UPDATE",[$id]);
                    if ($ocupado || $solapadas) throw ApiException::make('Resuelva la ocupación o las reservas solapadas antes de gestionar este recurso.',409);
                }
            }
            $ids = array_map('intval',$data['servicios']);
            sort($ids);
            if ($ids && DB::table('productos')->whereIn('id',$ids)->where('tipo','SERVICIO')->where('activo',1)->count() !== count($ids)) throw ApiException::make('Seleccione servicios activos válidos',422);
            $values=['codigo'=>trim($data['codigo']),'nombre'=>trim($data['nombre']),'tipo'=>$data['tipo'],'activo'=>$data['activo'],'gestionado_servicio'=>$id ? ((bool)$resource->gestionado_servicio || count($ids)>0) : true];
            if ($values['codigo']==='' || $values['nombre']==='') throw ApiException::make('Código y nombre son obligatorios',422);
            if ($id) DB::table('recursos')->where('id',$id)->update($values);
            else $id=(int)DB::table('recursos')->insertGetId($values+['capacidad_maxima'=>1,'duracion_default'=>60,'precio'=>0,'reservable'=>false]);
            DB::table('servicio_recursos')->where('recurso_id',$id)->delete();
            foreach ($ids as $producto) DB::table('servicio_recursos')->insert(['producto_id'=>$producto,'recurso_id'=>$id]);
            return $id;
        },3);
        } catch (\Illuminate\Database\QueryException $e) {
            if (($e->errorInfo[1] ?? null)===1062) throw ApiException::make('El código del recurso ya existe',409);
            throw $e;
        }
        return Legacy::success(['id'=>$id]);
    }
}
