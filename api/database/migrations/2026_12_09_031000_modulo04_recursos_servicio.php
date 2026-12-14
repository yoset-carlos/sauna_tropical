<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        $column = DB::selectOne("SELECT COLUMN_TYPE, IS_NULLABLE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='servicios_activos' AND COLUMN_NAME='recurso_id'");
        if (!$column || !preg_match('/^int(?:\\(11\\))?$/i', $column->COLUMN_TYPE)) {
            throw new RuntimeException('Tipo de recurso_id inesperado; revisar el esquema antes de continuar.');
        }
        if ($column->IS_NULLABLE === 'NO') {
            DB::statement('ALTER TABLE servicios_activos MODIFY recurso_id INT NULL DEFAULT NULL');
        }
        if (!Schema::hasTable('servicio_recursos')) {
            Schema::create('servicio_recursos', function (Blueprint $t): void {
                $t->integer('producto_id');
                $t->integer('recurso_id');
                $t->primary(['producto_id', 'recurso_id']);
                $t->index(['recurso_id', 'producto_id']);
                $t->foreign('producto_id')->references('id')->on('productos')->restrictOnDelete();
                $t->foreign('recurso_id')->references('id')->on('recursos')->restrictOnDelete();
            });
        }
    }

    public function down(): void
    {
        throw new RuntimeException('No eliminar asociaciones ni sesiones sin recurso; recuperar desde copia validada o corregir hacia adelante.');
    }
};
