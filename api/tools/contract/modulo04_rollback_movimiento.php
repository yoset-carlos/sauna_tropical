<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit;
require __DIR__.'/../../vendor/autoload.php';$app=require __DIR__.'/../../bootstrap/app.php';$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['database.default'=>'mysql','database.connections.mysql.database'=>'sauna_m04_qa','facturacion.habilitado'=>false]);Illuminate\Support\Facades\DB::purge('mysql');$db=Illuminate\Support\Facades\DB::connection();
if($db->selectOne('SELECT DATABASE() n')->n!=='sauna_m04_qa')throw new RuntimeException('Solo QA');
$u=new App\Models\Usuario();$u->id=1;auth('api')->setUser($u);
$req=fn($p)=>Illuminate\Http\Request::create('/','POST',[],[],[],['CONTENT_TYPE'=>'application/json'],json_encode($p));
$db->beginTransaction();
try{
 $producto=$db->table('productos')->insertGetId(['nombre'=>'M04-rollback-'.bin2hex(random_bytes(6)),'tipo'=>'VENTA','controla_stock'=>1,'stock'=>3,'precio_venta'=>1,'activo'=>1]);
 $ingreso=(new App\Http\Controllers\IngresosController())->store($req(['cantidad_adultos'=>1,'llaves_entregadas'=>0]))->getData(true)['data']['id'];
 $before=$db->selectOne('SELECT subtotal_consumos,total FROM ingresos WHERE id=?',[$ingreso]);$fail=true;$injected=false;
 $db->listen(static function($q)use(&$fail,&$injected){if($fail && str_contains(strtolower($q->sql),'insert into `inventario_movimientos`')){$fail=false;$injected=true;throw new RuntimeException('Fallo QA tras movimiento');}});
 try{(new App\Http\Controllers\ConsumosController())->store($req(['ingreso_id'=>$ingreso,'producto_id'=>$producto,'cantidad'=>1]));throw new RuntimeException('No falló');}
 catch(App\Exceptions\ApiException $e){if($e->status!==500 || !$injected)throw $e;}
 $after=$db->selectOne('SELECT subtotal_consumos,total FROM ingresos WHERE id=?',[$ingreso]);
 if((int)$db->table('productos')->where('id',$producto)->value('stock')!==3 || $db->table('consumos')->where('ingreso_id',$ingreso)->count() || $db->table('inventario_movimientos')->where('ingreso_id',$ingreso)->count() || $before!=$after)throw new RuntimeException('Rollback incompleto');
 echo "PASS: fallo después de insertar movimiento revierte stock, consumo, movimiento e importes\n";
}finally{$db->rollBack();}
