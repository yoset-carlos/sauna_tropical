<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Support\CicloLocal;
use App\Support\Rol;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Stancl\Tenancy\Exceptions\TenantCouldNotBeIdentifiedOnDomainException;
use Stancl\Tenancy\Resolvers\DomainTenantResolver;
use Symfony\Component\HttpFoundation\Response;

final class LocalPorDominio
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->is('central', 'central/*')) {
            if (! config('tenancy.enabled') || $request->getHost() !== config('tenancy.central_domains.0')) {
                return response()->json([], 404);
            }
            if ($preflight = OrigenPorLocal::verificar($request)) {
                return $preflight;
            }
            if (! $request->is('central/login')) {
                $op = DB::table('operadores')->where('sesion', hash('sha256', (string) $request->bearerToken()))
                    ->where('vence', '>', time())->value('usuario');
                abort_unless($op, 401, 'Inicie sesión en el panel.');
                $request->attributes->set('operador', $op);
            }

            $response = $next($request);
            $response->headers->set('Cache-Control', 'no-store, private');
            return $response;
        }
        if (! config('tenancy.enabled')) {
            return $next($request);
        }

        $host = $request->getHost();
        if (in_array($host, config('tenancy.central_domains'), true)) {
            return response()->json(['message' => 'Ruta de local no disponible.'], 404);
        }

        try {
            try {
                $local = app(DomainTenantResolver::class)->resolve($host);
                $alta = null;
                if ($local->solicitud) {
                    $alta = DB::table('altas')->where('solicitud', $local->solicitud)->where('local', $local->getTenantKey())->first();
                    if (! $alta || $alta->estado !== 'Listo') {
                        return response()->json([], 503);
                    }
                    $alta = CicloLocal::actualizar($alta);
                    $request->attributes->set('alta', $alta);
                }
                if ($host !== ($alta->dominio ?? $local->getTenantKey().'.'.config('tenancy.central_domains.0'))) {
                    return response()->json(['message' => 'Dominio no autorizado.'], 404);
                }
                if ($preflight = OrigenPorLocal::verificar($request)) {
                    return $preflight;
                }
                if ($alta && ($alta->archivado || $alta->bloqueo === 'Seguridad')) {
                    return response()->json(['error' => ['message' => 'Acceso restringido. Contacta con MYN Systems.']], 401);
                }
                if ($request->is('auth/identidad') && $request->isMethod('GET')) {
                    $identity = DB::table('altas')->where('local', $local->id)->first(['nombre', 'logo']);

                    return response()->json($identity ?? ['nombre' => 'Sauna'])->header('Cache-Control', 'no-store');
                }
                tenancy()->initialize($local);
                $actual = DB::selectOne('SELECT DATABASE() AS nombre')->nombre;
                if ($actual !== $local->database()->getName() || $actual === config('database.connections.central.database')) {
                    throw new \RuntimeException('Conexión de local incorrecta.');
                }
            } catch (TenantCouldNotBeIdentifiedOnDomainException) {
                return response()->json(['message' => 'Local desconocido.'], 404);
            } catch (\Throwable $error) {
                report($error);

                return response()->json(['message' => 'Local no disponible.'], 503);
            }

            if (! $request->is('auth/login', 'health') && ! auth('api')->check()) {
                if ($request->attributes->get('sesion_reemplazada')) {
                    return response()->json(['code' => 'SESSION_REPLACED', 'message' => 'Sesión finalizada.'], 401);
                }
                return response()->json(['message' => 'Sesión de local requerida.'], 401);
            }

            if (! $request->is('auth/login', 'health', 'auth/primer-acceso') && auth('api')->user()?->temporal_emitida !== null) {
                return response()->json(['message' => 'Cambie su contraseña.'], 403);
            }
            if ($request->is('suscripcion/estado') && $request->isMethod('GET')) {
                return response()->json(['comercial' => $alta->comercial ?? null, 'vence' => $alta->vence ?? null,
                    'suspendido' => $alta->suspendido ?? null, 'prueba' => isset($alta->inicio_prueba) && ! $alta->plan,
                    'admin' => Rol::tiene(auth('api')->id(), 'ADMINISTRADOR'),
                    'cierre' => Rol::tiene(auth('api')->id(), 'ADMINISTRADOR', 'RECEPCIONISTA'),
                    'aviso' => CicloLocal::aviso($alta, now()->timestamp)])->header('Cache-Control', 'no-store');
            }
            if ($alta?->comercial === 'En configuración' && ! $request->isMethod('GET')
                && $request->is('ingresos', 'ingresos/*', 'consumos', 'consumos/*', 'checkout', 'caja/*', 'boletas/*', 'reservas', 'reservas/*')) {
                return response()->json(['error' => ['message' => 'Activa la prueba o el plan antes de operar.']], 403);
            }
            if ($alta?->suspendido && ! $request->is('auth/login', 'auth/primer-acceso', 'health')) {
                $uid = auth('api')->id();
                $read = $request->isMethod('GET') && Rol::tiene($uid, 'ADMINISTRADOR') && $request->is(
                    'dashboard/metrics', 'dashboard/ventas', 'dashboard/graficos', 'reportes/*', 'productos', 'productos/alertas',
                    'clientes/search', 'caja/movimientos', 'caja/sesiones', 'caja/sesion-detalle', 'empresa', 'categorias', 'boletas/detalle', 'boletas/items'
                );
                $close = Rol::tiene($uid, 'ADMINISTRADOR', 'RECEPCIONISTA') && (
                    ($request->isMethod('POST') && $request->is('checkout', 'llaves/devolver', 'ingresos/devolver-llaves',
                        'consumos/devolver', 'consumos/devolver-todos', 'caja/contar', 'caja/cerrar'))
                    || ($request->isMethod('GET') && $request->is('ingresos/activos', 'llaves/asignaciones', 'llaves/permisos', 'llaves/config', 'consumos', 'caja/sesion-actual'))
                );
                if ($close && $request->isMethod('POST') && $request->is('caja/*')) {
                    $close = DB::table('sesiones_caja')->where('estado', 'ABIERTA')
                        ->whereRaw('UNIX_TIMESTAMP(fecha_apertura) < ?', [$alta->suspendido])->exists();
                } elseif ($close && ! $request->is('ingresos/activos', 'llaves/permisos', 'llaves/config', 'caja/sesion-actual')) {
                    $input = $request->isMethod('GET') ? $request->query() : (json_decode($request->getContent(), true) ?: []);
                    $id = $input['ingreso_id'] ?? null;
                    if ($request->is('consumos/devolver')) {
                        $consumo = filter_var($input['consumo_id'] ?? null, FILTER_VALIDATE_INT);
                        $id = $consumo ? DB::table('consumos')->where('id', $consumo)->value('ingreso_id') : null;
                    }
                    $close = filter_var($id, FILTER_VALIDATE_INT) && DB::table('ingresos')->where('id', $id)
                        ->whereIn('estado', ['ACTIVO', 'PENDIENTE_PAGO', 'PENDIENTE_DEVOLUCION'])
                        ->whereRaw('UNIX_TIMESTAMP(fecha_ingreso) < ?', [$alta->suspendido])->exists();
                }
                if ($request->isMethod('POST')) {
                    logger()->info('Cierre durante suspensión', [
                        'local' => $alta->local, 'usuario' => $uid, 'ruta' => $request->path(),
                        'permitido' => $close, 'hora' => now()->timestamp,
                    ]);
                }
                if (! $read && ! $close) {
                    return response()->json(['error' => ['message' => 'Local suspendido. Operación no permitida.']],403);
                }
            }

            return $next($request);
        } finally {
            tenancy()->end();
            DomainTenantResolver::$currentDomain = null;
        }
    }
}
