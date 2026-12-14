<?php
declare(strict_types=1);use Illuminate\Database\Migrations\Migration;use Illuminate\Database\Schema\Blueprint;use Illuminate\Support\Facades\Schema;use Illuminate\Support\Facades\DB;
return new class extends Migration {
 public function up():void {if(!Schema::hasColumn('recursos','gestionado_servicio')) Schema::table('recursos',function(Blueprint $t):void{$t->boolean('gestionado_servicio')->default(false);});DB::statement('UPDATE recursos SET gestionado_servicio=1 WHERE EXISTS (SELECT 1 FROM servicio_recursos WHERE servicio_recursos.recurso_id=recursos.id)');}
 public function down():void {throw new RuntimeException('No eliminar clasificación de recursos con historial; corregir hacia adelante.');}
};
