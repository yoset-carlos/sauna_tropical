<?php
declare(strict_types=1);if(PHP_SAPI!=='cli')exit;
require __DIR__.'/../../vendor/autoload.php';$app=require __DIR__.'/../../bootstrap/app.php';$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['database.default'=>'mysql','database.connections.mysql.database'=>'sauna_m04_qa']);Illuminate\Support\Facades\DB::purge('mysql');$db=Illuminate\Support\Facades\DB::connection();if($db->selectOne('SELECT DATABASE() n')->n!=='sauna_m04_qa')throw new RuntimeException('Solo QA');
$u=new App\Models\Usuario();$u->id=1;auth('api')->setUser($u);$req=fn($p)=>Illuminate\Http\Request::create('/','POST',[],[],[],['CONTENT_TYPE'=>'application/json'],json_encode($p));
$db->beginTransaction();try{
 $p=$db->table('productos')->insertGetId(['nombre'=>'M04-totales-'.bin2hex(random_bytes(6)),'tipo'=>'VENTA','controla_stock'=>0,'stock'=>0,'precio_venta'=>0.1,'activo'=>1]);
 $i=(new App\Http\Controllers\IngresosController())->store($req(['cantidad_adultos'=>1,'llaves_entregadas'=>0]))->getData(true)['data']['id'];$enabled=false;$count=0;
 $db->listen(static function($q)use(&$enabled,&$count){if($enabled)$count++;});$result=[];
 foreach([1,20,100] as $n){$db->table('consumos')->where('ingreso_id',$i)->delete();for($j=0;$j<$n;$j++)$db->table('consumos')->insert(['ingreso_id'=>$i,'producto_id'=>$p,'tipo'=>'VENTA','cantidad'=>1,'precio_unitario'=>'0.10','stock_origen'=>'SIN_CONTROL']);
  $times=[];$counts=[];for($x=0;$x<20;$x++){$count=0;$enabled=true;$t=microtime(true);(new App\Http\Controllers\ConsumosController())->updateIngresoTotals((int)$i);$times[]=(microtime(true)-$t)*1000;$enabled=false;$counts[]=$count;}
  $sum=(string)$db->table('ingresos')->where('id',$i)->value('subtotal_consumos');if(bccomp($sum,(string)($n/10),2)!==0 || count(array_unique($counts))!==1 || $counts[0]!==3)throw new RuntimeException('Totales o consultas incorrectas');sort($times);$result[$n]=['queries_including_lock'=>$counts[0],'subtotal'=>$sum,'p50_ms'=>$times[9],'p95_ms'=>$times[18],'samples'=>20];
 }
 echo json_encode($result,JSON_PRETTY_PRINT)."\n";
}finally{$db->rollBack();}
