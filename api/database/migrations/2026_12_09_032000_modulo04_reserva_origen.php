<?php
declare(strict_types=1);
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up():void {if (!Schema::hasColumn('servicios_activos','reserva_origen_id')) Schema::table('servicios_activos',function(Blueprint $t):void{$t->integer('reserva_origen_id')->nullable();$t->index('reserva_origen_id');});}
 public function down():void {throw new RuntimeException('No eliminar trazabilidad de reservas; corregir hacia adelante.');}
};
