<?php

declare(strict_types=1);

use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Stancl\Tenancy\Resolvers\DomainTenantResolver;

if (PHP_SAPI !== 'cli') {
    exit(1);
}
require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$kernel = $app->make(Kernel::class);
$kernel->bootstrap();
if (!$app->environment('testing') || !config('tenancy.enabled')
    || config('database.connections.central.host') !== '127.0.0.1'
    || config('database.connections.central.database') !== 'sauna_central_qa'
    || config('tenancy.central_domains') !== ['sauna.test']
    || config('tenancy.database.prefix') !== 'sauna_f1_') {
    exit(2);
}

function probe(string $host, string $path, string $origin, int $status, bool $allowed,
               string $method = 'OPTIONS', string $requested = 'POST', string $headers = 'Content-Type, Authorization, X-Auth-Token'): void
{
    global $kernel;
    $server = ['HTTP_ORIGIN'=>$origin];
    if ($method === 'OPTIONS') {
        $server['HTTP_ACCESS_CONTROL_REQUEST_METHOD'] = $requested;
        $server['HTTP_ACCESS_CONTROL_REQUEST_HEADERS'] = $headers;
    }
    $request = Request::create("http://$host:8042/$path", $method, [], [], [], $server);
    $response = $kernel->handle($request);
    $kernel->terminate($request, $response);
    if ($response->getStatusCode() !== $status
        || $response->headers->get('Access-Control-Allow-Origin') !== ($allowed ? $origin : null)
        || !in_array('Origin', $response->getVary(), true)
        || ($status === 204 && !str_contains((string)$response->headers->get('Access-Control-Allow-Headers'), 'X-Auth-Token'))
        || tenancy()->initialized || DB::getDefaultConnection() !== 'central' || DomainTenantResolver::$currentDomain !== null) {
        throw new RuntimeException("$method $host/$path desde $origin devolvió ".$response->getStatusCode().' '.json_encode($response->headers->all()));
    }
}

$central = 'http://sauna.test:5192';
$norte = 'http://norte.sauna.test:5192';
$sur = 'http://sur.sauna.test:5192';
probe('sauna.test', 'central/login', $central, 204, true);
probe('sauna.test', 'central/locales', $central, 401, true, 'GET');
probe('sauna.test', 'central/login', $norte, 403, false);
probe('sauna.test', 'auth/login', $central, 404, false);
probe('norte.sauna.test', 'central/login', $norte, 404, false);
probe('desconocido.sauna.test', 'auth/login', 'http://desconocido.sauna.test:5192', 404, false);
probe('norte.sauna.test', 'auth/login', $norte, 204, true);
probe('norte.sauna.test', 'productos', $norte, 401, true, 'GET');
probe('sur.sauna.test', 'productos', $sur, 204, true, 'OPTIONS', 'GET');
foreach ([$sur, $central, 'null', 'http://norte.sauna.test:5173', 'https://norte.sauna.test:5192', 'http://norte.sauna.test.ejemplo.test:5192'] as $other) {
    probe('norte.sauna.test', 'auth/login', $other, 403, false);
    probe('norte.sauna.test', 'auth/identidad', $other, 403, false, 'GET');
}
probe('norte.sauna.test', 'auth/login', $norte, 403, false, 'OPTIONS', 'TRACE');
probe('norte.sauna.test', 'auth/login', $norte, 403, false, 'OPTIONS', 'POST', 'X-Desconocido');
config(['tenancy.frontend_port'=>0]);
probe('norte.sauna.test', 'auth/identidad', $norte, 403, false, 'GET');
probe('norte.sauna.test', 'auth/identidad', 'http://norte.sauna.test:8042', 200, true, 'GET');
echo "PASS MT-04: 25 casos de dominio, origen, rutas, preflight y limpieza.\n";
