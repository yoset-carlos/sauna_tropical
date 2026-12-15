<?php

declare(strict_types=1);

use App\Models\Tenant;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

if (PHP_SAPI !== 'cli') {
    exit(1);
}

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$kernel = $app->make(Kernel::class);
$kernel->bootstrap();

function verify(bool $ok, string $message): void
{
    if (!$ok) {
        throw new RuntimeException($message);
    }
}

verify(app()->environment('testing') && config('tenancy.enabled')
    && config('database.connections.central.host') === '127.0.0.1'
    && config('database.connections.central.database') === 'sauna_central_qa'
    && config('tenancy.database.prefix') === 'sauna_f1_'
    && config('tenancy.central_domains') === ['sauna.test']
    && !config('facturacion.habilitado'), 'Se requiere el entorno de QA de fase 1.');

function central(): void
{
    verify(!tenancy()->initialized && DB::getDefaultConnection() === 'central'
        && !config('database.connections.tenant')
        && DB::selectOne('SELECT DATABASE() AS db')->db === 'sauna_central_qa', 'Quedó contexto de local.');
}

function httpQa(string $host, string $path, int $status, ?string $token = null, array $payload = []): array
{
    global $kernel;
    $request = Request::create("http://{$host}/{$path}", $payload ? 'POST' : 'GET', [], [], [], [
        'HTTP_ACCEPT' => 'application/json',
        'CONTENT_TYPE' => 'application/json',
        'HTTP_AUTHORIZATION' => $token ? 'Bearer '.$token : '',
    ], json_encode($payload, JSON_THROW_ON_ERROR));
    $response = $kernel->handle($request);
    $kernel->terminate($request, $response);
    central();
    verify($response->getStatusCode() === $status, "$host/$path esperaba $status y recibió ".$response->getStatusCode());

    return json_decode($response->getContent(), true, flags: JSON_THROW_ON_ERROR)['data'] ?? [];
}

central();
verify(!Schema::hasTable('usuarios') && !Schema::hasTable('productos'), 'Tablas operativas en central.');
$tag = bin2hex(random_bytes(6));
$id = random_int(500000, 999999);
$credentials = ['username' => 'qa_'.$tag, 'password' => bin2hex(random_bytes(24))];
$locals = [];
try {
    foreach (['norte', 'sur'] as $key) {
        $local = Tenant::findOrFail($key);
        verify($local->database()->getName() === 'sauna_f1_'.$key, 'Base inesperada.');
        tenancy()->initialize($local);
        verify(DB::selectOne('SELECT DATABASE() AS db')->db === 'sauna_f1_'.$key
            && !Schema::hasTable('tenants') && !Schema::hasTable('domains'), 'Esquema incorrecto.');
        verify(DB::table('migrations')->count() === count(glob(database_path('migrations/*.php'))), 'Migraciones pendientes.');
        $locals[$key] = $local;
        DB::table('usuarios')->insert([
            'id' => $id, 'username' => $credentials['username'], 'activo' => 1,
            'nombre_completo' => $key, 'password_hash' => password_hash($credentials['password'], PASSWORD_DEFAULT),
        ]);
        DB::table('productos')->insert([
            'id' => $id, 'nombre' => "$key-$tag", 'tipo' => 'VENTA', 'activo' => 1, 'precio_venta' => 2,
        ]);
        tenancy()->end();
        $login = httpQa("$key.sauna.test", 'auth/login', 200, null, $credentials);
        verify($login['user']['nombre_completo'] === $key, 'Login cruzado.');
        $tokens[$key] = $login['access_token'];
    }

    foreach (['norte' => 'sur', 'sur' => 'norte'] as $key => $other) {
        $host = "$key.sauna.test";
        $products = httpQa($host, 'productos', 200, $tokens[$key]);
        verify(array_column($products, 'nombre', 'id')[$id] === "$key-$tag", 'Lectura cruzada.');
        httpQa($host, 'productos', 401, $tokens[$other]);
        httpQa($host, 'productos', 401);
    }
    $legacy = Firebase\JWT\JWT::encode(['sub' => $id, 'exp' => time() + 60], config('legacy.jwt.secret'), config('legacy.jwt.algo'));
    httpQa('norte.sauna.test', 'productos', 401, $legacy);
    httpQa('sauna.test', 'productos', 404, $tokens['norte']);
    httpQa('desconocido.sauna.test', 'productos', 404, $tokens['sur']);
    // La asignación de prueba solo existe dentro de esta transacción central.
    $registry = DB::connection('central');
    $registry->beginTransaction();
    try {
        $missing = Tenant::create(['id' => 'ausente'.$tag]);
        $missing->createDomain("ausente{$tag}.sauna.test");
        httpQa("ausente{$tag}.sauna.test", 'health', 503);
        $missing->setInternal('db_name', 'sauna_f1_sur');
        $missing->save();
        httpQa("ausente{$tag}.sauna.test", 'health', 503);
        httpQa('norte.sauna.test', 'productos', 200, $tokens['norte']);
    } finally {
        $registry->rollBack();
    }
    echo "PASS login, IDs iguales, tokens cruzados, dominios, fallo de base y recuperación.\n";
} finally {
    tenancy()->end();
    foreach ($locals as $key => $local) {
        tenancy()->initialize($local);
        DB::table('productos')->where('id', $id)->where('nombre', "$key-$tag")->delete();
        DB::table('usuarios')->where('id', $id)->where('username', $credentials['username'])->delete();
        tenancy()->end();
    }
    central();
}
