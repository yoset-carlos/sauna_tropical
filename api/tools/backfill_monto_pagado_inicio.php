<?php

/**
 * Rellena `ingresos.monto_pagado_inicio` en los registros antiguos que quedaron
 * en 0 pese a tener `pagado_inicio = 1`.
 *
 * ¿Por qué existe? El frontend compensaba esos registros en caliente, subiendo
 * el monto pagado hasta cubrir `subtotal_acceso` (ActiveAccountsPage, bloque
 * "asumimos que pagó al menos la entrada"). Ese parche impedía distinguir un
 * adelanto PARCIAL de un pago completo, así que se retiró. Este script deja los
 * datos en el estado que el parche fingía, de una vez y en disco.
 *
 * Solo toca filas donde el dato falta de verdad:
 *     pagado_inicio = 1  AND  COALESCE(monto_pagado_inicio, 0) <= 0
 *
 * Nunca pisa un monto ya registrado, así que es idempotente: correrlo dos veces
 * no cambia nada la segunda vez.
 *
 * Uso:
 *     php api/tools/backfill_monto_pagado_inicio.php            # solo informa
 *     php api/tools/backfill_monto_pagado_inicio.php --apply    # escribe
 *
 * Lee las credenciales de `api/.env` con un parser mínimo: `config:cache` está
 * prohibido en este proyecto y arrancar Laravel aquí no aporta nada.
 */

declare(strict_types=1);

$apply = in_array('--apply', $argv, true);

$envPath = __DIR__ . '/../.env';
if (!is_file($envPath)) {
    fwrite(STDERR, "No encuentro api/.env en $envPath\n");
    exit(1);
}

$env = [];
foreach (file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
    $line = trim($line);
    if ($line === '' || $line[0] === '#' || !str_contains($line, '=')) {
        continue;
    }
    [$k, $v] = explode('=', $line, 2);
    $env[trim($k)] = trim(trim($v), "\"'");
}

$dsn = sprintf(
    'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
    $env['DB_HOST'] ?? '127.0.0.1',
    $env['DB_PORT'] ?? '3306',
    $env['DB_DATABASE'] ?? ''
);

try {
    $pdo = new PDO($dsn, $env['DB_USERNAME'] ?? 'root', $env['DB_PASSWORD'] ?? '', [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    ]);
} catch (PDOException $e) {
    fwrite(STDERR, 'No pude conectar: ' . $e->getMessage() . "\n");
    exit(1);
}

const CONDICION = 'pagado_inicio = 1 AND COALESCE(monto_pagado_inicio, 0) <= 0';

$afectados = $pdo->query('
    SELECT id, codigo, fecha_ingreso, estado, subtotal_acceso, total
    FROM ingresos
    WHERE ' . CONDICION . '
    ORDER BY fecha_ingreso DESC
')->fetchAll(PDO::FETCH_ASSOC);

printf("Base: %s\n", $env['DB_DATABASE'] ?? '?');
printf("Filas a rellenar: %d\n\n", count($afectados));

if (!$afectados) {
    echo "Nada que hacer. Los datos ya están consistentes.\n";
    exit(0);
}

// Una cuenta abierta se ve AHORA MISMO en la pantalla de cards, así que conviene
// mirarla con más cuidado que un histórico ya cerrado.
$abiertas = array_filter(
    $afectados,
    static fn (array $r): bool => in_array($r['estado'], ['ACTIVO', 'PENDIENTE_PAGO', 'PENDIENTE_DEVOLUCION'], true)
);

printf("  %-6s %-16s %-19s %-22s %10s %10s\n", 'id', 'codigo', 'fecha', 'estado', 'acceso', 'total');
foreach ($afectados as $r) {
    printf(
        "  %-6s %-16s %-19s %-22s %10s %10s\n",
        $r['id'], $r['codigo'], $r['fecha_ingreso'], $r['estado'], $r['subtotal_acceso'], $r['total']
    );
}

$sumaAcceso = array_sum(array_map(static fn (array $r): float => (float) $r['subtotal_acceso'], $afectados));
printf("\nSe registrará un total de S/ %s como ya cobrado.\n", number_format($sumaAcceso, 2));
printf("De esas filas, %d siguen ABIERTAS.\n", count($abiertas));

if (!$apply) {
    echo "\nSimulación: no se escribió nada. Repite con --apply para aplicarlo.\n";
    exit(0);
}

$pdo->beginTransaction();
try {
    $escritas = $pdo->exec('
        UPDATE ingresos
        SET monto_pagado_inicio = subtotal_acceso
        WHERE ' . CONDICION . '
    ');
    $pdo->commit();
} catch (Throwable $e) {
    $pdo->rollBack();
    fwrite(STDERR, 'Falló el UPDATE, no se cambió nada: ' . $e->getMessage() . "\n");
    exit(1);
}

$restantes = (int) $pdo->query('SELECT COUNT(*) FROM ingresos WHERE ' . CONDICION)->fetchColumn();

printf("\nFilas actualizadas: %d\n", $escritas);
printf("Filas que aún cumplen la condición: %d%s\n", $restantes, $restantes === 0 ? ' (correcto)' : ' (REVISAR)');

exit($restantes === 0 ? 0 : 1);
