<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('operadores', function (Blueprint $t) {
            $t->string('usuario', 50)->primary();
            $t->string('hash');
            $t->string('sesion', 64)->nullable()->unique();
            $t->unsignedBigInteger('vence')->default(0);
        });
        Schema::create('altas', function (Blueprint $t) {
            $t->string('local', 40)->primary();
            $t->uuid('solicitud')->unique();
            $t->string('dominio')->unique();
            $t->string('operador');
            $t->string('nombre');
            $t->string('propietario');
            $t->string('whatsapp');
            $t->string('usuario');
            $t->string('ciudad')->nullable();
            $t->string('ruc')->nullable();
            $t->boolean('catalogo');
            $t->mediumText('logo')->nullable();
            $t->string('estado');
            $t->string('paso')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('altas');
        Schema::dropIfExists('operadores');
    }
};
