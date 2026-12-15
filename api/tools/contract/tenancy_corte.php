<?php

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Database\Events\TransactionCommitted;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;

if (PHP_SAPI !== 'cli') {
    exit(1);
}
require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
$prefix = config('tenancy.database.prefix');
if (!app()->environment('testing') || !config('tenancy.enabled')
    || !preg_match('/^qac[a-f0-9]{12}$/D', $prefix)
    || config('database.connections.central.database') !== $prefix.'central'
    || config('database.connections.central.host') !== '127.0.0.1') {
    exit(2);
}
// Terminar sin excepción evita que se ejecuten catch y finally del comando.
$point = $argv[1];
DB::listen(static function ($event) use ($point) {
    $sql = str_replace(chr(96), '', strtolower($event->sql));
    if (($point === 'base' && str_starts_with($sql, 'create database'))
        || ($point === 'ddl' && str_starts_with($sql, 'alter table usuarios add alta'))
        || ($point === 'indice' && str_starts_with($sql, 'alter table usuarios add unique'))
        || ($point === 'carga' && str_starts_with($sql, 'insert into categorias_producto'))) {
        exit(86);
    }
});
Event::listen(TransactionCommitted::class, static function ($event) use ($point) {
    if ($point === 'confirmada' && $event->connectionName === 'tenant'
        && $event->connection->transactionLevel() === 0 && DB::table('usuarios')->whereNotNull('alta')->exists()) {
        exit(86);
    }
});
exit($app->make(Kernel::class)->call('central:preparar', ['local'=>'costa']));
