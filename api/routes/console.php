<?php

use App\Support\CicloLocal;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

if (config('tenancy.enabled') && app()->environment('local', 'testing')) {
    Schedule::command('central:preparar')->everyMinute();
    Schedule::call(function () {
        DB::table('altas')->where('estado', 'Listo')->whereNull('archivado')
            ->select('local')->orderBy('local')->chunk(100, function ($rows) {
                foreach ($rows as $id) {
                    $a = DB::table('altas')->where('local', $id->local)->first();
                    if ($a) {
                        CicloLocal::actualizar($a);
                    }
                }
            });
    })->name('central:calendario')->everyMinute();
}

Artisan::command('central:admin {usuario}', function () {
    $usuario = $this->argument('usuario');
    if (! config('tenancy.enabled') || tenancy()->initialized || ! preg_match('/^[a-zA-Z0-9_.-]{3,50}$/D', $usuario)) {
        return 1;
    }
    $clave = (string) $this->secret('Contraseña del operador central (mínimo 8 caracteres, máximo 72 bytes)');
    if (mb_strlen($clave) < 8 || strlen($clave) > 72 || str_contains($clave, "\0") || $clave !== $this->secret('Repita la contraseña')) {
        $this->error('Clave inválida o no coincide.');

        return 1;
    }
    DB::table('operadores')->insert(['usuario' => $usuario, 'hash' => password_hash($clave, PASSWORD_DEFAULT)]);
    $this->info('Operador creado.');
});
