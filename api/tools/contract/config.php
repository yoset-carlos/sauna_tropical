<?php
/**
 * Configuración de las herramientas de contrato.
 *
 * Restauran la base de datos antes de trabajar, así que nunca deben apuntar a la
 * base de desarrollo. Trabajan siempre contra `sauna_qa`.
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

    // La API. Se sigue llamando `urlB` porque durante la migración era el «lado
    // B» de una comparación contra el sistema anterior; ese lado A se retiró
    // junto con la copia del legacy, y lo que aquella comparación dejó escrito
    // está en `docs/10-divergencias-con-el-legacy.md`.
    'urlB' => 'http://localhost/sistema_s/api/public',

    'rutas' => [
        'snapshot' => __DIR__ . '/snapshot.sql',
        'tmp'      => __DIR__ . '/.tmp',
    ],

    // Timeout por petición, en segundos.
    'timeout' => 30,
];
