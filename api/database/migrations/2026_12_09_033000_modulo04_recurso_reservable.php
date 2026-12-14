<?php
declare(strict_types=1);
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up():void {if(!Schema::hasColumn('recursos','reservable')) Schema::table('recursos',function(Blueprint $t):void{$t->boolean('reservable')->default(true);});}
 public function down():void {throw new RuntimeException('No eliminar la configuración de reservas; corregir hacia adelante.');}
};
