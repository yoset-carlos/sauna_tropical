<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
require __DIR__.'/../../vendor/autoload.php';
$app=require __DIR__.'/../../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['database.default'=>'mysql','database.connections.mysql.database'=>'sauna_m04_qa','facturacion.habilitado'=>false]);
Illuminate\Support\Facades\DB::purge('mysql');
$db=Illuminate\Support\Facades\DB::connection();
if($db->selectOne('SELECT DATABASE() n')->n!=='sauna_m04_qa') throw new RuntimeException('Solo QA');
$user=new App\Models\Usuario();$user->id=1;auth('api')->setUser($user);
$req=static fn(array $data)=>Illuminate\Http\Request::create('/','POST',[],[],[],['CONTENT_TYPE'=>'application/json'],json_encode($data));
$db->beginTransaction();
try {
 $c=new App\Http\Controllers\IngresosController();$b=new App\Http\Controllers\BoletasController();
 $id=$c->store($req(['cantidad_adultos'=>1,'llaves_entregadas'=>1]))->getData(true)['data']['id'];
 $db->update("UPDATE ingresos SET estado='PENDIENTE_DEVOLUCION',monto_pagado_inicio=total,metodo_pago='YAPE',fecha_salida='2025-01-01 12:00:00' WHERE id=?",[$id]);
 $antes=$db->selectOne('SELECT monto_pagado_inicio,metodo_pago,sesion_caja_id FROM ingresos WHERE id=?',[$id]);
 $db->update("UPDATE sesiones_caja SET estado='CERRADA' WHERE estado='ABIERTA'");
 try {$b->processCheckout($req(['ingreso_id'=>$id,'monto_efectivo'=>0,'monto_yape'=>0.005,'emitir_boleta'=>false]));throw new RuntimeException('Aceptó pago extra');}
 catch(App\Exceptions\ApiException $e){if($e->status!==409)throw $e;}
 $boletasAntes=(int)$db->selectOne('SELECT COUNT(*) n FROM boletas WHERE ingreso_id=?',[$id])->n;
 $pendiente=$b->processCheckout($req(['ingreso_id'=>$id,'monto_efectivo'=>0,'monto_yape'=>0,'emitir_boleta'=>false]))->getData(true)['data'];
 if($pendiente['estado']!=='PENDIENTE_DEVOLUCION')throw new RuntimeException('Informó salida con llave pendiente');
 $db->update('UPDATE ingresos SET llaves_devueltas=llaves_entregadas WHERE id=?',[$id]);
 $resultado=$b->processCheckout($req(['ingreso_id'=>$id,'monto_efectivo'=>0,'monto_yape'=>0,'emitir_boleta'=>false]))->getData(true)['data'];
 $despues=$db->selectOne('SELECT monto_pagado_inicio,metodo_pago,sesion_caja_id,estado FROM ingresos WHERE id=?',[$id]);
 if((int)$db->selectOne('SELECT COUNT(*) n FROM boletas WHERE ingreso_id=?',[$id])->n!==$boletasAntes)throw new RuntimeException('Generó otra boleta');
 if($antes->monto_pagado_inicio!==$despues->monto_pagado_inicio || $antes->metodo_pago!==$despues->metodo_pago || $antes->sesion_caja_id!==$despues->sesion_caja_id || $despues->estado!=='FINALIZADO' || $resultado['boleta_id']!==null)throw new RuntimeException('El cierre alteró el pago');
 echo "PASS: postpago con caja cerrada preserva pago y rechaza subcéntimo\n";
} finally {$db->rollBack();}

