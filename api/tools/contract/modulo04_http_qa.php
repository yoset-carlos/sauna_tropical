<?php
if(PHP_SAPI!=='cli-server' || !in_array($_SERVER['REMOTE_ADDR']??'', ['127.0.0.1','::1'],true)) {http_response_code(403);exit;}
define('LARAVEL_START',microtime(true));require __DIR__.'/../../vendor/autoload.php';$app=require __DIR__.'/../../bootstrap/app.php';$app->make(Illuminate\Contracts\Http\Kernel::class)->bootstrap();
$qa=getenv('M04_OPERATIONS_COPY')==='1'?'sauna_m04_qa_operaciones_tmp':'sauna_m04_qa';config(['database.default'=>'mysql','database.connections.mysql.database'=>$qa,'facturacion.habilitado'=>false]);Illuminate\Support\Facades\DB::purge('mysql');if(Illuminate\Support\Facades\DB::selectOne('SELECT DATABASE() n')->n!==$qa)throw new RuntimeException('Solo QA');$app->handleRequest(Illuminate\Http\Request::capture());
