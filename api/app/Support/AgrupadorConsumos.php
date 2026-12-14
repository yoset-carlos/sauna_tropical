<?php
declare(strict_types=1);
namespace App\Support;
/** Agrupa solo sesiones del mismo lote, producto y precio para la presentación de comprobantes. */
final class AgrupadorConsumos {
 public static function agrupar(array $rows):array {
  $out=[];$indices=[];
  foreach($rows as $row){
   $lote=$row['lote_sesion']??null;
   if($lote===null){$out[]=$row;continue;}
   $key=json_encode([$lote,$row['producto_id'],$row['tipo'],(string)$row['precio_unitario']]);
   if(isset($indices[$key]))$out[$indices[$key]]['cantidad']+=(int)$row['cantidad'];
   else{$indices[$key]=count($out);$out[]=$row;}
  }
  return $out;
 }
}
