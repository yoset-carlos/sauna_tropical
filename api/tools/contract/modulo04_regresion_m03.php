<?php
if(PHP_SAPI!=='cli')exit;
$source=str_replace('sauna_m03_qa','sauna_m04_qa',file_get_contents(__DIR__.'/modulo03_regresion.php'));
$original="    \$b->processCheckout(\$req(['ingreso_id'=>\$alquiler,'monto_efectivo'=>\$pagar,'monto_yape'=>0,'devolver_todo'=>true,'emitir_boleta'=>false]));";
$actualizado="    \$prenda=\$db->selectOne('SELECT id,cantidad FROM consumos WHERE ingreso_id=? AND producto_id=8',[\$alquiler]);\n    \$b->processCheckout(\$req(['ingreso_id'=>\$alquiler,'monto_efectivo'=>\$pagar,'monto_yape'=>0,'devolver_todo'=>true,'prendas_confirmadas'=>[['id'=>\$prenda->id,'cantidad'=>\$prenda->cantidad]],'emitir_boleta'=>false]));";
if(substr_count($source,$original)!==1)throw new RuntimeException('No se encontró el caso heredado para adaptar la confirmación física');
$source=str_replace($original,$actualizado,$source);
$source=str_replace("    \$alquiler=\$crear(", "    \$db->update('UPDATE productos SET activo=1 WHERE id=8');\n    \$alquiler=\$crear(", $source);
eval(substr($source,5));
