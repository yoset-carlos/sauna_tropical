<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit;
require __DIR__.'/../../vendor/autoload.php';$app=require __DIR__.'/../../bootstrap/app.php';$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['database.default'=>'mysql','database.connections.mysql.database'=>'sauna_m04_qa','facturacion.habilitado'=>false]);Illuminate\Support\Facades\DB::purge('mysql');$db=Illuminate\Support\Facades\DB::connection();
if($db->selectOne('SELECT DATABASE() n')->n!=='sauna_m04_qa')throw new RuntimeException('Solo QA');
$u=new App\Models\Usuario();$u->id=1;auth('api')->setUser($u);
$req=fn($p)=>Illuminate\Http\Request::create('/','POST',[],[],[],['CONTENT_TYPE'=>'application/json'],json_encode($p));
$db->beginTransaction();try{
 $p=$db->table('productos')->insertGetId(['nombre'=>'M04-reversion-'.bin2hex(random_bytes(6)),'tipo'=>'VENTA','controla_stock'=>1,'stock'=>5,'precio_venta'=>1,'activo'=>1]);
 $i=(new App\Http\Controllers\IngresosController())->store($req(['cantidad_adultos'=>1,'llaves_entregadas'=>0,'consumos'=>[['producto_id'=>$p,'cantidad'=>2]]]))->getData(true)['data']['id'];
 $id=$db->table('consumos')->where('ingreso_id',$i)->value('id');$db->table('productos')->where('id',$p)->update(['controla_stock'=>0]);
 $c=new App\Http\Controllers\ConsumosController();$c->destroy($req(['id'=>$id]));
 try{$c->destroy($req(['id'=>$id]));throw new RuntimeException('Aceptó doble eliminación');}catch(App\Exceptions\ApiException $e){if($e->status!==404)throw $e;}
 if((int)$db->table('productos')->where('id',$p)->value('stock')!==5 || $db->table('inventario_movimientos')->where('consumo_id',$id)->where('tipo','ANULACION')->count()!==1)throw new RuntimeException('Reversión incorrecta');
 echo "PASS: reversión original pese a cambio de control y rechazo de doble eliminación\n";
}finally{$db->rollBack();}
