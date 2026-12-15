<?php

declare(strict_types=1);

namespace App\Providers;

use App\Support\Sunat\Ajustes;
use Illuminate\Database\Events\MigrationStarted;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;
use Stancl\Tenancy\Events\TenancyEnded;
use Stancl\Tenancy\Events\TenancyInitialized;
use Stancl\Tenancy\Listeners\BootstrapTenancy;
use Stancl\Tenancy\Listeners\RevertToCentralContext;

final class TenancyServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        if (!config('tenancy.enabled')) {
            Event::listen(TenancyInitialized::class, static function () {
                throw new \LogicException('Active TENANCY_ENABLED para operar sobre locales.');
            });
            return;
        }

        if (!config('database.connections.central.database')
            || config('database.connections.central.database') === config('database.connections.mysql.database')) {
            throw new \LogicException('TENANCY_CENTRAL_DATABASE debe ser independiente de DB_DATABASE.');
        }
        if (!config('legacy.jwt.secret')) {
            throw new \LogicException('JWT_SECRET es obligatorio para el modo multitenant.');
        }
        config(['legacy.auth.enforce' => true]);
        Event::listen(TenancyInitialized::class, static function (TenancyInitialized $event) {
            $local = $event->tenancy->tenant;
            $name = config('tenancy.database.prefix').$local->getTenantKey();
            if (!preg_match('/^[a-z][a-z0-9_]{0,63}$/D', $name)
                || $local->database()->getName() !== $name
                || in_array($name, [config('database.connections.central.database'), config('database.connections.mysql.database')], true)) {
                throw new \RuntimeException('La base asignada no corresponde al local.');
            }
        });
        Event::listen(TenancyInitialized::class, BootstrapTenancy::class);
        Event::listen(TenancyEnded::class, RevertToCentralContext::class);
        $billing = config('facturacion');
        Event::listen([TenancyInitialized::class, TenancyEnded::class], static function () use ($billing) {
            Auth::forgetGuards();
            Ajustes::olvidar();
            config(['facturacion' => $billing]);
        });

        Event::listen(MigrationStarted::class, static function (MigrationStarted $event) {
            $file = (new \ReflectionClass($event->migration))->getFileName();
            $central = dirname($file) === realpath(database_path('central'));
            $expected = $central ? 'central' : 'tenant';
            if (DB::getDefaultConnection() !== $expected || (!$central && !tenancy()->initialized)) {
                throw new \RuntimeException('Migración fuera de contexto. Use migrate --path=database/central o tenants:migrate.');
            }
        });
    }
}
