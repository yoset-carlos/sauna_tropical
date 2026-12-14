<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Support\Actor;
use App\Support\InventarioService;
use App\Support\ControlLlaves;
use App\Support\Db;
use App\Support\Rol;
use App\Support\Legacy;
use App\Support\TimerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

/**
 * Consumos de una cuenta: ventas, alquileres y servicios con temporizador.
 *
 * El movimiento de existencias depende del indicador `controla_stock` del
 * producto: se valida y descuenta al registrar un consumo, y se repone al
 * deshacerlo únicamente mientras el producto tenga el control activado.
 */
final class ConsumosController extends Controller
{
    /** POST /consumos */
    public function store(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);

        if (empty($input['ingreso_id'])
            || empty($input['producto_id'])
            || empty($input['cantidad'])
        ) {
            throw ApiException::make('Datos incompletos para el consumo (requiere ingreso_id o reserva_id)', 422);
        }

        foreach (['producto_id','ingreso_id','reserva_id','recurso_id'] as $campo) {
            if (isset($input[$campo]) && (is_bool($input[$campo]) || filter_var($input[$campo], FILTER_VALIDATE_INT) === false || (int)$input[$campo] < 1)) throw ApiException::make('Identificador inválido: '.$campo,422);
        }

        if (is_bool($input['cantidad']) || filter_var($input['cantidad'], FILTER_VALIDATE_INT) === false || (int)$input['cantidad'] < 1 || (int)$input['cantidad'] > 10000) throw ApiException::make('Cantidad inválida',422);

        if (isset($input['duracion_minutos']) && (is_bool($input['duracion_minutos']) || filter_var($input['duracion_minutos'], FILTER_VALIDATE_INT) === false || (int)$input['duracion_minutos'] < 1 || (int)$input['duracion_minutos'] > 1440)) throw ApiException::make('Duración inválida', 422);

        try {
            $consumoId = \Illuminate\Support\Facades\DB::transaction(function () use ($input) {
                ControlLlaves::configuracion(true,true);
                if (!empty($input['ingreso_id'])) {
                    $cuenta=Db::one('SELECT estado FROM ingresos WHERE id=? FOR UPDATE',[$input['ingreso_id']]);
                    if (!$cuenta || !in_array($cuenta['estado'],['ACTIVO','PENDIENTE_PAGO'],true)) throw ApiException::make('La cuenta no admite consumos nuevos',409);
                }
                // 1. Obtener datos del producto
                $producto = Db::one('SELECT * FROM productos WHERE id = ? FOR UPDATE', [$input['producto_id']]);

                if (!$producto || !(bool)$producto['activo']) {
                    throw ApiException::make('Producto no disponible', 404);
                }

                // 2. Determinar precio según tipo
                $precioUnitario = ($producto['tipo'] === 'ALQUILER')
                    ? $producto['precio_alquiler']
                    : $producto['precio_venta'];

                // 3. Validar Stock (regla 1 de D-4). `in_array` sin modo estricto,
                // igual que el legacy: con `categoria_id` NULL ninguna coincide y
                // la validación acaba aplicándose.
                if ((bool) $producto['controla_stock'] && $producto['stock'] < $input['cantidad']) {
                    throw ApiException::make(
                        "Stock insuficiente para '{$producto['nombre']}'. Disponibles: {$producto['stock']}",
                        422
                    );
                }

                if ($producto['tipo']==='SERVICIO') {
                    if (isset($input['recurso_id'])) throw ApiException::make('El recurso se asigna al iniciar el servicio',422);
                    $duracion=(int)($input['duracion_minutos'] ?? $producto['duracion_minutos'] ?? 60);
                    $consumoIds=InventarioService::sesiones((int)$input['ingreso_id'],$producto,(int)$input['cantidad'],(string)($precioUnitario ?? '0.00'),$duracion,Actor::autenticado());
                    $consumoId=$consumoIds[0];
                } else {
                    $consumoId=Db::insert('INSERT INTO consumos (ingreso_id,producto_id,tipo,cantidad,precio_unitario,estado_alquiler) VALUES (?,?,?,?,?,?)',[$input['ingreso_id'],$input['producto_id'],$producto['tipo'],$input['cantidad'],$precioUnitario,$producto['tipo']==='ALQUILER'?'EN_USO':null]);
                    InventarioService::salida((int)$consumoId,(int)$input['ingreso_id'],$producto,(int)$input['cantidad'],Actor::autenticado());
                    $consumoIds=[(int)$consumoId];
                }

                // 6. Actualizar totales del ingreso (solo si hay ingreso_id)
                if (!empty($input['ingreso_id'])) {
                    $this->updateIngresoTotals((int) $input['ingreso_id']);
                }

                return ['id'=>(int)$consumoId,'ids'=>$consumoIds];
            }, 1);
        } catch (ApiException $e) {
            // En el legacy estos errores escapaban del try gracias al `exit` de
            // `Response::error()`, así que nunca se convertían en el 500 genérico.
            throw $e;
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al registrar consumo', 500, Db::mensajeDriver($e));
        }

