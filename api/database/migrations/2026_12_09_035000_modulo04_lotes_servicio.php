<?php
declare(strict_types=1);
use Illuminate\Database\Migrations\Migration;use Illuminate\Database\Schema\Blueprint;use Illuminate\Support\Facades\Schema;use Illuminate\Support\Facades\DB;
return new class extends Migration {
 public function up():void {
  if(!Schema::hasColumn('consumos','lote_sesion')) Schema::table('consumos',fn(Blueprint $t)=>$t->char('lote_sesion',36)->nullable());
  if(!Schema::hasColumn('consumos','indice_sesion')) Schema::table('consumos',fn(Blueprint $t)=>$t->unsignedInteger('indice_sesion')->nullable());
  $index=DB::selectOne("SELECT INDEX_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='consumos' AND INDEX_NAME='consumos_lote_sesion_indice_sesion_unique' LIMIT 1");
  if(!$index) Schema::table('consumos',fn(Blueprint $t)=>$t->unique(['lote_sesion','indice_sesion']));
 }
 public function down():void {throw new RuntimeException('No eliminar trazabilidad de lotes; corregir hacia adelante.');}
};
