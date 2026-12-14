<?php
if (PHP_SAPI !== 'cli') { http_response_code(403); exit; }
require __DIR__.'/../../vendor/autoload.php';
$app=require __DIR__.'/../../bootstrap/app.php';$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['database.connections.mysql.database'=>'sauna_m03_qa']);Illuminate\Support\Facades\DB::purge('mysql');
if (Illuminate\Support\Facades\DB::selectOne('SELECT DATABASE() n')->n!=='sauna_m03_qa') throw new RuntimeException('Solo QA');
Illuminate\Support\Facades\DB::update('UPDATE usuarios SET password_hash=? WHERE id=1',[password_hash('M03Local-QA!',PASSWORD_BCRYPT)]);
echo "Clave QA preparada para usuario 1\n";
