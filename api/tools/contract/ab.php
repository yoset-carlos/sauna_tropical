<?php
/**
 * Harness A/B de contrato.
 *
 * Por cada caso: restaura el snapshot, llama al lado A, captura respuesta y
 * efectos en BD; restaura otra vez, llama al lado B, captura lo mismo; normaliza
 * y compara. El diff de base de datos es lo que hace útil el harness: un endpoint
 * que confirma la transacción donde el legacy hacía rollback devuelve exactamente
 * el mismo JSON de error y solo el volcado delata la diferencia.
 *
 *   php ab.php --all                    A/B completo
 *   php ab.php --only=productos.*       A/B de un subconjunto
 *   php ab.php --capture                Congela los golden desde el lado A
 *   php ab.php --list                   Lista los casos del manifiesto
 */

declare(strict_types=1);

$cfg = require __DIR__ . '/config.php';
require __DIR__ . '/db.php';
require __DIR__ . '/http.php';
require __DIR__ . '/normalize.php';

$manifiesto = require __DIR__ . '/manifest.php';

/*
 * Guardarraíl: claves repetidas en el manifiesto.
 *
 * `manifest.php` es un array literal enorme. Si dos casos comparten nombre, PHP
 * NO avisa: el segundo pisa al primero y el caso desaparece de la corrida sin
 * dejar rastro. Pasó de verdad —tres colisiones al ir añadiendo fases— y el
 * único síntoma era que el total salía más bajo de lo esperado, algo que nadie
 * mira cuando el resumen dice «todo OK».
 *
 * Se cuentan las claves ESCRITAS en el fichero y se comparan con las que PHP
 * carga. Si no cuadran, se aborta antes de tocar la base.
 */
$escritas = [];
preg_match_all("/^    '([a-z0-9_.]+)' => \[/m", file_get_contents(__DIR__ . '/manifest.php'), $mKeys);
foreach (array_count_values($mKeys[1]) as $clave => $veces) {
    if ($veces > 1) {
        $escritas[] = "  $clave (x$veces)";
    }
}
if ($escritas !== []) {
    fwrite(STDERR, "Claves duplicadas en manifest.php: la última pisa a la anterior y el caso se pierde.\n"
        . implode("\n", $escritas) . "\n");
    exit(2);
}

// ───────────────────────────── Argumentos ─────────────────────────────
$opts = ['modo' => null, 'filtro' => '*'];
foreach (array_slice($argv, 1) as $arg) {
    if ($arg === '--all')          { $opts['modo'] = 'ab'; }
    elseif ($arg === '--capture')  { $opts['modo'] = 'capture'; }
    elseif ($arg === '--list')     { $opts['modo'] = 'list'; }
    elseif (str_starts_with($arg, '--only=')) { $opts['filtro'] = substr($arg, 7); $opts['modo'] ??= 'ab'; }
    elseif (str_starts_with($arg, '--b='))    { $cfg['urlB'] = substr($arg, 4); }
    // `--a=` permite mover el lado legacy a otro servidor. Útil cuando Apache no
    // está disponible: con `php -S` en ambos lados la comparación sigue siendo
    // justa, porque los dos corren bajo el mismo sustrato.
    elseif (str_starts_with($arg, '--a='))    { $cfg['urlA'] = substr($arg, 4); }
}
if ($opts['modo'] === null) {
    fwrite(STDERR, "Uso: php ab.php [--all|--capture|--list] [--only=patron] [--b=url]\n");
    exit(2);
}

/*
 * Guardarraíl: el lado B tiene que apuntar a la base de QA.
 *
 * El harness restaura `sauna_qa` antes de CADA caso y luego llama a
 * `api/public`, dando por hecho que esa aplicación habla con `sauna_qa`. Si
 * alguien apunta `api/.env` a la base real —cosa razonable de querer, porque es
 * la que usa el sistema de verdad— y se olvida de devolverlo, esta corrida
 * escribiría en producción: 277 casos que borran consumos, anulan boletas,
 * cierran cajas y reprograman reservas.
 *
 * No es hipotético: `api/.env` apunta a la base real siempre que alguien quiere
 * usar el sistema, porque con `sauna_qa` las contraseñas están anonimizadas y
 * nadie puede entrar. El cambio de ida y vuelta es el flujo normal, así que la
 * comprobación tiene que estar aquí.
 */
