<?php

use App\Models\Tenant;
use Stancl\Tenancy\Bootstrappers\DatabaseTenancyBootstrapper;
use Stancl\Tenancy\TenantDatabaseManagers\MySQLDatabaseManager;

return [
    'enabled' => env('TENANCY_ENABLED', false),
    'frontend_port' => (int) env('TENANCY_FRONTEND_PORT', 5192),
    'tenant_model' => Tenant::class,
    'central_domains' => [env('TENANCY_CENTRAL_DOMAIN', 'sauna.test')],
    'routes' => false,
    'bootstrappers' => [DatabaseTenancyBootstrapper::class],
    'database' => [
        'central_connection' => 'central',
        'template_tenant_connection' => 'central',
        'prefix' => env('TENANCY_DB_PREFIX', 'sauna_local_'),
        'suffix' => '',
        'managers' => ['mysql' => MySQLDatabaseManager::class],
    ],
    'migration_parameters' => [
        '--path' => [database_path('migrations')],
        '--realpath' => true,
    ],
];