        return Legacy::success($consumoId, 201);
    }

    /** POST /consumos/iniciar-servicio */
    public function iniciarServicio(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);

        if (empty($input['consumo_id'])) {
            throw ApiException::make('ID de consumo requerido', 422);
        }

        if(is_bool($input['consumo_id']) || filter_var($input['consumo_id'],FILTER_VALIDATE_INT)===false || (int)$input['consumo_id']<1) throw ApiException::make('ID de consumo inválido',422);
        try {
            $ref=Db::one('SELECT ingreso_id FROM servicios_activos WHERE consumo_id=?',[$input['consumo_id']]);
            if(!$ref) throw ApiException::make('Servicio no encontrado',404);
            \Illuminate\Support\Facades\DB::transaction(function () use ($input,$ref): void {
                ControlLlaves::configuracion(true,true);
                $cuenta=Db::one('SELECT estado FROM ingresos WHERE id=? FOR UPDATE',[$ref['ingreso_id']]);
                if(!$cuenta || !in_array($cuenta['estado'],['ACTIVO','PENDIENTE_PAGO'],true)) throw ApiException::make('La cuenta no admite iniciar servicios',409);
                \App\Support\AsignacionServicio::iniciar((int)$input['consumo_id'],(int)$ref['ingreso_id']);
            },3);
        } catch (ApiException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al iniciar servicio', 500, Db::mensajeDriver($e));
        }

        return Legacy::success(['message' => 'Servicio iniciado correctamente']);
    }

    /** GET /consumos/reserva?reserva_id=N */
    public function listByReserva(Request $request): JsonResponse
    {
        $reservaId = $request->query('reserva_id');
        if (!$reservaId) {
            throw ApiException::make('ID de reserva requerido', 422);
        }

        // Siempre vacío en la práctica: `store()` nunca rellena `consumos.reserva_id`.
        return Legacy::success(Db::all('
            SELECT c.*, p.nombre as producto_nombre
            FROM consumos c
            JOIN productos p ON c.producto_id = p.id
            WHERE c.reserva_id = ?
        ', [$reservaId]));
    }

    /** GET /consumos?ingreso_id=N */
    public function listByIngreso(Request $request): JsonResponse
    {
        $ingresoId = $request->query('ingreso_id');
        if (!$ingresoId) {
            throw ApiException::make('ID de ingreso requerido', 422);
        }

        // Sin ORDER BY, igual que el legacy: el orden lo decide el motor.
        return Legacy::success(Db::all('
            SELECT c.*, p.nombre as producto_nombre
            FROM consumos c
            JOIN productos p ON c.producto_id = p.id
            WHERE c.ingreso_id = ?
        ', [$ingresoId]));
    }

    /** GET /consumos/timer?id=N */
    public function getTimer(Request $request): JsonResponse
    {
        $id = $request->query('id');
        if (!$id) {
            throw ApiException::make('ID de consumo requerido', 422);
        }

        $status = TimerService::getTimerStatus((int) $id);
        if (!$status) {
            throw ApiException::make('Timer no encontrado', 404);
        }

        return Legacy::success($status);
    }

    /** GET /ingresos/timers?ingreso_id=N */
    public function listTimersByIngreso(Request $request): JsonResponse
    {
        $ingresoId = $request->query('ingreso_id');
        if (!$ingresoId) {
            throw ApiException::make('ID de ingreso requerido', 422);
        }

        return Legacy::success(TimerService::getActiveTimersByIngreso((int) $ingresoId));
    }

    /** POST /consumos/extender */
    public function extender(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);

        if (empty($input['consumo_id']) || empty($input['minutos'])) {
            throw ApiException::make('Datos incompletos', 422);
        }

        foreach (['consumo_id','minutos'] as $campo) {
            if (is_bool($input[$campo]) || filter_var($input[$campo],FILTER_VALIDATE_INT)===false || (int)$input[$campo]<1) throw ApiException::make('Datos inválidos',422);
        }
        if ((int)$input['minutos']>1440) throw ApiException::make('Duración inválida',422);
        \Illuminate\Support\Facades\DB::transaction(fn()=>\App\Support\AsignacionServicio::extender((int)$input['consumo_id'],(int)$input['minutos']),3);

        return Legacy::success(['message' => 'Tiempo extendido correctamente']);
    }

    /** GET /timers/activos */
    public function getAllActiveTimers(): JsonResponse
    {
        return Legacy::success(TimerService::getAllActiveTimers());
    }

    public function getOperationalTimers(): JsonResponse
    {
        return Legacy::success(TimerService::getOperationalTimers());
    }

    /** POST /consumos/devolver */
    public function devolver(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);

        if (empty($input['consumo_id']) || empty($input['estado'])) {
            throw ApiException::make('ID de consumo y estado requeridos', 422);
        }

        if (is_bool($input['consumo_id']) || filter_var($input['consumo_id'], FILTER_VALIDATE_INT) === false || (int)$input['consumo_id'] < 1) throw ApiException::make('ID de consumo inválido', 422);
        $nuevoEstado = $input['estado'];
        if (!in_array($nuevoEstado, ['DEVUELTO', 'PERDIDO'], true)) {
            throw ApiException::make('Estado inválido. Use DEVUELTO o PERDIDO', 400);
        }

        try {
            $actor=Actor::autenticado();
            $referencia=Db::one('SELECT ingreso_id,producto_id FROM consumos WHERE id=?',[$input['consumo_id']]);
            if(!$referencia) throw ApiException::make('Consumo no encontrado',404);
            $estadoIngreso=\Illuminate\Support\Facades\DB::transaction(function () use ($input, $nuevoEstado,$actor,$referencia): string {
                ControlLlaves::configuracion(true,true);
                $ingreso=Db::one('SELECT * FROM ingresos WHERE id=? FOR UPDATE',[$referencia['ingreso_id']]);
                if(!$ingreso) throw ApiException::make('Ingreso no encontrado',404);
                if(!in_array($ingreso['estado'],['ACTIVO','PENDIENTE_PAGO','PENDIENTE_DEVOLUCION'],true)) throw ApiException::make('La cuenta no admite devoluciones',409);
                $producto=Db::one('SELECT * FROM productos WHERE id=? FOR UPDATE',[$referencia['producto_id']]);
                $consumo=Db::one('SELECT * FROM consumos WHERE id=? FOR UPDATE',[$input['consumo_id']]);
                if(!$consumo || !$producto || (int)$consumo['ingreso_id']!==(int)$referencia['ingreso_id'] || (int)$consumo['producto_id']!==(int)$referencia['producto_id']) throw ApiException::make('El consumo cambió; actualice',409);
                if($consumo['tipo']!=='ALQUILER') throw ApiException::make('Este item no es un alquiler',400);
                if($consumo['estado_alquiler']===$nuevoEstado) return $ingreso['estado'];
                if($consumo['estado_alquiler']!=='EN_USO') throw ApiException::make('El alquiler ya fue resuelto con otro estado',409);
                if($nuevoEstado==='DEVUELTO') InventarioService::reponer($consumo,$producto,$actor,'DEVOLUCION');
                else \Illuminate\Support\Facades\DB::table('inventario_incidencias')->insert(['consumo_id'=>$consumo['id'],'ingreso_id'=>$ingreso['id'],'usuario_id'=>$actor,'tipo'=>'PERDIDO']);
                Db::run('UPDATE consumos SET estado_alquiler=? WHERE id=?',[$nuevoEstado,$input['consumo_id']]);
                ControlLlaves::finalizarSiCorresponde((int)$ingreso['id']);
                return (string)Db::col('SELECT estado FROM ingresos WHERE id=?',[$ingreso['id']]);
            }, 3);
        } catch (ApiException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al procesar devolución', 500, Db::mensajeDriver($e));
        }

        return Legacy::success(['message' => 'Item actualizado a ' . $nuevoEstado,'estado_ingreso'=>$estadoIngreso]);
    }

    /** El trabajador confirma que recibió físicamente todas las prendas pendientes. */
    public function devolverTodos(Request $request): JsonResponse
    {
        $input=json_decode($request->getContent(),true)?:[];
        $id=filter_var($input['ingreso_id']??null,FILTER_VALIDATE_INT);
        if(is_bool($input['ingreso_id']??null) || !$id || ($input['confirmacion_fisica']??null)!==true || !is_array($input['prendas']??null)) throw ApiException::make('Confirme la recepción física de todas las prendas',422);
        $actor=Actor::autenticado();
        $cantidad=\Illuminate\Support\Facades\DB::transaction(function()use($id,$actor,$input){
            ControlLlaves::configuracion(true,true);
            $cuenta=Db::one('SELECT * FROM ingresos WHERE id=? FOR UPDATE',[$id]);
            if(!$cuenta || !in_array($cuenta['estado'],['ACTIVO','PENDIENTE_PAGO','PENDIENTE_DEVOLUCION','FINALIZADO'],true)) throw ApiException::make('La cuenta no admite devoluciones',409);
            if($cuenta['estado']==='FINALIZADO' && !$input['prendas']) throw ApiException::make('Indique las prendas previamente recibidas',409);
            $cantidad=InventarioService::devolverTodos((int)$id,$actor,$input['prendas']);
            ControlLlaves::finalizarSiCorresponde((int)$id);
            return ['cantidad'=>$cantidad,'estado_ingreso'=>Db::col('SELECT estado FROM ingresos WHERE id=?',[$id])];
        },3);
        return Legacy::success($cantidad);
    }

    /**
     * Minutos que Cocina tiene para deshacer un consumo recién agregado.
     *
     * La ficha 06 dice que Cocina deshace «lo recién agregado dentro del flujo
     * actual» y que corregir lo antiguo es de Recepción. Ese «flujo actual» es
     * un concepto de la pantalla, y el servidor no lo ve: el panel de Cocina y
     * el botón de borrar del detalle llaman al MISMO endpoint.
     *
     * La misma ficha admite «una política equivalente verificable», y con lo
     * que hay en la tabla la única disponible es la antigüedad: `consumos` no
     * tiene columna `usuario_id` —comprobado contra el esquema vivo—, así que
     * no se puede preguntar quién lo creó.
     *
     * Diez minutos: un consumo metido por error se detecta en uno o dos, y
     * diez dan margen sin convertir esto en «Cocina borra la tarde entera».
     *
     * Lo que esta política NO consigue, dicho sin rodeos:
     *   · Cocina puede deshacer un consumo reciente que metiera Recepción.
     *   · Cocina no puede deshacer el suyo pasada la ventana; tendrá que
     *     pedírselo a Recepción.
     * Ambos se cierran el día que `consumos` tenga autor.
     */
    private const MINUTOS_PARA_DESHACER = 10;

    /**
     * POST /consumos/delete  ·  DELETE /consumos/{id}
     *
     * El id puede llegar por tres vías distintas y se toman en este orden:
     * cuerpo, query y segmento de la URL. El router legacy resolvía la tercera
     * inyectando `$_GET['id']` antes de llamar al controlador.
     */
    public function destroy(Request $request, ?string $id = null): JsonResponse
    {
        $input = json_decode($request->getContent(), true);
        $id = $input['id'] ?? $request->query('id') ?? $id;

        if (!$id) {
            throw ApiException::make('ID de consumo requerido', 422);
        }

        if (is_bool($id) || filter_var($id, FILTER_VALIDATE_INT) === false || (int)$id < 1) throw ApiException::make('ID de consumo inválido', 422);

        // Quién borra. El middleware de la ruta ya exigió token y uno de los
        // tres roles; aquí solo se distingue si puede corregir lo antiguo.
        $puedeCorregirAntiguos = Rol::tiene(Actor::autenticado(), 'ADMINISTRADOR', 'RECEPCIONISTA');

        try {
            $referencia=Db::one('SELECT ingreso_id,producto_id FROM consumos WHERE id=?',[$id]);
            if(!$referencia) throw ApiException::make('Consumo no encontrado',404);
            $actor=Actor::autenticado();
            \Illuminate\Support\Facades\DB::transaction(function () use ($id, $puedeCorregirAntiguos,$referencia,$actor): void {
                ControlLlaves::configuracion(true,true);
                $ingreso=Db::one('SELECT * FROM ingresos WHERE id=? FOR UPDATE',[$referencia['ingreso_id']]);
                $producto=Db::one('SELECT * FROM productos WHERE id=? FOR UPDATE',[$referencia['producto_id']]);
                $consumo = Db::one('SELECT * FROM consumos WHERE id = ? FOR UPDATE', [$id]);
                if(!$ingreso || !$producto || !$consumo || (int)$consumo['ingreso_id']!==(int)$referencia['ingreso_id'] || (int)$consumo['producto_id']!==(int)$referencia['producto_id']) throw ApiException::make('El consumo cambió; actualice',409);
                if(!in_array($ingreso['estado'],['ACTIVO','PENDIENTE_PAGO'],true)) throw ApiException::make('La cuenta no admite eliminar consumos',409);

                if (!$consumo) {
                    throw ApiException::make('Consumo no encontrado', 404);
                }

                if (!$puedeCorregirAntiguos && !$this->recienAgregado($consumo)) {
                    throw ApiException::make(
                        'Solo se puede deshacer un consumo dentro de los '
                        . self::MINUTOS_PARA_DESHACER
                        . ' minutos siguientes. Pídeselo a recepción.',
                        403
                    );
                }

                $ingresoId = $consumo['ingreso_id'];

                // 1. Si es servicio, eliminar de servicios_activos
                if ($consumo['tipo'] === 'SERVICIO') {
                    Db::run('DELETE FROM servicios_activos WHERE consumo_id = ?', [$id]);
                }

                if($consumo['tipo']==='ALQUILER' && in_array($consumo['estado_alquiler'],['EN_USO','DEVUELTO','PERDIDO'],true)) throw ApiException::make('El alquiler ya resuelto no puede eliminarse.',409);
                InventarioService::reponer($consumo,$producto,$actor,'ANULACION');

                // 3. Eliminar de consumos
                Db::run('DELETE FROM consumos WHERE id = ?', [$id]);

                // 4. Actualizar totales del ingreso. El tipo `int` es el del
                // legacy: un consumo sin `ingreso_id` (creado contra una reserva)
                // provoca aquí un TypeError, que no es una Exception y por tanto
                // escapaba incluso del catch original.
                $this->updateIngresoTotals((int) $ingresoId);
            }, 1);
        } catch (ApiException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al eliminar consumo', 500, Db::mensajeDriver($e));
        }

        return Legacy::success(['message' => 'Consumo eliminado correctamente']);
    }

    /**
     * ¿El consumo entra en la ventana de deshacer?
     *
     * Se compara contra el reloj de MySQL con `TIMESTAMPDIFF` en vez de restar
     * en PHP: `created_at` lo escribe MySQL con su propio `CURRENT_TIMESTAMP`, y
     * este sistema ya arrastra un cálculo que mezcla los dos relojes. Restar
     * aquí con el de PHP volvería a abrir esa puerta.
     */
    private function recienAgregado(array $consumo): bool
    {
        if (empty($consumo['created_at'])) {
            // Sin fecha no se puede afirmar que sea reciente, así que no lo es.
            return false;
        }

        $minutos = Db::col(
            'SELECT TIMESTAMPDIFF(MINUTE, ?, NOW())',
            [$consumo['created_at']]
        );

        return $minutos !== null && (int) $minutos < self::MINUTOS_PARA_DESHACER;
    }

    /**
     * Recalcula los subtotales de la cuenta a partir de sus consumos.
     *
     * Suma `cantidad * precio_unitario` en vez de la columna `total`, que sí
     * existe y es GENERATED —el comentario del legacy dice lo contrario—. Da el
     * mismo número, así que no hay nada observable que corregir.
     *
     * Público porque el legacy lo declara así y otros controladores lo llaman.
     */
    public function updateIngresoTotals(int $ingresoId): void
    {
        // El bloqueo se toma antes de agregar; todos los escritores comparten la fila de cuenta.
        if(!Db::one('SELECT id FROM ingresos WHERE id=? FOR UPDATE',[$ingresoId])) throw ApiException::make('Ingreso no encontrado',404);
        $totales=Db::one("SELECT COALESCE(SUM(CASE WHEN tipo IN ('VENTA','ALQUILER') THEN cantidad * precio_unitario ELSE 0 END),0) consumos, COALESCE(SUM(CASE WHEN tipo NOT IN ('VENTA','ALQUILER') THEN cantidad * precio_unitario ELSE 0 END),0) servicios FROM consumos WHERE ingreso_id=?",[$ingresoId]);
        Db::run('UPDATE ingresos SET subtotal_consumos=?,subtotal_servicios=? WHERE id=?',[$totales['consumos'],$totales['servicios'],$ingresoId]);
    }
}
