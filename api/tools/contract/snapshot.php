<?php
/**
 * Crea o restaura el snapshot de QA.
 *
 *   php snapshot.php --crear      Vuelca `sauna_tropical`, lo anonimiza y guarda snapshot.sql
 *   php snapshot.php --restaurar  Restaura snapshot.sql sobre `sauna_qa`
 */

declare(strict_types=1);

$cfg = require __DIR__ . '/config.php';
require __DIR__ . '/db.php';

$db = new HarnessDb($cfg);
$accion = $argv[1] ?? '--restaurar';

try {
    if ($accion === '--crear') {
        fwrite(STDOUT, "Creando snapshot desde `{$cfg['db']['origen']}`...\n");
        $info = $db->crearSnapshot();
        printf(
            "OK  %s\n    %s KB · %d clientes · %d ingresos · %d boletas\n",
            $info['archivo'],
            number_format($info['bytes'] / 1024, 0),
            $info['clientes'], $info['ingresos'], $info['boletas']
        );
    } elseif ($accion === '--restaurar') {
        $t0 = microtime(true);
        $db->restaurar();
        printf("OK  snapshot restaurado en `%s` (%.1f s)\n", $cfg['db']['qa'], microtime(true) - $t0);
    } else {
        fwrite(STDERR, "Uso: php snapshot.php [--crear|--restaurar]\n");
        exit(2);
    }
} catch (Throwable $e) {
    fwrite(STDERR, 'ERROR: ' . $e->getMessage() . "\n");
    exit(1);
}