// Solo para los modos que TOCAN la base: `--list` no escribe nada y debe
// funcionar siempre, apunte donde apunte la configuración.
$envB = __DIR__ . '/../../.env';
if (in_array($opts['modo'], ['ab', 'capture'], true) && is_file($envB)) {
    preg_match('/^DB_DATABASE\s*=\s*(.+)$/m', file_get_contents($envB), $mDb);
    // El `\r` importa: los .env de este proyecto tienen finales de línea de
    // Windows, y sin recortarlo la comparación falla siempre.
    $baseB = trim($mDb[1] ?? '', " \t\r\n\"'");

    if ($baseB !== $cfg['db']['qa']) {
        fwrite(STDERR, sprintf(
            "ABORTADO: el lado B apunta a `%s` y el harness restaura `%s`.\n"
            . "Correrlo así escribiría en esa base. Cambia DB_DATABASE en api/.env\n"
            . "a `%s`, ejecuta las pruebas, y devuélvelo a `%s` cuando termines.\n",
            $baseB, $cfg['db']['qa'], $cfg['db']['qa'], $baseB
        ));
        exit(2);
    }

    /*
     * Segundo guardarraíl, de la misma familia: la facturación electrónica.
     *
     * Entre los casos hay varios checkouts que cobran de verdad, y cada cobro
     * apunta y trata de emitir una boleta electrónica. Con el interruptor
     * encendido, una corrida completa dispararía esas emisiones contra SUNAT
     * —documentos fiscales reales, que no se borran: se anulan—, además de
     * gastar cuota del plan y meter la latencia de la red en cada caso.
     *
     * `FACTURACION_ENABLED=false` es el valor por defecto justo por esto; esta
     * comprobación cubre el día en que alguien lo enciende para probar a mano y
     * se olvida de apagarlo.
     */
    preg_match('/^FACTURACION_ENABLED\s*=\s*(.+)$/m', file_get_contents($envB), $mFac);
    $facturacion = strtolower(trim($mFac[1] ?? 'false', " \t\r\n\"'"));

    if (in_array($facturacion, ['1', 'true', 'on', 'yes'], true)) {
        fwrite(STDERR,
            "ABORTADO: FACTURACION_ENABLED está encendido en api/.env.\n"
            . "Los casos de checkout emitirían boletas REALES contra SUNAT.\n"
            . "Ponlo a false, ejecuta las pruebas, y vuelve a encenderlo si lo necesitas.\n"
        );
        exit(2);
    }
}

$casos = array_filter($manifiesto, fn($k) => fnmatch($opts['filtro'], $k), ARRAY_FILTER_USE_KEY);
if ($casos === []) {
    fwrite(STDERR, "Ningún caso coincide con `{$opts['filtro']}`\n");
    exit(2);
}

if ($opts['modo'] === 'list') {
    foreach ($casos as $nombre => $c) {
        printf("%-46s %-6s %s%s\n", $nombre, $c['method'], $c['path'],
            !empty($c['mutating']) ? '  [escribe: ' . implode(',', $c['tables'] ?? []) . ']' : '');
    }
    printf("\n%d casos\n", count($casos));
    exit(0);
}

