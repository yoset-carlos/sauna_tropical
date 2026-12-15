<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('altas', function (Blueprint $t) {
            $t->string('comercial')->default('En configuración');
            $t->unsignedInteger('revision')->default(0);
            $t->unsignedInteger('sesiones')->default(0);
            $t->string('plan')->nullable();
            $t->string('periodo')->nullable();
            $t->string('bloqueo')->nullable();
            foreach (['inicio_prueba', 'vence', 'suspendido', 'archivado', 'revision_baja'] as $key) {
                $t->unsignedBigInteger($key)->nullable();
            }
        });
        Schema::create('historial_local', function (Blueprint $t) {
            $t->id();
            $t->string('local', 40)->index();
            $t->string('operador');
            $t->string('accion');
            $t->string('motivo');
            $t->unsignedBigInteger('fecha');
            $t->string('referencia', 80)->nullable()->unique();
            $t->unsignedInteger('soles')->nullable();
            $t->json('antes');
            $t->json('despues');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('historial_local');
        Schema::table('altas', fn (Blueprint $t) => $t->dropColumn([
            'comercial', 'revision', 'sesiones', 'plan', 'periodo', 'bloqueo', 'inicio_prueba', 'vence', 'suspendido', 'archivado', 'revision_baja',
        ]));
    }
};
