<?php

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    exit(1);
}

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$target = 'sauna_m04_qa_migracion_tmp';
config([
    'database.default' => 'mysql',
    'database.connections.mysql.database' => $target,
    'database.connections.mysql.url' => null,
    'facturacion.habilitado' => false,
]);
Illuminate\Support\Facades\DB::purge('mysql');
$db = Illuminate\Support\Facades\DB::connection('mysql');
if ($db->selectOne('SELECT DATABASE() AS name')->name !== $target) {
    throw new RuntimeException('Solo se admite la copia temporal de migración.');
}

$paths = glob('database/migrations/2026_12_09_03*_modulo04_*.php');
if (count($paths) !== 6) {
    throw new RuntimeException('Se esperaban seis migraciones de M04.');
}

if (($argv[1] ?? '') === 'interrumpir') {
    $db->table('migrations')->whereIn('migration', array_map(
        static fn (string $path): string => basename($path, '.php'), $paths
    ))->delete();
    $db->statement('ALTER TABLE consumos DROP INDEX consumos_lote_sesion_indice_sesion_unique');
    $db->listen(static function ($query): void {
        if (str_contains(strtolower($query->sql), 'add unique') &&
            str_contains($query->sql, 'consumos_lote_sesion_indice_sesion_unique')) {
            throw new RuntimeException('Fallo QA tras DDL');
        }
    });
}

$exit = Illuminate\Support\Facades\Artisan::call('migrate', ['--path' => $paths, '--force' => true]);
echo Illuminate\Support\Facades\Artisan::output();
exit($exit);
