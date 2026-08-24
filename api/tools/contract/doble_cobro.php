<?php
/**
 * ¿Puede cobrarse dos veces la misma cuenta?
 *
 * El harness A/B no podia responder a esto: restauraba la base entre caso y caso y
 * ejecuta las peticiones de una en una, así que es estructuralmente ciego a los
 * fallos que solo aparecen con peticiones simultáneas (HALLAZGOS §5e). Y este
 * fallo es justo de esa clase.
 *
 * ── Qué se comprueba ────────────────────────────────────────────────────────
 *
 * `processCheckout()` abre una transacción, lee el ingreso y aborta si ya está
 * FINALIZADO. Si esa lectura no bloquea la fila, dos cobros simultáneos leen
 * ambos «ACTIVO» y ambos pasan la guarda.
 *
 * ── Lo que pasa de verdad, medido ───────────────────────────────────────────
 *
 * Con 10 cobros simultáneos y SIN el bloqueo: 1×201, 3×400 y **6×500**. No se
 * duplica el cobro, pero no por la guarda: la clave única `uk_serie_numero` de
 * `boletas` rechaza la segunda inserción, porque las dos calcularon el mismo
 * `MAX(numero)+1` ([D-13], el correlativo sin bloqueo). El cajero recibe un
 * error del servidor sin explicación.
 *
 * Con el bloqueo: 1×201 y 9×400, tres corridas seguidas. El segundo espera,
 * relee FINALIZADO y recibe el mensaje que le corresponde.
 *
 * Conviene subrayarlo porque cambia el orden de los arreglos: hoy esa clave
 * única es lo ÚNICO que impide el doble cobro por concurrencia. Arreglar
 * [D-13] dando a cada transacción un número propio, sin arreglar antes la
 * guarda, retiraría la red sin poner otra.
 *
 * El `disabled` del botón de cobrar tampoco cubre esto: protege contra el doble
 * clic en UNA pantalla, y el negocio trabaja con dos equipos a la vez.
 *
 * ── Cómo leerlo ─────────────────────────────────────────────────────────────
 *
 *   1 × 201 y el resto 400  → correcto: solo un cobro prosperó, y limpiamente.
 *   todo 401 o 403          → el token del harness caducó o perdió el rol.
 *   1 × 201 con algún 500   → la guarda no bloquea; salva la clave única.
 *   más de un 201           → FALLO: la cuenta se cobró varias veces.
 *
 * Se comprueba además cuántas boletas quedaron en la base, porque un 201 y un
 * 500 con la fila ya escrita también serían dos cobros.
 *
 * ── Uso ─────────────────────────────────────────────────────────────────────
 *
 *   php doble_cobro.php            # 8 cobros simultáneos
 *   php doble_cobro.php --n=20
 *
 * NO lo ejecutes a la vez que `concurrencia.php`: ambos restauran `sauna_qa`.
 */

declare(strict_types=1);

$cfg = require __DIR__ . '/config.php';
require __DIR__ . '/db.php';

// `/checkout` exige rol desde [A3]. Los tokens viven en un archivo propio desde
// que el manifiesto se fue con el harness A/B.
require __DIR__ . '/tokens.php';

$n = 8;
foreach (array_slice($argv, 1) as $arg) {
    if (str_starts_with($arg, '--n=')) {
        $n = max(2, (int) substr($arg, 4));
    }
}

/** Ingreso ACTIVO del snapshot. Debe 37,00 y no tiene nada pendiente de devolver. */
const INGRESO = 2031;

$db = new HarnessDb($cfg);
$qa = $cfg['db']['qa'];

echo "B: {$cfg['urlB']}\n";
echo "$n cobros simultáneos del ingreso " . INGRESO . "\n";
echo str_repeat('─', 72) . "\n";

echo "Restaurando {$qa}… ";
$db->restaurar();

// El cobro exige caja abierta. La del snapshot puede estar cerrada, así que se
// abre una explícitamente en vez de confiar en el estado heredado.
$db->sql($qa, "DELETE FROM caja_movimientos WHERE sesion_caja_id = 9500");
$db->sql($qa, "DELETE FROM sesiones_caja WHERE id = 9500");
$db->sql($qa, "INSERT INTO sesiones_caja (id, usuario_id, monto_inicial, estado, fecha_apertura)
               VALUES (9500, 1, 0, 'ABIERTA', NOW())");

$antes = (int) $db->scalar($qa, 'SELECT COUNT(*) FROM boletas WHERE ingreso_id = ' . INGRESO . ' AND anulada = 0');
echo "listo (boletas vivas antes: $antes)\n\n";

$cuerpo = json_encode([
    'ingreso_id'     => INGRESO,
    'monto_efectivo' => 100,
    'monto_yape'     => 0,
    'devolver_todo'  => true,
    'usuario_id'     => 1,
]);

$multi = curl_multi_init();
$handles = [];

for ($i = 0; $i < $n; $i++) {
    $ch = curl_init($cfg['urlB'] . '/checkout?token=' . TOKEN_QA);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $cuerpo,
        CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
        CURLOPT_TIMEOUT        => $cfg['timeout'],
    ]);
    curl_multi_add_handle($multi, $ch);
    $handles[] = $ch;
}

// Se lanzan todas y se espera a que terminen: `curl_multi_select` cede la CPU
// en vez de girar en vacío.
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

foreach ($cuenta as $codigo => $veces) {
    printf("  %d × %d\n", $codigo, $veces);
}

$cobrosAceptados = ($cuenta[201] ?? 0) + ($cuenta[200] ?? 0);
$despues = (int) $db->scalar($qa, 'SELECT COUNT(*) FROM boletas WHERE ingreso_id = ' . INGRESO . ' AND anulada = 0');
$boletasNuevas = $despues - $antes;

echo "\n";
printf("  cobros aceptados : %d\n", $cobrosAceptados);
printf("  boletas emitidas : %d\n", $boletasNuevas);
echo str_repeat('─', 72) . "\n";

if ($cobrosAceptados === 1 && $boletasNuevas === 1) {
    echo "OK  la cuenta solo se cobró una vez.\n";
    exit(0);
}

if ($cobrosAceptados === 0) {
    echo "INDETERMINADO: ningún cobro prosperó, así que la prueba no dice nada.\n";
    echo "Revisa que la caja quedara abierta y que el ingreso " . INGRESO . " siga ACTIVO.\n";
    exit(2);
}

echo "FALLO  la misma cuenta se cobró $cobrosAceptados veces y dejó $boletasNuevas boletas.\n";
echo "La guarda de reentrada de processCheckout() no está bloqueando la fila.\n";
exit(1);
