<?php
declare(strict_types=1);if(PHP_SAPI!=='cli')exit;
require __DIR__.'/../../vendor/autoload.php';$app=require __DIR__.'/../../bootstrap/app.php';$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();config(['database.default'=>'mysql','database.connections.mysql.database'=>'sauna_m04_qa']);Illuminate\Support\Facades\DB::purge('mysql');$db=Illuminate\Support\Facades\DB::connection();if($db->selectOne('SELECT DATABASE() n')->n!=='sauna_m04_qa')throw new RuntimeException('Solo QA');$exit=Illuminate\Support\Facades\Artisan::call('migrate',['--force'=>true,'--path'=>'database/migrations/2026_12_09_034000_modulo04_recurso_gestionado.php']);echo Illuminate\Support\Facades\Artisan::output();exit($exit);