// ───────────────────────────── Precondiciones ─────────────────────────
/** SQL que deja la base lista para casos que exigen cierto estado. */
function sqlPrecondicion(string $nombre): string
{
    return match ($nombre) {
        // Abre una sesión de caja con id y fechas FIJOS. `created_at` debe ir
        // explícito: con el DEFAULT CURRENT_TIMESTAMP cada ejecución difiere.
        'caja_abierta' => "INSERT INTO sesiones_caja
                (id, usuario_id, monto_inicial, fecha_apertura, estado, notas_apertura, created_at)
            VALUES (9001, 1, 100.00, '2026-04-20 08:00:00', 'ABIERTA', 'precondicion harness', '2026-04-20 08:00:00')",

        /*
         * Dos empleados de referencia para el borrado de personal.
         *
         * No se reutiliza ninguno de los 8 del snapshot a propósito: cuál de
         * ellos tiene rastro y cuál no depende de los datos, y el caso quedaría
         * a merced de un futuro re-volcado. Con ids fijos —9201 limpio, 9202 con
         * un movimiento de stock a su nombre— cada lado ve exactamente lo mismo.
         *
         * `created_at` explícito por el mismo motivo que en `caja_abierta`: con
         * el DEFAULT CURRENT_TIMESTAMP el diff nunca sería cero.
         */
        'personal_borrable' => "INSERT INTO usuarios
                (id, username, password_hash, nombre_completo, activo, created_at, updated_at)
            VALUES (9201, 'qa_borrable', '\$2y\$10\$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZ012',
                    'QA BORRABLE', 1, '2026-04-20 08:00:00', '2026-04-20 08:00:00');
            INSERT INTO usuario_roles (id, usuario_id, rol_id, created_at)
            VALUES (9201, 9201, 1, '2026-04-20 08:00:00')",

        'personal_con_rastro' => "INSERT INTO usuarios
                (id, username, password_hash, nombre_completo, activo, created_at, updated_at)
            VALUES (9202, 'qa_con_rastro', '\$2y\$10\$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZ012',
                    'QA CON RASTRO', 1, '2026-04-20 08:00:00', '2026-04-20 08:00:00');
            INSERT INTO historial_stock
                (id, producto_id, tipo_movimiento, cantidad, stock_anterior, stock_actual, motivo, usuario_id, created_at)
            VALUES (9202, 1, 'AJUSTE_MANUAL', 1, 10, 11, 'precondicion harness', 9202, '2026-04-20 08:05:00')",

        // [D-0] Abre un hueco en el correlativo borrando un ingreso que no es el
        // último. Con el `COUNT(*)+1` original, la siguiente apertura de cuenta
        // apuntaba a un código ya existente y fallaba con 1062, bloqueando
        // recepción por completo.
        'hueco_en_correlativo' => "DELETE FROM ingresos WHERE codigo = 'ING-2026-00500'",

        /*
         * Reservas de referencia para el 2026-04-20. La tabla `reservas` está
         * VACÍA en el snapshot, así que sin esto los casos solo cubrirían altas
         * y errores: la detección de solapamiento —que es donde vive la lógica
         * interesante— nunca llegaría a ejecutarse.
         *
         * Se apoyan en la capacidad de cada recurso, porque `existeConflicto()`
         * no busca un solapamiento booleano sino que CUENTA reservas superpuestas
         * y las compara contra `capacidad_maxima`:
         *
         *   recurso 3 «Sauna Pareja», capacidad 2 → se siembra AL COMPLETO
         *     9101  10:00-11:30  CONFIRMADA
         *     9102  10:00-11:30  PENDIENTE
         *   recurso 1 «Sauna Familiar», capacidad 6 → con sitio de sobra
         *     9103  14:00-15:30  CONFIRMADA
         *   recurso 5 «Jacuzzi» → cancelada, no debe contar ni listarse
         *     9104  09:00-10:00  CANCELADA
         *   recurso 10 «Ducha», capacidad 2 → lleno, pero con estados que NO
         *   bloquean; sí se lista la COMPLETADA, porque las dos listas de
         *   estados excluidos son distintas (ver el manifiesto)
         *     9105  12:00-12:20  COMPLETADA
         *     9106  12:00-12:20  NO_SHOW
         *
         * Ids y fechas fijos: con los valores por defecto de created_at/updated_at
         * cada ejecución diferiría y el diff nunca sería cero.
         */
        'reservas_sembradas' => "INSERT INTO reservas
                (id, codigo, cliente_id, nombre_temporal, recurso_id, fecha, hora_inicio, hora_fin,
                 duracion_minutos, estado, precio_total, adelanto, origen, creado_por, created_at, updated_at)
            VALUES
                (9101, 'RES-20260420-A001', 241, NULL, 3, '2026-04-20', '10:00:00', '11:30:00',
                 90, 'CONFIRMADA', 35.00, 10.00, 'PRESENCIAL', 1, '2026-04-19 08:00:00', '2026-04-19 08:00:00'),
                (9102, 'RES-20260420-A002', NULL, 'RESERVA SEMBRADA 2', 3, '2026-04-20', '10:00:00', '11:30:00',
                 90, 'PENDIENTE', 35.00, 0.00, 'TELEFONO', 1, '2026-04-19 08:05:00', '2026-04-19 08:05:00'),
                (9103, 'RES-20260420-A003', NULL, 'RESERVA SEMBRADA 3', 1, '2026-04-20', '14:00:00', '15:30:00',
                 90, 'CONFIRMADA', 35.00, 0.00, 'PRESENCIAL', 1, '2026-04-19 08:10:00', '2026-04-19 08:10:00'),
                (9104, 'RES-20260420-A004', NULL, 'RESERVA CANCELADA', 5, '2026-04-20', '09:00:00', '10:00:00',
                 60, 'CANCELADA', 60.00, 0.00, 'WEB', 1, '2026-04-19 08:15:00', '2026-04-19 08:15:00'),
                (9105, 'RES-20260420-A005', NULL, 'RESERVA COMPLETADA', 10, '2026-04-20', '12:00:00', '12:20:00',
                 20, 'COMPLETADA', 5.00, 0.00, 'PRESENCIAL', 1, '2026-04-19 08:20:00', '2026-04-19 08:20:00'),
                (9106, 'RES-20260420-A006', NULL, 'RESERVA NO SHOW', 10, '2026-04-20', '12:00:00', '12:20:00',
                 20, 'NO_SHOW', 5.00, 0.00, 'PRESENCIAL', 1, '2026-04-19 08:25:00', '2026-04-19 08:25:00')",

        /*
         * Consumos y temporizadores de referencia sobre el ingreso 2032.
         *
         * En el snapshot los 123 `servicios_activos` están TODOS en FINALIZADO,
         * así que `/timers/activos` devuelve una lista vacía y ni `getTimer()` ni
         * `iniciarServicio()` ni `extender()` llegan a ejecutar su lógica. Sin
         * esto la fase A7 se validaría solo con errores de validación.
         *
         *   9201 SERVICIO  → 9301 PENDIENTE, recurso 1
         *        rama «aún no ha arrancado»: quedan `duracion_original` minutos
         *        enteros y las alertas están apagadas. Determinista.
         *   9202 SERVICIO  → 9302 EN_CURSO con hora_fin_estimada en el PASADO,
         *        recurso NULL. Rama «reloj corriendo», pero con fecha fija: el
         *        resultado se recorta a cero y `vencido` es true, así que tampoco
         *        depende del momento de la corrida. Además, al no tener recurso,
         *        `producto_nombre` cae al nombre del producto en vez del recurso.
         *   9203 ALQUILER EN_USO → para `devolver()`.
         *   9204 VENTA del producto 404 (categoría 4, stock 0) → es la prueba de
         *        la regla 3 de D-4: al borrarlo se repone stock que jamás se
         *        descontó.
         *
         * `consumos.total` es GENERATED STORED: incluirla daría error 3105.
         */
        'servicios_sembrados' => "INSERT INTO consumos
                (id, ingreso_id, producto_id, tipo, cantidad, precio_unitario, estado_alquiler, created_at, updated_at)
            VALUES
                (9201, 2032, 25, 'SERVICIO', 1, 40.00, NULL, '2026-04-20 09:00:00', '2026-04-20 09:00:00'),
                (9202, 2032, 25, 'SERVICIO', 1, 40.00, NULL, '2026-04-20 09:05:00', '2026-04-20 09:05:00'),
                (9203, 2032,  9, 'ALQUILER', 1, 10.00, 'EN_USO', '2026-04-20 09:10:00', '2026-04-20 09:10:00'),
                (9204, 2032, 404, 'VENTA', 2, 0.00, NULL, '2026-04-20 09:15:00', '2026-04-20 09:15:00');
            INSERT INTO servicios_activos
                (id, consumo_id, recurso_id, ingreso_id, hora_inicio, hora_fin_estimada,
                 duracion_original, extensiones_minutos, estado, created_at, updated_at)
            VALUES
                (9301, 9201, 1, 2032, NULL, NULL, 90, 0, 'PENDIENTE',
                 '2026-04-20 09:00:00', '2026-04-20 09:00:00'),
                (9302, 9202, NULL, 2032, '2026-04-20 10:00:00', '2026-04-20 11:30:00', 90, 0, 'EN_CURSO',
                 '2026-04-20 09:05:00', '2026-04-20 09:05:00')",

        /*
         * Mueve la boleta del ingreso 2024 a una sesión de caja ABIERTA.
         *
         * En el snapshot esa boleta pertenece a una sesión ya cerrada, así que
         * editarla exige rol de administrador. Esta precondición monta el caso
         * contrario —el turno en curso— para comprobar que el cajero sigue
         * corrigiendo sin token, que es la mitad que no debe romperse.
         */
        'boleta_en_caja_abierta' => "INSERT INTO sesiones_caja
                (id, usuario_id, monto_inicial, fecha_apertura, estado, created_at)
            VALUES (9002, 1, 50.00, '2026-04-20 08:00:00', 'ABIERTA', '2026-04-20 08:00:00');
            UPDATE boletas SET sesion_caja_id = 9002 WHERE ingreso_id = 2024",

        /*
         * Sesión de caja CON DINERO, con Yape de por medio para que el arqueo
         * discrimine. Con la caja vacía todas las fórmulas dan el monto inicial
         * y el caso no probaría nada.
         *
         *   monto_inicial                        100
         *   boleta 9401  total 50, en efectivo     → 50 al cajón
         *   boleta 9402  total 30, todo por Yape   →  0 al cajón
         *   boleta 9403  total 20, ANULADA         → no cuenta
         *   movimiento manual  +15   ·   movimiento manual −5
         *
         *   efectivo real en el cajón: 100 + 50 + 15 − 5 = 160
         *
         * Las boletas cumplen `total = efectivo + digital`, como el 99,7 % de
         * las reales (1.599 de 1.604). Una versión anterior de esta precondición
         * sembraba `monto_efectivo = 60` para un total de 50, imitando el
         * comentario del legacy que decía que ese campo guardaba el billete
         * entregado con el vuelto dentro. Los datos demostraron que **ese
         * comentario era falso**, así que el fixture se corrigió: seguir un
         * comentario equivocado hacía parecer errónea la fórmula correcta.
         *
         * Divergencia esperada con el legacy en esta sesión:
         *   A  neto_efectivo 160 · monto_esperado 190  (dos cifras incompatibles)
         *   B  ambas 160, y es lo que el cierre usará
         *
         * `numero` va en el rango 90xx para no chocar con el correlativo real de
         * boletas, que anda por 1653.
         */
        /*
         * Usuarios con credenciales CONOCIDAS para los casos de login.
         *
         * Ningún usuario del snapshot sirve: sus contraseñas son hashes reales
         * cuyo texto no está en ninguna parte, y ninguno tiene PIN. Estos dos se
         * siembran con hashes bcrypt FIJOS —no generados en cada corrida— para
         * que el caso sea reproducible:
         *
         *   9701 qa_activo     contraseña «qa-contrato-2026», PIN 4721
         *   9702 qa_inactivo   misma contraseña, activo = 0  → debe dar 403
         *
         * El 9701 es además el único usuario con PIN, así que el barrido de
         * `loginWithPin` recorre exactamente una fila. Ver [D-15].
         */
        'usuarios_credenciales' => "INSERT INTO usuarios
                (id, username, password_hash, nombre_completo, activo, pin_code, created_at, updated_at)
            VALUES
                (9701, 'qa_activo',
                 '\$2y\$10\$7kxZ8T7p97NuMLcmLtChJOF8dVj/clM/yrO4JJgIdIrZJDLNdsVJG',
                 'USUARIO QA ACTIVO', 1,
                 '\$2y\$10\$vYLkkwErMt3cfFrq5b1fduwaGqUlhic4yIL8Yd7q1VJ6kCdR6TbAO',
                 '2026-04-20 08:00:00', '2026-04-20 08:00:00'),
                (9702, 'qa_inactivo',
                 '\$2y\$10\$7kxZ8T7p97NuMLcmLtChJOF8dVj/clM/yrO4JJgIdIrZJDLNdsVJG',
                 'USUARIO QA INACTIVO', 0, NULL,
                 '2026-04-20 08:00:00', '2026-04-20 08:00:00');
            INSERT INTO usuario_roles (usuario_id, rol_id) VALUES (9701, 1), (9701, 3)",

        /*
         * [D-14] Solicitud PENDIENTE atada al ingreso 2024, que tiene boleta.
         *
         * Sirve para dos cosas: cubrir aprobar/rechazar/duplicada, y demostrar
         * que editar la boleta NO la cierra. `markSolicitudAsCompleted()` hace
         * UPDATE sobre `solicitudes_ajuste` (singular), una tabla vestigial que
         * siempre está vacía; la real es `solicitudes_ajustes` (plural).
         *
         * Ojo con `usuario_id`: es NOT NULL con DEFAULT 1 y el INSERT del código
         * nunca la rellena, así que toda solicitud queda atribuida al usuario 1
         * en esa columna. El solicitante de verdad va en `solicitante_id`.
         */
        /*
         * [D-14 arreglado] Solicitud APROBADA por un administrador sobre el
         * ingreso 2024, cuya boleta se mueve a una caja abierta para que el
         * cajero pueda editarla sin rol.
         *
         * Sirve para fijar la transición nueva: editar la boleta completa la
         * solicitud. El legacy no la tocaba nunca —escribía en la tabla
         * vestigial `solicitudes_ajuste`, sin `s`—, así que este caso diverge.
         */
        'solicitud_aprobada' => "INSERT INTO sesiones_caja
                (id, usuario_id, monto_inicial, fecha_apertura, estado, created_at)
            VALUES (9002, 1, 50.00, '2026-04-20 08:00:00', 'ABIERTA', '2026-04-20 08:00:00');
            UPDATE boletas SET sesion_caja_id = 9002 WHERE ingreso_id = 2024;
            INSERT INTO solicitudes_ajustes
                (id, ingreso_id, solicitante_id, motivo, monto, tipo, estado, vista_por_solicitante, created_at, updated_at)
            VALUES
                (9601, 2024, 1, 'aprobada por el admin', 25.00, 'salida', 'APROBADA', 0, '2026-04-20 09:00:00', '2026-04-20 09:00:00'),
                (9602, 2030, 1, 'nadie la aprobo', 25.00, 'salida', 'PENDIENTE', 0, '2026-04-20 09:00:00', '2026-04-20 09:00:00')",

        /*
         * [D-17] Ingreso con personas en las columnas que nacieron de la errata
         * y de la ñ: `cantidad_adolecentes` y `cantidad_se_ores`. Son las claves
         * que `getAjusteItems` devuelve de verdad con las tarifas reales, y las
         * que el legacy NO escribía al editar.
         */
        'ingreso_con_cantidades_raras' => "INSERT INTO sesiones_caja
                (id, usuario_id, monto_inicial, fecha_apertura, estado, created_at)
            VALUES (9002, 1, 50.00, '2026-04-20 08:00:00', 'ABIERTA', '2026-04-20 08:00:00');
            UPDATE boletas SET sesion_caja_id = 9002 WHERE ingreso_id = 2024;
            UPDATE ingresos SET
                cantidad_ninos = 0, cantidad_adolescentes = 0, cantidad_adolecentes = 2,
                cantidad_adultos = 0, cantidad_adultos_mayores = 0, cantidad_academia = 0,
                cantidad_senores = 0, cantidad_se_ores = 1
            WHERE id = 2024",

        'solicitud_pendiente' => "INSERT INTO solicitudes_ajustes
                (id, ingreso_id, solicitante_id, motivo, monto, tipo, estado, vista_por_solicitante, created_at, updated_at)
            VALUES
                (9601, 2024, 1, 'ajuste de contrato', 25.00, 'salida', 'PENDIENTE', 0, '2026-04-20 09:00:00', '2026-04-20 09:00:00'),
                (9602, NULL, 1, 'ajuste suelto de caja', 10.00, 'ingreso', 'APROBADA', 0, '2026-04-20 09:10:00', '2026-04-20 09:10:00')",

        'caja_con_actividad' => "INSERT INTO sesiones_caja
                (id, usuario_id, monto_inicial, fecha_apertura, estado, notas_apertura, created_at)
            VALUES (9001, 1, 100.00, '2026-04-20 08:00:00', 'ABIERTA', 'precondicion harness', '2026-04-20 08:00:00');
            INSERT INTO boletas
                (id, serie, numero, ingreso_id, cliente_nombre, subtotal, total, metodo_pago,
                 monto_efectivo, monto_yape, monto_plin, monto_transferencia, monto_tarjeta,
                 anulada, sesion_caja_id, usuario_id, created_at)
            VALUES
                (9401, 'B001', 9001, 2024, 'QA EFECTIVO', 42.37, 50.00, 'EFECTIVO',
                 50.00, 0.00, 0.00, 0.00, 0.00, 0, 9001, 1, '2026-04-20 09:00:00'),
                (9402, 'B001', 9002, 2024, 'QA YAPE', 25.42, 30.00, 'YAPE',
                 0.00, 30.00, 0.00, 0.00, 0.00, 0, 9001, 1, '2026-04-20 09:30:00'),
                (9403, 'B001', 9003, 2024, 'QA ANULADA', 16.95, 20.00, 'EFECTIVO',
                 20.00, 0.00, 0.00, 0.00, 0.00, 1, 9001, 1, '2026-04-20 09:45:00');
            INSERT INTO caja_movimientos
                (id, sesion_caja_id, usuario_id, tipo, monto, concepto, notas, created_at)
            VALUES
                (9501, 9001, 1, 'INGRESO', 15.00, 'aporte de contrato', NULL, '2026-04-20 10:00:00'),
                (9502, 9001, 1, 'EGRESO', 5.00, 'gasto de contrato', NULL, '2026-04-20 10:15:00')",
        default => throw new RuntimeException("Precondición desconocida: $nombre"),
    };
}

