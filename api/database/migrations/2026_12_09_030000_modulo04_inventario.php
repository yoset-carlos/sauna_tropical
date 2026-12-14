<?php
declare(strict_types=1);
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up():void {
  if(!Schema::hasColumn('consumos','stock_origen')) Schema::table('consumos',fn(Blueprint $t)=>$t->string('stock_origen',16)->nullable());
  if(!Schema::hasTable('inventario_incidencias')) Schema::create('inventario_incidencias',function(Blueprint $t){
   $t->bigIncrements('id');$t->integer('consumo_id');$t->integer('ingreso_id');$t->integer('usuario_id');$t->string('tipo',20);$t->timestamp('created_at')->useCurrent();
   $t->unique(['consumo_id','tipo']);$t->foreign('ingreso_id')->references('id')->on('ingresos')->restrictOnDelete();$t->foreign('usuario_id')->references('id')->on('usuarios')->restrictOnDelete();
  });
  if(!Schema::hasTable('inventario_movimientos')) Schema::create('inventario_movimientos',function(Blueprint $t){
   $t->bigIncrements('id');$t->integer('producto_id');$t->integer('consumo_id');$t->integer('ingreso_id');$t->integer('usuario_id');
   $t->string('tipo',20);$t->unsignedInteger('cantidad');$t->integer('saldo_anterior');$t->integer('saldo_posterior');$t->timestamp('created_at')->useCurrent();
   $t->unique(['consumo_id','tipo']);$t->index(['producto_id','id']);$t->index(['ingreso_id','id']);
   $t->foreign('producto_id')->references('id')->on('productos')->restrictOnDelete();$t->foreign('ingreso_id')->references('id')->on('ingresos')->restrictOnDelete();$t->foreign('usuario_id')->references('id')->on('usuarios')->restrictOnDelete();
  });
 }
 public function down():void {throw new RuntimeException('No eliminar trazabilidad de inventario; corregir hacia adelante.');}
};
