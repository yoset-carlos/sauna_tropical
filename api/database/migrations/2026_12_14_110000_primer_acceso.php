<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // MariaDB confirma cada ALTER antes de que Laravel registre la migración.
        $columns = collect(Schema::getColumns('usuarios'))->keyBy('name');
        $expected = [
            'alta' => ['char(36)', true, fn (Blueprint $t) => $t->uuid('alta')->nullable()],
            'version_acceso' => ['int unsigned', false, fn (Blueprint $t) => $t->unsignedInteger('version_acceso')->default(0)],
            'temporal_emitida' => ['bigint unsigned', true, fn (Blueprint $t) => $t->unsignedBigInteger('temporal_emitida')->nullable()],
        ];
        foreach ($expected as $name => [$type, $nullable, $create]) {
            if (!isset($columns[$name])) {
                Schema::table('usuarios', $create);
                continue;
            }
            $column = $columns[$name];
            $actual = preg_replace('/int\(\d+\)/', 'int', $column['type']);
            if ($actual !== $type || $column['nullable'] !== $nullable
                || ($name === 'version_acceso' && (string) $column['default'] !== '0')) {
                throw new RuntimeException("Revisar usuarios.$name antes de reintentar.");
            }
        }
        if (!Schema::hasIndex('usuarios', ['alta'], 'unique')) {
            Schema::table('usuarios', fn (Blueprint $t) => $t->unique('alta'));
        }
    }

    public function down(): void
    {
        Schema::table('usuarios', function (Blueprint $t) {
            $t->dropUnique(['alta']);
            $t->dropColumn(['alta', 'version_acceso', 'temporal_emitida']);
        });
    }
};
