<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('identidad_negocio', function (Blueprint $table) {
            $table->unsignedTinyInteger('id')->primary();
            $table->string('nombre', 100);
            $table->longText('logo')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('identidad_negocio');
    }
};
