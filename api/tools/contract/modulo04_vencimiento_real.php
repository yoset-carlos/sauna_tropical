<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') exit(1);
require __DIR__ . '/../../vendor/autoload.php';
$app = require __DIR__ . '/../../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['database.default' => 'mysql', 'database.connections.mysql.database' => 'sauna_m04_qa']);
Illuminate\Support\Facades\DB::purge('mysql');
$db = Illuminate\Support\Facades\DB::connection();
if ($db->selectOne('SELECT DATABASE() AS n')->n !== 'sauna_m04_qa') throw new RuntimeException('Solo QA');
$usuario = new App\Models\Usuario();
$usuario->id = 1;
auth('api')->setUser($usuario);
$request = fn(array $data) => Illuminate\Http\Request::create('/', 'POST', [], [], [], ['CONTENT_TYPE' => 'application/json'], json_encode($data));
$db->beginTransaction();
try {
    $tag = bin2hex(random_bytes(5));
    $producto = $db->table('productos')->insertGetId(['nombre' => 'QA reloj '.$tag, 'tipo' => 'SERVICIO', 'controla_stock' => 0, 'stock' => 0, 'precio_venta' => 1, 'duracion_minutos' => 1, 'activo' => 1]);
    $recurso = $db->table('recursos')->insertGetId(['codigo' => 'T'.$tag, 'nombre' => 'QA reloj '.$tag, 'tipo' => 'SAUNA_FAMILIAR', 'gestionado_servicio' => 1, 'capacidad_maxima' => 1, 'precio' => 0, 'activo' => 1, 'reservable' => 0]);
    $db->table('servicio_recursos')->insert(['producto_id' => $producto, 'recurso_id' => $recurso]);
    $ingreso = (new App\Http\Controllers\IngresosController())->store($request(['cantidad_adultos' => 1, 'llaves_entregadas' => 0, 'consumos' => [['producto_id' => $producto, 'cantidad' => 2]]]))->getData(true)['data']['id'];
    $sesiones = $db->table('consumos')->where('ingreso_id', $ingreso)->orderBy('id')->pluck('id');
    if ($sesiones->count() !== 2) throw new RuntimeException('Se esperaban dos sesiones');
    $estado = function () use ($recurso): array {
        $lista = (new App\Http\Controllers\RecursosServicioController())->index()->getData(true)['data']['recursos'];
        foreach ($lista as $item) if ((int)$item['id'] === $recurso) return $item;
        throw new RuntimeException('Recurso ausente');
    };
    $controlador = new App\Http\Controllers\ConsumosController();
    $controlador->iniciarServicio($request(['consumo_id' => $sesiones[0]]));
    if ($estado()['estado_disponibilidad'] !== 'OCUPADO') throw new RuntimeException('El recurso no figura ocupado');
    $horario = $db->table('servicios_activos')->where('consumo_id', $sesiones[0])->first(['hora_inicio', 'hora_fin_estimada']);
    $limite = microtime(true) + 80;
    do {
        sleep(1);
        $vencido = (bool)$db->selectOne('SELECT NOW() >= ? AS vencido', [$horario->hora_fin_estimada])->vencido;
    } while (!$vencido && microtime(true) < $limite);
    if (!$vencido) throw new RuntimeException('No se alcanzó el vencimiento');
    $libre = $estado();
    if ($libre['estado_disponibilidad'] !== 'LIBRE' || $libre['proxima_reserva'] !== null) throw new RuntimeException('No quedó libre sin reserva');
    $controlador->iniciarServicio($request(['consumo_id' => $sesiones[1]]));
    if ($estado()['estado_disponibilidad'] !== 'OCUPADO') throw new RuntimeException('No se reasignó');
    $posterior = $db->table('servicios_activos')->where('consumo_id', $sesiones[0])->first(['hora_inicio', 'hora_fin_estimada']);
    if ($horario != $posterior) throw new RuntimeException('Se alteró el horario original');
    echo "PASS: OCUPADO → LIBRE al vencer → OCUPADO al reasignar; horarios originales intactos\n";
} finally {
    $db->rollBack();
}
