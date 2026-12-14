<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit;
require __DIR__.'/../../vendor/autoload.php';
$app=require __DIR__.'/../../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['database.default'=>'mysql','database.connections.mysql.database'=>'sauna_m04_qa']);
Illuminate\Support\Facades\DB::purge('mysql');
$db=Illuminate\Support\Facades\DB::connection('mysql');
if(Illuminate\Support\Facades\DB::connection()->selectOne('SELECT DATABASE() n')->n!=='sauna_m04_qa' || $db->selectOne('SELECT DATABASE() n')->n!=='sauna_m04_qa')throw new RuntimeException('Solo QA');
$user=new App\Models\Usuario();$user->id=1;auth('api')->setUser($user);
$req=fn($p)=>Illuminate\Http\Request::create('/','POST',[],[],[],['CONTENT_TYPE'=>'application/json'],json_encode($p));
$db->beginTransaction();
try {
 $db->update('UPDATE productos SET controla_stock=1,stock=1 WHERE id=1');
 $before=$db->selectOne('SELECT COUNT(*) n FROM perdidas')->n;
 $c=new App\Http\Controllers\PerdidaController();
 foreach([0,-1,1.5,'texto',2] as $n){try{$c->store($req(['producto_id'=>1,'cantidad'=>$n,'motivo'=>'QA','usuario_id'=>1]));throw new RuntimeException('Aceptó pérdida inválida');}catch(App\Exceptions\ApiException $e){if($e->status!==422)throw $e;}}
 if((int)$db->selectOne('SELECT stock FROM productos WHERE id=1')->stock!==1 || $db->selectOne('SELECT COUNT(*) n FROM perdidas')->n!=$before) throw new RuntimeException('Efecto parcial');
 $c->store($req(['producto_id'=>1,'cantidad'=>1,'motivo'=>'QA','usuario_id'=>999]));
 $row=$db->selectOne('SELECT responsable_id FROM perdidas ORDER BY id DESC LIMIT 1');
 if((int)$row->responsable_id!==1 || (int)$db->selectOne('SELECT stock FROM productos WHERE id=1')->stock!==0)throw new RuntimeException('Stock o actor incorrecto');
 echo "PASS: validaciones, stock no negativo, rollback y actor autenticado\n";
}finally{$db->rollBack();}
