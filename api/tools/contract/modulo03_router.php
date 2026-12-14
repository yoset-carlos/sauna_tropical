<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli-server') { http_response_code(403); exit; }
// Servidor de pruebas exclusivo: no usar este router en producción.
foreach (['DB_DATABASE'=>'sauna_m03_qa','DB_CONNECTION'=>'mysql','DB_HOST'=>'127.0.0.1','DB_PORT'=>'3306','DB_USERNAME'=>'root','DB_PASSWORD'=>'','FACTURACION_HABILITADO'=>'false','FACTILIZA_API_KEY'=>''] as $k=>$v) { $_ENV[$k]=$v; $_SERVER[$k]=$v; }
require __DIR__.'/../../vendor/autoload.php';
$app=require __DIR__.'/../../bootstrap/app.php';
$kernel=$app->make(Illuminate\Contracts\Http\Kernel::class);
$kernel->bootstrap();
config(['facturacion.habilitado'=>false,'legacy.factiliza.api_key'=>null]);
if (Illuminate\Support\Facades\DB::selectOne('SELECT DATABASE() n')->n!=='sauna_m03_qa') { http_response_code(500); exit('BASE QA INCORRECTA'); }
if (parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH)==='/_qa') { header('Content-Type: application/json'); echo json_encode(['database'=>'sauna_m03_qa','external_billing'=>false]); exit; }
$response=$kernel->handle($request=Illuminate\Http\Request::capture());
$response->send();$kernel->terminate($request,$response);
