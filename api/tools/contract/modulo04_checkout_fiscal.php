<?php
declare(strict_types=1);if(PHP_SAPI!=='cli')exit;
require __DIR__.'/../../vendor/autoload.php';$app=require __DIR__.'/../../bootstrap/app.php';$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();config(['database.default'=>'mysql','database.connections.mysql.database'=>'sauna_m04_qa','facturacion.habilitado'=>false]);Illuminate\Support\Facades\DB::purge('mysql');$db=Illuminate\Support\Facades\DB::connection();if($db->selectOne('SELECT DATABASE() n')->n!=='sauna_m04_qa')throw new RuntimeException('Solo QA');
$u=new App\Models\Usuario();$u->id=1;auth('api')->setUser($u);$req=fn($p)=>Illuminate\Http\Request::create('/','POST',[],[],[],['CONTENT_TYPE'=>'application/json'],json_encode($p));
$db->beginTransaction();try{
 $tag=bin2hex(random_bytes(6));$venta=$db->table('productos')->insertGetId(['nombre'=>'QA V '.$tag,'tipo'=>'VENTA','controla_stock'=>1,'stock'=>10,'precio_venta'=>'2.35','activo'=>1]);$renta=$db->table('productos')->insertGetId(['nombre'=>'QA A '.$tag,'tipo'=>'ALQUILER','controla_stock'=>1,'stock'=>10,'precio_alquiler'=>'3.15','activo'=>1]);
 $db->update("UPDATE sesiones_caja SET estado='CERRADA' WHERE estado='ABIERTA'");$db->insert("INSERT INTO sesiones_caja (usuario_id,monto_inicial,estado,fecha_apertura) VALUES (1,0,'ABIERTA',NOW())");
 $i=(new App\Http\Controllers\IngresosController())->store($req(['cantidad_adultos'=>1,'llaves_entregadas'=>0,'consumos'=>[['producto_id'=>$venta,'cantidad'=>2],['producto_id'=>$renta,'cantidad'=>2]]]))->getData(true)['data']['id'];
 $ing=(array)$db->selectOne('SELECT * FROM ingresos WHERE id=?',[$i]);if(bccomp((string)$ing['subtotal_consumos'],'11.00',2)!==0)throw new RuntimeException('Subtotal incorrecto');
 $c=$db->selectOne('SELECT id FROM consumos WHERE ingreso_id=? AND producto_id=?',[$i,$renta])->id;(new App\Http\Controllers\ConsumosController())->devolver($req(['consumo_id'=>$c,'estado'=>'DEVUELTO']));
 $out=(new App\Http\Controllers\BoletasController())->processCheckout($req(['ingreso_id'=>$i,'monto_efectivo'=>(float)$ing['total'],'monto_yape'=>0,'emitir_boleta'=>false]))->getData(true)['data'];
 $boleta=(array)$db->selectOne('SELECT * FROM boletas WHERE id=?',[$out['boleta_id']]);$payload=(new App\Support\Sunat\ArmadorBoleta())->armar($boleta);
 $sum=0;foreach($payload['items'] as $item)$sum+=(float)$item['cantidad']*(float)($item['precio_unitario']??$item['precio']);
 if(abs($sum-(float)$ing['total'])>0.005 || bccomp((string)$boleta['total'],(string)$ing['total'],2)!==0 || (int)$db->table('productos')->where('id',$venta)->value('stock')!==8 || (int)$db->table('productos')->where('id',$renta)->value('stock')!==10)throw new RuntimeException('Importes o stock no concilian');
 echo "PASS: venta, alquiler, devolución, checkout y payload fiscal concilian sin emisión\n";
}finally{$db->rollBack();}
