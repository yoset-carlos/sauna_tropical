<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit;
require __DIR__.'/../../vendor/autoload.php';$app=require __DIR__.'/../../bootstrap/app.php';$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['database.default'=>'mysql','database.connections.mysql.database'=>'sauna_m04_qa','facturacion.habilitado'=>false]);Illuminate\Support\Facades\DB::purge('mysql');$db=Illuminate\Support\Facades\DB::connection();
if($db->selectOne('SELECT DATABASE() n')->n!=='sauna_m04_qa')throw new RuntimeException('Solo QA');
$u=new App\Models\Usuario();$u->id=1;auth('api')->setUser($u);
$req=fn($p)=>Illuminate\Http\Request::create('/','POST',[],[],[],['CONTENT_TYPE'=>'application/json'],json_encode($p));
$db->beginTransaction();try{
 $p=$db->table('productos')->insertGetId(['nombre'=>'M04-valida-'.bin2hex(random_bytes(6)),'tipo'=>'SERVICIO','controla_stock'=>1,'stock'=>10,'precio_venta'=>1,'activo'=>1]);
 $i=(new App\Http\Controllers\IngresosController())->store($req(['cantidad_adultos'=>1,'llaves_entregadas'=>0]))->getData(true)['data']['id'];$c=new App\Http\Controllers\ConsumosController();
 $cases=[['producto_id'=>true,'ingreso_id'=>$i,'cantidad'=>1],['producto_id'=>$p,'ingreso_id'=>$i,'cantidad'=>1.5],['producto_id'=>$p,'ingreso_id'=>$i,'cantidad'=>0],['producto_id'=>$p,'ingreso_id'=>$i,'cantidad'=>1,'recurso_id'=>999999999],['producto_id'=>$p,'ingreso_id'=>$i,'cantidad'=>1,'recurso_id'=>1,'duracion_minutos'=>-1]];
 foreach($cases as $case){try{$c->store($req($case));throw new RuntimeException('Aceptó entrada inválida: '.json_encode($case));}catch(App\Exceptions\ApiException $e){if($e->status!==422)throw $e;}}
 try{$c->devolver($req(['consumo_id'=>true,'estado'=>'DEVUELTO']));throw new RuntimeException('Aceptó ID booleano');}catch(App\Exceptions\ApiException $e){if($e->status!==422)throw $e;}
 if((int)$db->table('productos')->where('id',$p)->value('stock')!==10 || $db->table('consumos')->where('ingreso_id',$i)->count() || $db->table('inventario_movimientos')->where('ingreso_id',$i)->count())throw new RuntimeException('Entrada inválida alteró datos');
 echo "PASS: cinco entradas de consumo y ID booleano rechazados sin efectos\n";
}finally{$db->rollBack();}
