<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit;
require __DIR__.'/../../vendor/autoload.php';$app=require __DIR__.'/../../bootstrap/app.php';$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
$copy = getenv('M04_OPERATIONS_COPY') === '1';
$qa = $copy ? 'sauna_m04_qa_operaciones_tmp' : 'sauna_m04_qa';
config(['database.default'=>'mysql','database.connections.mysql.database'=>$qa,'facturacion.habilitado'=>false]);Illuminate\Support\Facades\DB::purge('mysql');$db=Illuminate\Support\Facades\DB::connection();
if($db->selectOne('SELECT DATABASE() n')->n!==$qa)throw new RuntimeException('Solo QA');
$u=new App\Models\Usuario();$u->id=1;auth('api')->setUser($u);
$req=fn($p)=>Illuminate\Http\Request::create('/','POST',[],[],[],['CONTENT_TYPE'=>'application/json'],json_encode($p));
$p=json_decode(base64_decode($argv[2]),true);$action=$argv[1];
try{
 if ($copy && $action === 'caja') {
  $movimientos = (new App\Http\Controllers\CajaController())->getMovimientos(
   Illuminate\Http\Request::create('/caja/movimientos', 'GET')
  )->getData(true)['data'];
  echo json_encode(array_map(static fn ($m) => [
   'ingreso' => (int)$m['ingreso_id'],
   'importe' => (string)$m['monto'],
   'efectivo' => (string)$m['monto_efectivo'],
  ], $movimientos), JSON_THROW_ON_ERROR);
  exit;
 }
 if($copy && in_array($action,['cobrar','anular','agregar'],true)){
  echo json_encode($db->selectOne('SELECT CONNECTION_ID() id'))."\n";flush();
  if(trim((string)fgets(STDIN))!=='GO')throw new RuntimeException('Barrera inválida');
  if ($action === 'anular') {
   echo (new App\Http\Controllers\IngresosController())->anular($req(['id'=>$p['ingreso'],'motivo'=>'QA']))->getStatusCode();
   exit;
  }
  if ($action === 'agregar') {
   echo (new App\Http\Controllers\ConsumosController())->store($req($p))->getStatusCode();
   exit;
  }
  if (!empty($p['interrumpir'])) {
   $db->listen(static function ($query) use ($db) {
    if (preg_match('/INSERT\s+INTO\s+boletas\b/i', $query->sql) && $db->transactionLevel() > 0) {
     echo "INSERTADA\n";flush();
     fgets(STDIN);
     throw new RuntimeException('Se esperaba la interrupción del proceso de QA');
    }
   });
  }
  $response=(new App\Http\Controllers\BoletasController())->processCheckout($req([
   'ingreso_id'=>$p['ingreso'],'monto_efectivo'=>$p['total'],'monto_yape'=>0,'emitir_boleta'=>false,
  ]));
  echo $response->getStatusCode();exit;
 }
 if($action==='setup'){
  $venta = $p['venta'] ?? false;
  $id=$db->table('productos')->insertGetId(['nombre'=>$p['nombre'],'tipo'=>$venta?'VENTA':'ALQUILER','controla_stock'=>1,'stock'=>10,'precio_alquiler'=>1,'precio_venta'=>1,'activo'=>1]);
  $i=(new App\Http\Controllers\IngresosController())->store($req(['cantidad_adultos'=>1,'llaves_entregadas'=>0,'consumos'=>[['producto_id'=>$id,'cantidad'=>2]]]))->getData(true)['data']['id'];
  $c=$db->selectOne('SELECT id FROM consumos WHERE ingreso_id=? AND producto_id=?',[$i,$id])->id;echo json_encode(['producto'=>$id,'ingreso'=>$i,'consumo'=>$c]);exit;
 }
 if($action==='setup_dual'){
  $id=$db->table('productos')->insertGetId(['nombre'=>$p['nombre'],'tipo'=>'SERVICIO','controla_stock'=>0,'stock'=>0,'precio_venta'=>1,'activo'=>1]);
  $r=$db->table('recursos')->insertGetId(['codigo'=>'QA'.substr(bin2hex(random_bytes(8)),0,16),'nombre'=>$p['nombre'],'tipo'=>'SAUNA_FAMILIAR','gestionado_servicio'=>1,'capacidad_maxima'=>1,'precio'=>0,'activo'=>1,'reservable'=>false]);
  $db->table('servicio_recursos')->insert(['producto_id'=>$id,'recurso_id'=>$r]);$ingresos=[];$consumos=[];
  foreach([1,2] as $_){$i=(new App\Http\Controllers\IngresosController())->store($req(['cantidad_adultos'=>1,'llaves_entregadas'=>0]))->getData(true)['data']['id'];$ingresos[]=$i;$consumos[]=(new App\Http\Controllers\ConsumosController())->store($req(['ingreso_id'=>$i,'producto_id'=>$id,'cantidad'=>1,'duracion_minutos'=>30]))->getData(true)['data']['id'];}
  echo json_encode(['producto'=>$id,'recurso'=>$r,'ingresos'=>$ingresos,'consumos'=>$consumos]);exit;
 }
 if($action==='cleanup_dual'){
  if(!$db->table('productos')->where('id',$p['producto'])->where('nombre',$p['nombre'])->exists())throw new RuntimeException('Fixture no coincide');
  foreach($p['ingresos'] as $i){$db->table('servicios_activos')->where('ingreso_id',$i)->delete();$db->table('consumos')->where('ingreso_id',$i)->delete();$db->table('ingreso_detalles_tarifas')->where('ingreso_id',$i)->delete();$db->table('ingresos')->where('id',$i)->delete();}
  $db->table('servicio_recursos')->where('producto_id',$p['producto'])->delete();$db->table('productos')->where('id',$p['producto'])->delete();$db->table('recursos')->where('id',$p['recurso'])->delete();echo 'OK';exit;
 }
 if($action==='setup_timer'){
  $id=$db->table('productos')->insertGetId(['nombre'=>$p['nombre'],'tipo'=>'SERVICIO','controla_stock'=>0,'stock'=>0,'precio_venta'=>1,'activo'=>1]);
  $i=(new App\Http\Controllers\IngresosController())->store($req(['cantidad_adultos'=>1,'llaves_entregadas'=>0]))->getData(true)['data']['id'];
  $r=$db->table('recursos')->insertGetId(['codigo'=>'QA'.substr(bin2hex(random_bytes(8)),0,16),'nombre'=>$p['nombre'],'tipo'=>'SAUNA_FAMILIAR','gestionado_servicio'=>1,'capacidad_maxima'=>1,'precio'=>0,'activo'=>1]);
  $db->table('servicio_recursos')->insert(['producto_id'=>$id,'recurso_id'=>$r]);
  $c=(new App\Http\Controllers\ConsumosController())->store($req(['ingreso_id'=>$i,'producto_id'=>$id,'cantidad'=>1,'duracion_minutos'=>30]))->getData(true)['data']['id'];
  echo json_encode(['producto'=>$id,'ingreso'=>$i,'consumo'=>$c,'recurso'=>$r]);exit;
 }
 if($action==='reservar'){
  $who=$db->selectOne('SELECT CONNECTION_ID() id,@@server_id server_id,@@port port');echo json_encode($who)."\n";flush();if(trim((string)fgets(STDIN))!=='GO')throw new RuntimeException('Barrera inválida');
  $fecha=$db->selectOne("SELECT DATE_FORMAT(NOW(),'%Y-%m-%d') d,TIME_FORMAT(NOW(),'%H:%i:%s') h");
  (new App\Http\Controllers\ReservaController())->store($req(['cliente_id'=>1,'recurso_id'=>$p['recurso'],'fecha'=>$fecha->d,'hora_inicio'=>$fecha->h,'duracion_minutos'=>30]));echo '201';exit;
 }
 if($action==='iniciar'){
  $who=$db->selectOne('SELECT CONNECTION_ID() id,@@server_id server_id,@@port port');echo json_encode($who)."\n";flush();if(trim((string)fgets(STDIN))!=='GO')throw new RuntimeException('Barrera inválida');
  (new App\Http\Controllers\ConsumosController())->iniciarServicio($req(['consumo_id'=>$p['consumo']]));echo '200';exit;
 }
 if($action==='cleanup_timer'){
  if(!$db->table('productos')->where('id',$p['producto'])->where('nombre',$p['nombre'])->exists())throw new RuntimeException('Fixture no coincide');
  $db->table('reservas')->where('recurso_id',$p['recurso'])->delete();
  $db->table('servicios_activos')->where('ingreso_id',$p['ingreso'])->delete();$db->table('consumos')->where('ingreso_id',$p['ingreso'])->delete();$db->table('ingreso_detalles_tarifas')->where('ingreso_id',$p['ingreso'])->delete();$db->table('ingresos')->where('id',$p['ingreso'])->delete();$db->table('servicio_recursos')->where('producto_id',$p['producto'])->delete();$db->table('productos')->where('id',$p['producto'])->delete();$db->table('recursos')->where('id',$p['recurso'])->delete();echo 'OK';exit;
 }
 if($action==='setup_venta'){
  $id=$db->table('productos')->insertGetId(['nombre'=>$p['nombre'],'tipo'=>'VENTA','controla_stock'=>1,'stock'=>1,'precio_venta'=>1,'activo'=>1]);
  $ctrl=new App\Http\Controllers\IngresosController();$ingresos=[];
  foreach([1,2] as $_)$ingresos[]=$ctrl->store($req(['cantidad_adultos'=>1,'llaves_entregadas'=>0]))->getData(true)['data']['id'];
  echo json_encode(['producto'=>$id,'ingresos'=>$ingresos]);exit;
 }
 if($action==='venta'){
  $who=$db->selectOne('SELECT CONNECTION_ID() id,@@server_id server_id,@@port port');echo json_encode($who)."\n";flush();if(trim((string)fgets(STDIN))!=='GO')throw new RuntimeException('Barrera inválida');
  (new App\Http\Controllers\ConsumosController())->store($req(['ingreso_id'=>$p['ingreso'],'producto_id'=>$p['producto'],'cantidad'=>1]));echo '201';exit;
 }
 if($action==='ajustar'){
  $who=$db->selectOne('SELECT CONNECTION_ID() id,@@server_id server_id,@@port port');echo json_encode($who)."\n";flush();if(trim((string)fgets(STDIN))!=='GO')throw new RuntimeException('Barrera inválida');
  (new App\Http\Controllers\ProductoController())->ajustarStock($req(['producto_id'=>$p['producto'],'cantidad'=>1,'tipo_movimiento'=>'INGRESO','motivo'=>'M04 QA']));echo '200';exit;
 }
 if($action==='cleanup_venta'){
  if(!$db->table('productos')->where('id',$p['producto'])->where('nombre',$p['nombre'])->exists())throw new RuntimeException('Fixture no coincide');
  foreach($p['ingresos'] as $i){$db->table('inventario_movimientos')->where('ingreso_id',$i)->delete();$db->table('consumos')->where('ingreso_id',$i)->delete();$db->table('ingreso_detalles_tarifas')->where('ingreso_id',$i)->delete();$db->table('ingresos')->where('id',$i)->delete();}
  $db->table('historial_stock')->where('producto_id',$p['producto'])->delete();$db->table('productos')->where('id',$p['producto'])->delete();echo 'OK';exit;
 }
 if(in_array($action, ['devolver','eliminar'], true)){
  $who=$db->selectOne('SELECT CONNECTION_ID() id,@@server_id server_id,@@port port');echo json_encode($who)."\n";flush();if(trim((string)fgets(STDIN))!=='GO')throw new RuntimeException('Barrera inválida');
  $controller = new App\Http\Controllers\ConsumosController();
  $response = $action === 'eliminar'
      ? $controller->destroy($req(['id'=>$p['consumo']]))
      : $controller->devolver($req(['consumo_id'=>$p['consumo'],'estado'=>$p['estado']]));
  echo $response->getStatusCode();exit;
 }
 if($action==='cleanup'){
  if(!$db->table('productos')->where('id',$p['producto'])->where('nombre',$p['nombre'])->exists())throw new RuntimeException('Fixture no coincide');
  $db->table('inventario_incidencias')->where('ingreso_id',$p['ingreso'])->delete();$db->table('inventario_movimientos')->where('ingreso_id',$p['ingreso'])->delete();
  $db->table('consumos')->where('ingreso_id',$p['ingreso'])->delete();$db->table('ingreso_detalles_tarifas')->where('ingreso_id',$p['ingreso'])->delete();$db->table('ingresos')->where('id',$p['ingreso'])->delete();$db->table('productos')->where('id',$p['producto'])->delete();echo 'OK';exit;
 }
 throw new RuntimeException('Acción desconocida');
}catch(App\Exceptions\ApiException $e){echo $e->status;}
