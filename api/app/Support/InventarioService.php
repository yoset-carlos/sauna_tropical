<?php
declare(strict_types=1);
namespace App\Support;
use App\Exceptions\ApiException;
use Illuminate\Support\Facades\DB;
final class InventarioService {
 /** Requiere transacción y bloqueo previo de ingreso y producto. */
 public static function salida(int $consumo,int $ingreso,array $producto,int $cantidad,int $actor):void {
  $control=(bool)$producto['controla_stock'];
  DB::table('consumos')->where('id',$consumo)->update(['stock_origen'=>$control?'DESCONTADO':'SIN_CONTROL']);
  if(!$control)return;
  $actual=(int)$producto['stock'];if($actual<$cantidad)throw ApiException::make('Stock insuficiente',422);
  DB::update('UPDATE productos SET stock = stock - ? WHERE id = ?',[$cantidad,$producto['id']]);
  self::movimiento($producto['id'],$consumo,$ingreso,$actor,'SALIDA',$cantidad,$actual,$actual-$cantidad);
 }
 /** Crea sesiones en bloques, con IDs obtenidos por un lote explícito, sin inferir AUTO_INCREMENT. */
 public static function sesiones(int $ingreso,array $producto,int $cantidad,string $precio,int $duracion,int $actor):array {
  $control=(bool)$producto['controla_stock'];$stock=(int)$producto['stock'];
  if($cantidad<1 || $cantidad>10000 || $duracion<1 || $duracion>1440)throw ApiException::make('Cantidad o duración inválida',422);
  if($control && $stock<$cantidad)throw ApiException::make('Stock insuficiente',422);
  $lote=(string)\Illuminate\Support\Str::uuid();$rows=[];
  for($n=0;$n<$cantidad;$n++)$rows[]=['ingreso_id'=>$ingreso,'producto_id'=>$producto['id'],'tipo'=>'SERVICIO','cantidad'=>1,'precio_unitario'=>$precio,'stock_origen'=>$control?'DESCONTADO':'SIN_CONTROL','lote_sesion'=>$lote,'indice_sesion'=>$n];
  foreach(array_chunk($rows,500) as $chunk)DB::table('consumos')->insert($chunk);
  $ids=DB::table('consumos')->where('lote_sesion',$lote)->orderBy('indice_sesion')->pluck('id')->map(fn($v)=>(int)$v)->all();
  if(count($ids)!==$cantidad)throw new \RuntimeException('No se pudieron identificar todas las sesiones');
  if($control) DB::table('productos')->where('id',$producto['id'])->update(['stock'=>$stock-$cantidad]);
  $timers=[];$movimientos=[];
  foreach($ids as $n=>$id){
   $timers[]=['consumo_id'=>$id,'recurso_id'=>null,'ingreso_id'=>$ingreso,'duracion_original'=>$duracion,'estado'=>'PENDIENTE'];
   if($control)$movimientos[]=['producto_id'=>$producto['id'],'consumo_id'=>$id,'ingreso_id'=>$ingreso,'usuario_id'=>$actor,'tipo'=>'SALIDA','cantidad'=>1,'saldo_anterior'=>$stock-$n,'saldo_posterior'=>$stock-$n-1];
  }
  foreach(array_chunk($timers,500) as $chunk)DB::table('servicios_activos')->insert($chunk);
  foreach(array_chunk($movimientos,500) as $chunk)DB::table('inventario_movimientos')->insert($chunk);
  return $ids;
 }
 /** Producto bloqueado; jamás deducir movimientos de configuración vigente. */
 public static function reponer(array $consumo,array $producto,int $actor,string $tipo):void {
  if($consumo['stock_origen']===null)throw ApiException::make('No hay evidencia de stock de este consumo antiguo. Requiere conciliación administrativa.',409);
  if($consumo['stock_origen']==='SIN_CONTROL')return;
  $previa=DB::table('inventario_movimientos')->where(['consumo_id'=>$consumo['id'],'tipo'=>'SALIDA'])->lockForUpdate()->first();
  if(!$previa || (int)$previa->producto_id!==(int)$producto['id'] || (int)$previa->cantidad!==(int)$consumo['cantidad'])throw ApiException::make('No se encontró el movimiento original de stock.',409);
  if(DB::table('inventario_movimientos')->where('consumo_id',$consumo['id'])->whereIn('tipo',['DEVOLUCION','ANULACION'])->lockForUpdate()->first())throw ApiException::make('El stock ya fue repuesto.',409);
  $actual=(int)$producto['stock'];$cantidad=(int)$previa->cantidad;
  if($actual>2147483647-$cantidad)throw ApiException::make('Stock fuera de límite',422);
  DB::table('productos')->where('id',$producto['id'])->update(['stock'=>$actual+$cantidad]);
  self::movimiento((int)$producto['id'],(int)$consumo['id'],(int)$consumo['ingreso_id'],$actor,$tipo,$cantidad,$actual,$actual+$cantidad);
 }
 /** El trabajador ha confirmado físicamente todas las prendas; ingreso ya bloqueado. */
 public static function devolverTodos(int $ingreso,int $actor,array $confirmadas):int {
  $refs=DB::table('consumos')->where(['ingreso_id'=>$ingreso,'tipo'=>'ALQUILER','estado_alquiler'=>'EN_USO'])->orderBy('producto_id')->orderBy('id')->get();
  $esperadas=[];
  foreach($confirmadas as $item){
   if(!is_array($item) || is_bool($item['id']??null) || is_bool($item['cantidad']??null) || filter_var($item['id']??null,FILTER_VALIDATE_INT)===false || filter_var($item['cantidad']??null,FILTER_VALIDATE_INT)===false || (int)$item['id']<1 || (int)$item['cantidad']<1 || isset($esperadas[(int)$item['id']])) throw ApiException::make('Lista de prendas confirmadas inválida',422);
   $esperadas[(int)$item['id']]=(int)$item['cantidad'];
  }
  if($refs->isEmpty() && $esperadas){
   $resueltas=DB::table('consumos')->where('ingreso_id',$ingreso)->where('tipo','ALQUILER')->where('estado_alquiler','DEVUELTO')->whereIn('id',array_keys($esperadas))->get(['id','cantidad']);
   $anteriores=[];foreach($resueltas as $v)$anteriores[(int)$v->id]=(int)$v->cantidad;ksort($anteriores);ksort($esperadas);
   if($anteriores===$esperadas)return 0;
  }
  $actuales=[];foreach($refs as $ref)$actuales[(int)$ref->id]=(int)$ref->cantidad;
  ksort($actuales);ksort($esperadas);
  if($actuales!==$esperadas)throw ApiException::make('Las prendas pendientes cambiaron; revíselas y confirme de nuevo.',409);
  if($refs->isEmpty())return 0;
  $ids=$refs->pluck('producto_id')->unique()->sort()->values()->all();
  $productos=DB::table('productos')->whereIn('id',$ids)->orderBy('id')->lockForUpdate()->get()->keyBy('id');
  $consumos=DB::table('consumos')->where(['ingreso_id'=>$ingreso,'tipo'=>'ALQUILER','estado_alquiler'=>'EN_USO'])->orderBy('producto_id')->orderBy('id')->lockForUpdate()->get();
  $verificadas=[];foreach($consumos as $c)$verificadas[(int)$c->id]=(int)$c->cantidad;ksort($verificadas);
  if($verificadas!==$esperadas)throw ApiException::make('Las prendas pendientes cambiaron; confirme nuevamente.',409);
  foreach($consumos as $c){
   if(!isset($productos[$c->producto_id]))throw ApiException::make('Producto no encontrado',409);
   $p=(array)$productos[$c->producto_id];self::reponer((array)$c,$p,$actor,'DEVOLUCION');
   if($c->stock_origen==='DESCONTADO')$productos[$c->producto_id]->stock+=(int)$c->cantidad;
   DB::table('consumos')->where('id',$c->id)->where('estado_alquiler','EN_USO')->update(['estado_alquiler'=>'DEVUELTO']);
  }
  return $consumos->count();
 }
 private static function movimiento(int $producto,int $consumo,int $ingreso,int $actor,string $tipo,int $cantidad,int $anterior,int $posterior):void {
  DB::table('inventario_movimientos')->insert(['producto_id'=>$producto,'consumo_id'=>$consumo,'ingreso_id'=>$ingreso,'usuario_id'=>$actor,'tipo'=>$tipo,'cantidad'=>$cantidad,'saldo_anterior'=>$anterior,'saldo_posterior'=>$posterior]);
 }
}
