<?php
/**
 * Configuración del harness de contrato.
 *
 * El harness restaura la base de datos antes de CADA caso, así que nunca debe
 * apuntar a la base de desarrollo. Trabaja siempre contra `sauna_qa`, servida
 * por una copia aislada del backend (`backend_qa/`).
 */

declare(strict_types=1);

/**
 * El harness DEBE compartir zona horaria con el sistema bajo prueba.
 *
 * El backend fija `America/Lima` en su front controller; el PHP de consola usa
 * el de php.ini, que aquí es UTC. Con 5 horas de diferencia, "hoy" no coincide
 * a partir de las 19:00 hora de Lima y la normalización de fechas recientes
 * deja de funcionar sin previo aviso.
 */
date_default_timezone_set('America/Lima');

return [
    // Binarios de XAMPP
    'mysql'     => 'C:\\xampp\\mysql\\bin\\mysql.exe',
    'mysqldump' => 'C:\\xampp\\mysql\\bin\\mysqldump.exe',

    'db' => [
        'host' => '127.0.0.1',
        'port' => 3306,
        'user' => 'root',
        'pass' => '',
        // Base de la que se toma el snapshot (solo lectura, nunca se escribe).
        'origen' => 'sauna_tropical',
        // Base contra la que corre el harness. Se borra y recrea sin piedad.
        'qa'     => 'sauna_qa',
    ],

    // Lado A: el sistema legacy (la verdad de referencia).
    'urlA' => 'http://localhost/sistema_s/backend_qa/public',

    // Lado B: el sistema nuevo.
    //
    // Durante la fase A0 apuntaba también al legacy, porque el criterio de
    // aceptación era legacy-contra-legacy. Desde A1 eso es una trampa: si se
    // olvida el `--b=`, el harness compara el legacy consigo mismo, sale verde
    // y NO prueba nada del código nuevo. Ya pasó una vez. El valor por defecto
    // es ahora Laravel; para volver a la comparación legacy-contra-legacy hay
    // que pedirla explícitamente con `--b=`.
    'urlB' => 'http://localhost/sistema_s/api/public',

    'rutas' => [
        'snapshot' => __DIR__ . '/snapshot.sql',
        'golden'   => __DIR__ . '/../../tests/contract/golden',
        'tmp'      => __DIR__ . '/.tmp',
    ],

    // Timeout por petición, en segundos.
    'timeout' => 30,
];
