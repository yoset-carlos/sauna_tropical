<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('altas', function (Blueprint $t) {
            $t->unsignedBigInteger('baja_hasta')->nullable();
            $t->unsignedBigInteger('eliminado')->nullable();
        });
        Schema::create('dominios_retirados', function (Blueprint $t) {
            $t->string('dominio')->primary();
            $t->string('local', 40);
        });
    }

    public function down(): void
    {
        if (DB::table('dominios_retirados')->exists()) {
            throw new RuntimeException('Hay reservas permanentes de locales retirados.');
        }
        Schema::dropIfExists('dominios_retirados');
        Schema::table('altas', fn (Blueprint $t) => $t->dropColumn(['baja_hasta', 'eliminado']));
    }
};
