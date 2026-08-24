<?php
/**
 * Comprobación de concurrencia.
 *
 * El harness A/B ejecutaba los casos DE UNO EN UNO —tenía que hacerlo, porque
 * restauraba la base entre caso y caso— así que era estructuralmente incapaz de
 * ver los fallos que solo aparecen con peticiones simultáneas. Se retiró con el
 * sistema anterior; esta comprobación no dependía de él y sigue haciendo falta. El navegador, en
 * cambio, dispara media docena a la vez nada más cargar una página.
 *
 * Este archivo existe por un fallo concreto que se coló por ese hueco: sin
 * `Env::disablePutenv()`, el adaptador putenv de phpdotenv filtraba variables
 * entre hilos de Apache y más de la mitad de las peticiones respondían 500
 * (detalle completo en bootstrap/app.php). En serie salían 20 doscientos
 * seguidos; el problema era invisible hasta abrir la aplicación de verdad.
 *
 * Solo mira el ESTADO HTTP.
 *
 * NO lo ejecutes a la vez que `doble_cobro.php`: el otro borra y recrea
 * `sauna_qa`, y las peticiones que caigan en ese hueco fallan con
 * «Table … doesn't exist». Es un falso positivo, no un problema de concurrencia.
 *
 *   php concurrencia.php               # 20 peticiones simultáneas por ruta
 *   php concurrencia.php --n=50
 */

declare(strict_types=1);

$cfg = require __DIR__ . '/config.php';

$n = 20;
foreach (array_slice($argv, 1) as $arg) {
    if (str_starts_with($arg, '--n=')) {
        $n = max(2, (int) substr($arg, 4));
    }
}

// Una ruta nativa de Laravel, una del puente legacy y una con parámetros. El
// puente es el que más importa: es el único que depende de `$_ENV`.
$rutas = [
    '/health',
    '/categorias',
    '/reservas/calendario?fecha=2026-04-20',
    '/timers/activos',
    '/dashboard/metrics',
];

echo "B: {$cfg['urlB']}\n";
echo "$n peticiones simultáneas por ruta\n";
echo str_repeat('─', 72) . "\n";

$fallos = 0;

foreach ($rutas as $ruta) {
    $multi = curl_multi_init();
    $handles = [];

    for ($i = 0; $i < $n; $i++) {
        $ch = curl_init($cfg['urlB'] . $ruta);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => $cfg['timeout'],
            CURLOPT_NOBODY         => false,
        ]);
        curl_multi_add_handle($multi, $ch);
        $handles[] = $ch;
    }

    do {
        curl_multi_exec($multi, $activos);
        curl_multi_select($multi);
    } while ($activos > 0);

    $estados = [];
    foreach ($handles as $ch) {
        $estados[] = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_multi_remove_handle($multi, $ch);
        curl_close($ch);
    }
    curl_multi_close($multi);

    $cuenta = array_count_values($estados);
    ksort($cuenta);
    $malos = array_sum(array_filter(
        $cuenta,
        static fn (int $codigo): bool => $codigo < 200 || $codigo >= 300,
        ARRAY_FILTER_USE_KEY
    ));

    $resumen = implode(' ', array_map(
        static fn (int $c, int $veces): string => "{$c}×{$veces}",
        array_keys($cuenta),
        $cuenta
    ));

    printf("%-42s %s\n", $ruta, ($malos === 0 ? 'OK   ' : 'FALLO ') . $resumen);
    $fallos += $malos;
}

echo str_repeat('─', 72) . "\n";

if ($fallos > 0) {
    echo "$fallos petición(es) no respondieron 2xx bajo concurrencia.\n";
    echo "Sospechoso número uno: estado compartido entre peticiones (putenv, ficheros\n";
    echo "de caché escritos en caliente, singletons). Mira storage/logs/laravel.log.\n";
    exit(1);
}

echo "Sin fallos bajo concurrencia.\n";
