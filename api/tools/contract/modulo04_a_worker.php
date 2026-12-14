<?php
if(PHP_SAPI!=='cli')exit;
require __DIR__.'/../../vendor/autoload.php';
$app=require __DIR__.'/../../bootstrap/app.php';$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['database.default'=>'mysql','database.connections.mysql.database'=>'sauna_m04_qa']);Illuminate\Support\Facades\DB::purge('mysql');
$db=Illuminate\Support\Facades\DB::connection();if($db->selectOne('SELECT DATABASE() n')->n!=='sauna_m04_qa')throw new RuntimeException('Solo QA');
$user=new App\Models\Usuario();$user->id=1;auth('api')->setUser($user);
$p=json_decode(base64_decode($argv[1]),true);$identity=$db->selectOne('SELECT CONNECTION_ID() id,@@server_id server_id,@@port port');echo json_encode($identity)."\n";flush();if(trim((string)fgets(STDIN))!=='GO')throw new RuntimeException('Barrera inválida');
$r=Illuminate\Http\Request::create('/','POST',[],[],[],['CONTENT_TYPE'=>'application/json'],json_encode($p));
try{$v=(new App\Http\Controllers\PerdidaController())->store($r);echo $v->getStatusCode();}catch(App\Exceptions\ApiException $e){echo $e->status;}