// ───────────────────────────── Ejecución ──────────────────────────────
$db   = new HarnessDb($cfg);
$http = new HarnessHttp($cfg['timeout']);
$norm = new Normalizador();

@mkdir($cfg['rutas']['golden'], 0777, true);
@mkdir($cfg['rutas']['tmp'], 0777, true);

/** Prepara la base y ejecuta un lado. */
function ejecutarLado(array $caso, string $baseUrl, HarnessDb $db, HarnessHttp $http): array
{
    $db->restaurar();
    foreach ($caso['requires'] ?? [] as $pre) {
        $db->sql($GLOBALS['cfg']['db']['qa'], sqlPrecondicion($pre));
    }

    $url = rtrim($baseUrl, '/') . $caso['path'];
    if (!empty($caso['query'])) {
        $url .= '?' . http_build_query($caso['query']);
    }

    $res = $http->pedir($url, $caso['method'], $caso['body'] ?? null, $caso['headers'] ?? []);
    $res['dump'] = !empty($caso['mutating']) ? $db->volcarTablas($caso['tables'] ?? []) : '';
    // `esquema` es aparte de `tables` a propósito: solo unos pocos endpoints
    // alteran la estructura, y `SHOW CREATE TABLE` no es gratis.
    $res['esquema'] = $db->volcarEsquema($caso['esquema'] ?? []);
    return $res;
}

