<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('operadores', function (Blueprint $table) {
            $table->string('nombre', 100)->nullable();
            $table->mediumText('logo')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('operadores', fn (Blueprint $table) => $table->dropColumn(['nombre', 'logo']));
    }
};
