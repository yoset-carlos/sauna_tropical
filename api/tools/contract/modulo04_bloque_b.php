<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit;
require __DIR__.'/../../vendor/autoload.php';$app=require __DIR__.'/../../bootstrap/app.php';$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['database.default'=>'mysql','database.connections.mysql.database'=>'sauna_m04_qa']);Illuminate\Support\Facades\DB::purge('mysql');$db=Illuminate\Support\Facades\DB::connection();
if($db->selectOne('SELECT DATABASE() n')->n!=='sauna_m04_qa')throw new RuntimeException('Solo QA');
$u=new App\Models\Usuario();$u->id=1;auth('api')->setUser($u);
$req=fn($p)=>Illuminate\Http\Request::create('/','POST',[],[],[],['CONTENT_TYPE'=>'application/json'],json_encode($p));
$db->beginTransaction();
try{
 $db->update("UPDATE productos SET tipo='ALQUILER',controla_stock=1,stock=10,precio_alquiler=1 WHERE id=1");
 $i=(new App\Http\Controllers\IngresosController())->store($req(['cantidad_adultos'=>1,'llaves_entregadas'=>0,'consumos'=>[['producto_id'=>1,'cantidad'=>2]]]))->getData(true)['data']['id'];
 $c=(array)$db->selectOne('SELECT * FROM consumos WHERE ingreso_id=? AND producto_id=1',[$i]);
 if((int)$db->selectOne('SELECT stock FROM productos WHERE id=1')->stock!==8 || $c['stock_origen']!=='DESCONTADO')throw new RuntimeException('Salida no registrada');
 $controller=new App\Http\Controllers\ConsumosController();
 $controller->devolver($req(['consumo_id'=>$c['id'],'estado'=>'DEVUELTO']));$controller->devolver($req(['consumo_id'=>$c['id'],'estado'=>'DEVUELTO']));
 if((int)$db->selectOne('SELECT stock FROM productos WHERE id=1')->stock!==10)throw new RuntimeException('Reposición duplicada o ausente');
 try{$controller->devolver($req(['consumo_id'=>$c['id'],'estado'=>'PERDIDO']));throw new RuntimeException('Aceptó transición incompatible');}catch(App\Exceptions\ApiException $e){if($e->status!==409)throw $e;}
 if((int)$db->selectOne('SELECT COUNT(*) n FROM inventario_movimientos WHERE consumo_id=?',[$c['id']])->n!==2)throw new RuntimeException('Movimientos incorrectos');
 $j=(new App\Http\Controllers\IngresosController())->store($req(['cantidad_adultos'=>1,'llaves_entregadas'=>0,'consumos'=>[['producto_id'=>1,'cantidad'=>2]]]))->getData(true)['data']['id'];
 $d=(array)$db->selectOne('SELECT * FROM consumos WHERE ingreso_id=?',[$j]);
 $controller->devolver($req(['consumo_id'=>$d['id'],'estado'=>'PERDIDO']));
 if((int)$db->selectOne('SELECT stock FROM productos WHERE id=1')->stock!==8)throw new RuntimeException('Pérdida alteró stock');
 if((int)$db->selectOne('SELECT COUNT(*) n FROM inventario_incidencias WHERE consumo_id=? AND usuario_id=1',[$d['id']])->n!==1)throw new RuntimeException('Pérdida sin rastro');
 $db->update("UPDATE productos SET controla_stock=0 WHERE id=1");
 $k=(new App\Http\Controllers\IngresosController())->store($req(['cantidad_adultos'=>1,'llaves_entregadas'=>0,'consumos'=>[['producto_id'=>1,'cantidad'=>2]]]))->getData(true)['data']['id'];
 $e=(array)$db->selectOne('SELECT * FROM consumos WHERE ingreso_id=?',[$k]);
 $controller->devolver($req(['consumo_id'=>$e['id'],'estado'=>'DEVUELTO']));
 if((int)$db->selectOne('SELECT stock FROM productos WHERE id=1')->stock!==8 || (int)$db->selectOne('SELECT COUNT(*) n FROM inventario_movimientos WHERE consumo_id=?',[$e['id']])->n!==0)throw new RuntimeException('Movimiento artificial sin control');
 $db->update("UPDATE productos SET controla_stock=1,stock=10 WHERE id=1");
 $l=(new App\Http\Controllers\IngresosController())->store($req(['cantidad_adultos'=>1,'llaves_entregadas'=>0,'consumos'=>[['producto_id'=>1,'cantidad'=>2]]]))->getData(true)['data']['id'];
 $h=(array)$db->selectOne('SELECT * FROM consumos WHERE ingreso_id=?',[$l]);
 $db->update('UPDATE consumos SET stock_origen=NULL WHERE id=?',[$h['id']]);
 try{$controller->devolver($req(['consumo_id'=>$h['id'],'estado'=>'DEVUELTO']));throw new RuntimeException('Aceptó retorno histórico sin evidencia');}catch(App\Exceptions\ApiException $e){if($e->status!==409)throw $e;}
 if((int)$db->selectOne('SELECT stock FROM productos WHERE id=1')->stock!==8 || $db->selectOne('SELECT estado_alquiler FROM consumos WHERE id=?',[$h['id']])->estado_alquiler!=='EN_USO')throw new RuntimeException('Histórico sin evidencia alterado');
 try{$controller->devolverTodos($req(['ingreso_id'=>$l]));throw new RuntimeException('Aceptó lote sin confirmación');}catch(App\Exceptions\ApiException $e){if($e->status!==422)throw $e;}
 try{$controller->devolverTodos($req(['ingreso_id'=>$l,'confirmacion_fisica'=>true,'prendas'=>[['id'=>$h['id'],'cantidad'=>2]]]));throw new RuntimeException('Aceptó lote histórico sin evidencia');}catch(App\Exceptions\ApiException $e){if($e->status!==409)throw $e;}
 $db->update("UPDATE consumos SET stock_origen='DESCONTADO' WHERE id=?",[$h['id']]);
 $controller->devolverTodos($req(['ingreso_id'=>$l,'confirmacion_fisica'=>true,'prendas'=>[['id'=>$h['id'],'cantidad'=>2]]]));
 $controller->devolverTodos($req(['ingreso_id'=>$l,'confirmacion_fisica'=>true,'prendas'=>[['id'=>$h['id'],'cantidad'=>2]]]));
 if((int)$db->selectOne('SELECT stock FROM productos WHERE id=1')->stock!==10)throw new RuntimeException('Devolución en lote no es idempotente');
 echo "PASS: entrega, retorno, pérdida, histórico y lote confirmado\n";
}finally{$db->rollBack();}