/** Reduce una ejecución a la forma comparable. */
function comparable(array $res, array $caso, Normalizador $norm): array
{
    return [
        'status'  => $res['status'],
        'headers' => $norm->cabeceras($res['headers']),
        // Avisos de PHP emitidos antes del JSON: parte del comportamiento observable.
        'ruido'   => $norm->ruido($res['ruido'] ?? null),
        'json'    => $norm->respuesta($res['json'], $caso['volatile'] ?? [], $caso['listas_sin_orden'] ?? []),
        // Si ni siquiera hay JSON reconocible se compara el cuerpo crudo:
        // un fatal error también es comportamiento observable.
        'body_no_json' => $res['json'] === null ? $res['body'] : null,
        'dump'    => $norm->volcado($res['dump']),
        'esquema' => $res['esquema'] ?? '',
    ];
}

$fallos = [];
$desviacionesUsadas = [];
$ok = 0;
$i = 0;
$total = count($casos);
$t0 = microtime(true);

// Qué se está comparando, SIEMPRE a la vista. Comparar el legacy consigo mismo
// sin darse cuenta produce una corrida en verde que no prueba nada del código
// nuevo; ya ocurrió una vez por olvidar el `--b=`.
printf("A: %s\nB: %s\n", $cfg['urlA'], $cfg['urlB']);
if ($opts['modo'] === 'ab' && rtrim($cfg['urlA'], '/') === rtrim($cfg['urlB'], '/')) {
    echo "AVISO: ambos lados apuntan al MISMO servidor. La corrida no prueba el código nuevo.\n";
}
echo str_repeat('─', 72) . "\n";

