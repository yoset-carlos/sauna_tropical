<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit;
require __DIR__.'/../../vendor/autoload.php';
$app=require __DIR__.'/../../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['database.default'=>'mysql','database.connections.mysql.database'=>'sauna_m04_qa']);
Illuminate\Support\Facades\DB::purge('mysql');
$db=Illuminate\Support\Facades\DB::connection();
if($db->getDatabaseName()!=='sauna_m04_qa'||$db->selectOne('SELECT DATABASE() AS n')->n!=='sauna_m04_qa')throw new RuntimeException('La migración solo permite sauna_m04_qa');
$code=Illuminate\Support\Facades\Artisan::call('migrate',['--force'=>true,'--path'=>'database/migrations/2026_12_09_030000_modulo04_inventario.php']);
echo Illuminate\Support\Facades\Artisan::output();if($code===0){$m=require __DIR__.'/../../database/migrations/2026_12_09_030000_modulo04_inventario.php';$m->up();}exit($code);