foreach ($casos as $nombre => $caso) {
    $i++;
    printf("[%3d/%d] %-46s ", $i, $total, $nombre);

    try {
        $a = ejecutarLado($caso, $cfg['urlA'], $db, $http);
        if ($a['error'] !== null) {
            throw new RuntimeException('lado A: ' . $a['error']);
        }
        $ca = comparable($a, $caso, $norm);

        $rutaGolden = $cfg['rutas']['golden'] . '/' . $nombre . '.json';

        if ($opts['modo'] === 'capture') {
            // El golden guarda el contrato observable + una huella del efecto en
            // BD, no el volcado entero: eran 74 MB para 130 casos, imposible de
            // versionar. El A/B sigue comparando el volcado completo en memoria,
            // que es donde está la red de seguridad; el hash solo sirve para que
            // el test de regresión detecte "esto cambió" y mande a mirar el A/B.
            $paraGolden = $ca;
            $paraGolden['dump'] = [
                'sha256' => hash('sha256', $ca['dump']),
                'filas'  => $ca['dump'] === '' ? 0 : substr_count($ca['dump'], "\n") + 1,
            ];
            // El esquema sí cabe entero y se guarda tal cual: es lo que documenta
            // qué expresión GENERATED deja cada endpoint de tarifas. Un hash
            // diría «cambió» sin decir a qué.
            if ($ca['esquema'] === '') {
                unset($paraGolden['esquema']);
            }
            file_put_contents($rutaGolden, $norm->aJson($paraGolden));
            $marca = ($caso['expect_status'] ?? null) !== null && $ca['status'] !== $caso['expect_status']
                ? sprintf('OK (estado %d, esperado %d)', $ca['status'], $caso['expect_status'])
                : 'OK (' . $ca['status'] . ')';
            echo $marca . "\n";
            $ok++;
            continue;
        }

        $b  = ejecutarLado($caso, $cfg['urlB'], $db, $http);
        if ($b['error'] !== null) {
            throw new RuntimeException('lado B: ' . $b['error']);
        }
        $cb = comparable($b, $caso, $norm);

        $difs = [];
        if ($ca['status'] !== $cb['status']) {
            $difs[] = sprintf('estado: A=%d B=%d', $ca['status'], $cb['status']);
        }
        if ($norm->aJson($ca['headers']) !== $norm->aJson($cb['headers'])) {
            $difs[] = 'cabeceras';
        }
        if ($norm->aJson($ca['json']) !== $norm->aJson($cb['json'])) {
            $difs[] = 'cuerpo';
        }
        if (($ca['ruido'] ?? null) !== ($cb['ruido'] ?? null)) {
            $difs[] = 'avisos php';
        }
        if (($ca['body_no_json'] ?? null) !== ($cb['body_no_json'] ?? null)) {
            $difs[] = 'cuerpo-no-json';
        }
        if ($ca['dump'] !== $cb['dump']) {
            $difs[] = 'efectos en BD';
        }
        // Solo para los casos que declaran `esquema`: el DDL en caliente de
        // `syncIngresosColumns()` reescribe la expresión GENERATED de
        // `total_personas`, y eso no aparece en el volcado de datos.
        if ($ca['esquema'] !== $cb['esquema']) {
            $difs[] = 'estructura de tablas';
        }

        /*
         * Desviaciones aprobadas: dimensiones cuya diferencia es intencionada.
         * Cada una exige justificación escrita en el manifiesto; se informan
         * siempre, para que nunca pasen inadvertidas.
         *
         * El emparejamiento es por NOMBRE de dimensión, no por la cadena
         * completa: `estado` se compone como «estado: A=200 B=401» para que el
         * fallo se lea de un vistazo, así que compararla literalmente nunca
         * casaría. Se recorta por el primer `:` y se conserva el detalle para
         * mostrarlo.
         */
        $aprobadas = $caso['desviaciones'] ?? [];
        $dimension = static fn (string $d): string => explode(':', $d, 2)[0];

        $toleradas = [];
        $restantes = [];
        foreach ($difs as $d) {
            if (isset($aprobadas[$dimension($d)])) {
                $toleradas[] = $d;
            } else {
                $restantes[] = $d;
            }
        }
        $difs = $restantes;

        if ($difs === []) {
            $nota = $toleradas === []
                ? ''
                : ' · desviación aprobada: ' . implode(', ', array_map(
                    fn (string $d): string => $d . ' (' . $aprobadas[$dimension($d)] . ')',
                    $toleradas
                ));
            echo 'OK (' . $ca['status'] . ')' . $nota . "\n";
            $ok++;
            if ($toleradas !== []) {
                $desviacionesUsadas[$nombre] = $toleradas;
            }
        } else {
            echo "FALLO -> " . implode(', ', $difs) . "\n";
            $fallos[$nombre] = ['difs' => $difs, 'a' => $ca, 'b' => $cb];
            file_put_contents($cfg['rutas']['tmp'] . "/diff.$nombre.A.json", $norm->aJson($ca));
            file_put_contents($cfg['rutas']['tmp'] . "/diff.$nombre.B.json", $norm->aJson($cb));
        }
    } catch (Throwable $e) {
        echo 'ERROR -> ' . $e->getMessage() . "\n";
        $fallos[$nombre] = ['difs' => ['excepcion: ' . $e->getMessage()]];
    }
}

$seg = microtime(true) - $t0;
echo str_repeat('─', 72) . "\n";
printf("%d/%d OK · %d con diferencias · %.1f s\n", $ok, $total, count($fallos), $seg);

// Las desviaciones aprobadas se listan SIEMPRE al final. Una diferencia
// tolerada sigue siendo una diferencia: debe estar a la vista en cada corrida,
// no enterrada entre 135 líneas de OK.
if ($desviacionesUsadas !== []) {
    printf("\n%d caso(s) pasaron con desviación aprobada:\n", count($desviacionesUsadas));
    foreach ($desviacionesUsadas as $nombre => $dims) {
        printf("  %-46s %s\n", $nombre, implode(', ', $dims));
    }
}

if ($fallos !== []) {
    echo "\nCasos con diferencias:\n";
    foreach ($fallos as $nombre => $f) {
        printf("  %-46s %s\n", $nombre, implode(', ', $f['difs']));
    }
    printf("\nDetalle en %s (diff.<caso>.A.json / .B.json)\n", $cfg['rutas']['tmp']);
    exit(1);
}
exit(0);
