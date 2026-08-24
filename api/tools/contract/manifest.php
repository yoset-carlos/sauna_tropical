<?php
/**
 * Manifiesto de contrato: un caso por comportamiento observable de la API.
 *
 * Cada entrada describe una petición y qué hay que mirar para decidir si el
 * sistema nuevo se comporta igual que el legacy.
 *
 *   method / path / query / body / headers  → la petición
 *   expect_status                           → estado HTTP esperado (informativo, no aborta)
 *   mutating                                → si escribe, se compara además el efecto en BD
 *   tables                                  → tablas a volcar y comparar tras la llamada
 *   esquema                                 → tablas cuyo SHOW CREATE TABLE hay que comparar
 *                                             (solo para el DDL en caliente de /tarifas)
 *   volatile                                → rutas JSON que cambian solas (cuentas atrás, relojes)
 *   requires                                → precondiciones a aplicar tras restaurar el snapshot
 *
 * ANCLAS DEL SNAPSHOT (ver snapshot.sql):
 *   ingreso ACTIVO 2032 (cliente 1800, 2 llaves) · 2031 · 2030
 *   boleta 2004 = ingreso 2024 = B001-00001653
 *   producto VENTA 1 · SERVICIO 25 · ALQUILER 9 · categoria 1
 *   tarifa 1 · recurso 1 · usuario 1 · rol 1 · cliente 241 (dni 10000241)
 *   consumo 5635 (del ingreso 2033) · sesión de caja 62 CERRADA · 0 abiertas
 *   boletas entre 2026-02-24 y 2026-08-09
 */

declare(strict_types=1);

/*
 * Desviación aprobada más repetida: el legacy imprime avisos de PHP —HTML suelto
 * antes del JSON— por leer claves de array que no existen. Los endpoints ya
 * migrados no los emiten. Mismo estado, mismo JSON, mismo efecto en BD.
 *
 * Constante en vez de literal repetido para que `grep AVISOS_PHP` dé la cuenta
 * exacta de casos afectados de un vistazo.
 */
const AVISOS_PHP = ['avisos php' => 'HALLAZGOS.md §1 · aprobada por el dueño'];

// Rango con datos reales, para los reportes.
$RANGO = ['inicio' => '2026-04-01', 'fin' => '2026-04-30'];

/*
 * Token JWT del usuario 1 para los casos autenticados de solicitudes.
 *
 * Va firmado con el secreto de `backend/src/Utils/JWT.php` y expira en 2036, a
 * propósito: con una caducidad normal el harness dejaría de funcionar solo. Se
 * manda en el CUERPO de la petición, que es uno de los cuatro sitios donde el
 * legacy busca el token, y así no hace falta que el harness mande cabeceras.
 *
 * Para rehacerlo hay que CARGAR EL .env A MANO. `App\Utils\JWT` lee
 * `$_ENV['JWT_SECRET']` directamente (regla 1 de CLAUDE.md) y en la CLI ese
 * array está vacío, así que sin esto firma con `'default_secret'` y sale un
 * token que la API rechaza con 401 en vez del 403 que se esperaba.
 *
 *   php -r 'require "backend/vendor/autoload.php";
 *           foreach (file("backend/.env", FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $l) {
 *               if ($l[0] === "#" || !str_contains($l, "=")) continue;
 *               [$k, $v] = explode("=", $l, 2);
 *               $_ENV[trim($k)] = trim($v);
 *           }
 *           echo App\Utils\JWT::encode(["sub"=>1], 10*365*24*3600);'
 */
const TOKEN_QA = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOjEsInVzZXJuYW1lIjoiYWRtaW4iLCJyb2xlcyI6WyJBRE1JTklTVFJBRE9SIl0sImlhdCI6MTc4NjU0MjYyNiwiZXhwIjoyMTAxOTAyNjI2fQ.TDXmJ3gmeUmQ74LWPgAYI4XLIAY2dcif38xJqwxwQYU';

/*
 * Token del usuario 2 (jimena), cuyo único rol activo es COCINA. Sirve para los
 * casos que comprueban que un NO administrador recibe 403 al intentar editar una
 * boleta de una caja ya cerrada. Mismo secreto y misma caducidad larga.
 */
const TOKEN_QA_SIN_ROL = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOjIsInVzZXJuYW1lIjoiamltZW5hIiwicm9sZXMiOlsiQ09DSU5BIl0sImlhdCI6MTc4NjU5MzY4NSwiZXhwIjoyMTAxOTUzNjg1fQ.CdjJP-PBsV3EJ6otp2Uy9IACGkR39tbaN97eGRS7sxU';

/*
 * Token del usuario 9 (liz), RECEPCIONISTA + COCINA y sin ADMINISTRADOR. Es el
 * perfil exacto que se quiere bloquear al anular ingresos: el rol con más peso
 * de los que NO deben poder hacerlo.
 *
 * `Rol::tiene()` consulta la BASE, no el claim `roles` del token, así que lo
 * único que importa aquí es el `sub`. Mismo secreto y misma caducidad larga.
 */
const TOKEN_QA_RECEPCION = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOjksInVzZXJuYW1lIjoibGl6Iiwicm9sZXMiOlsiUkVDRVBDSU9OSVNUQSIsIkNPQ0lOQSJdLCJpYXQiOjE3ODcxMTMwOTAsImV4cCI6MjEwMjQ3MzA5MH0.aRExrgTPrhXdrzmW_t5-3jQJGOQxfVvUYtJZVuJFuV0';

// Campos que dependen del reloj en los endpoints de temporizadores.
$VOL_TIMERS = [
    'data.*.segundos_restantes', 'data.*.minutos_restantes', 'data.*.vencido',
    'data.*.alerta_amarilla', 'data.*.alerta_roja',
];

return [

    // ─────────────────────────────── Salud ───────────────────────────────
    'health.ok' => [
        'method' => 'GET', 'path' => '/health', 'expect_status' => 200,
        // El legacy devuelve time() crudo: cambia entre las dos ejecuciones.
        'volatile' => ['data.timestamp'],
    ],
    'health.otro_verbo' => [
        // Route::any en el legacy: responde igual con cualquier método.
        'method' => 'POST', 'path' => '/health', 'expect_status' => 200,
        'volatile' => ['data.timestamp'],
    ],
    'ruta.inexistente' => [
        'method' => 'GET', 'path' => '/no-existe-en-absoluto', 'expect_status' => 404,
    ],
    'ruta.verbo_equivocado' => [
        // El router legacy exige uri+método: ante verbo erróneo da 404, no 405.
        'method' => 'DELETE', 'path' => '/productos', 'expect_status' => 404,
    ],

    // ─────────────────────────────── Auth ────────────────────────────────
    'auth.login.faltan_datos' => [
        'method' => 'POST', 'path' => '/auth/login', 'body' => [], 'expect_status' => 422,
    ],
    'auth.login.credenciales_malas' => [
        'method' => 'POST', 'path' => '/auth/login',
        'body' => ['username' => 'admin', 'password' => 'clave-incorrecta'], 'expect_status' => 401,
    ],
    'auth.login.usuario_inexistente' => [
        'method' => 'POST', 'path' => '/auth/login',
        'body' => ['username' => 'no-existe', 'password' => 'x'], 'expect_status' => 401,
    ],



    // ───────────────────────────── Dashboard ─────────────────────────────
    'dashboard.metrics' => [
        'method' => 'GET', 'path' => '/dashboard/metrics', 'expect_status' => 200,
    ],

    // ───────────────────────────── Clientes ──────────────────────────────
    'clientes.search.con_resultados' => [
        'method' => 'GET', 'path' => '/clientes/search', 'query' => ['q' => 'PRUEBA 0024'], 'expect_status' => 200,
    ],
    'clientes.search.sin_resultados' => [
        'method' => 'GET', 'path' => '/clientes/search', 'query' => ['q' => 'zzzz-no-existe'], 'expect_status' => 200,
    ],
    'clientes.search.sin_parametro' => [
        'method' => 'GET', 'path' => '/clientes/search', 'expect_status' => 200,
    ],
    'clientes.buscar_dni.encontrado' => [
        'method' => 'GET', 'path' => '/clientes/buscar-dni', 'query' => ['dni' => '10000241'], 'expect_status' => 200,
    ],
    'clientes.buscar_dni.no_encontrado' => [
        'method' => 'GET', 'path' => '/clientes/buscar-dni', 'query' => ['dni' => '99999999'], 'expect_status' => 404,
    ],
    'clientes.store.sin_nombre' => [
        'method' => 'POST', 'path' => '/clientes', 'body' => [], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['clientes'],
    ],
    'clientes.store.ok' => [
        'method' => 'POST', 'path' => '/clientes',
        'body' => ['nombre_completo' => 'CLIENTE CONTRATO QA', 'dni' => '88888888', 'telefono' => '999888777'],
        'expect_status' => 201, 'mutating' => true, 'tables' => ['clientes'],
        'desviaciones' => [
            // El cuerpo omite `es_academia`; el legacy lo lee sin `??` y emite un
            // aviso de PHP que Laravel no imprime. Mismo dato guardado (0), mismo
            // JSON, mismo efecto en BD: solo desaparece el ruido HTML.
            'avisos php' => 'HALLAZGOS.md §1 · aprobada por el dueño',
        ],
    ],
    'clientes.store.con_es_academia' => [
        // Con el campo presente NO hay aviso ni en el legacy: comparación estricta.
        'method' => 'POST', 'path' => '/clientes',
        'body' => ['nombre_completo' => 'CLIENTE QA ACADEMIA', 'dni' => '88888887', 'es_academia' => true],
        'expect_status' => 201, 'mutating' => true, 'tables' => ['clientes'],
    ],
    'clientes.store.upsert_dni_existente' => [
        // `dni` es UNIQUE: debe ACTUALIZAR el cliente 241 y devolver su id,
        // gracias al `id = LAST_INSERT_ID(id)` del ON DUPLICATE KEY.
        'method' => 'POST', 'path' => '/clientes',
        'body' => ['nombre_completo' => 'CLIENTE QA RENOMBRADO', 'dni' => '10000241', 'es_academia' => false],
        'expect_status' => 201, 'mutating' => true, 'tables' => ['clientes'],
    ],
    'clientes.consultar_dni.sin_dni' => [
        'method' => 'GET', 'path' => '/clientes/consultar-dni', 'expect_status' => 422,
    ],
    'clientes.consultar_dni.formato_invalido' => [
        // No llega a la API externa: se corta en la validación de 8 dígitos.
        'method' => 'GET', 'path' => '/clientes/consultar-dni', 'query' => ['dni' => '123'],
        'expect_status' => 422,
    ],

    // ────────────────────────────── Tarifas ──────────────────────────────
    'tarifas.index' => [
        'method' => 'GET', 'path' => '/tarifas', 'expect_status' => 200,
    ],
    'tarifas.store.sin_datos' => [
        'method' => 'POST', 'path' => '/tarifas', 'body' => ['token' => TOKEN_QA, ], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['tarifas'],
    ],
    'tarifas.update.inexistente' => [
        'method' => 'POST', 'path' => '/tarifas/update',
        'body' => ['token' => TOKEN_QA, 'id' => 999999, 'categoria' => 'X', 'precio' => 1], 'expect_status' => 200,
        'mutating' => true, 'tables' => ['tarifas'],
    ],
    'tarifas.delete.inexistente' => [
        'method' => 'POST', 'path' => '/tarifas/delete', 'body' => ['token' => TOKEN_QA, 'id' => 999999], 'expect_status' => 200,
        'mutating' => true, 'tables' => ['tarifas'],
    ],

    /*
     * ── DDL en caliente ───────────────────────────────────────────────────
     *
     * Los tres endpoints de escritura de tarifas llaman a
     * `syncIngresosColumns()`, que ALTERA la tabla `ingresos`: añade una columna
     * por categoría nueva y reescribe la expresión GENERATED de `total_personas`.
     *
     * El volcado de datos del harness usa `--no-create-info`, así que esa parte
     * es invisible para él. Por eso estos casos declaran `esquema`, que compara
     * el `SHOW CREATE TABLE` de los dos lados. Es el criterio de aceptación de la
     * fase 8 y no se puede verificar de ninguna otra forma automática.
     *
     * ANCLAS DE TARIFAS (ver §5j de HALLAZGOS.md para el mapeo completo):
     *   1 «Niños»       → cantidad_ninos
     *   2 «Adolecentes» → cantidad_adolecentes   ← errata dentro del nombre
     *   3 «Adulto»      → cantidad_adultos
     *   5 «Academia»    → cantidad_academia
     *   6 «Señores»     → cantidad_se_ores       ← la ñ se pierde
     */
    'tarifas.store.categoria_nueva' => [
        // Crea `cantidad_qa_nueva` y regenera `total_personas` con 9 sumandos.
        'method' => 'POST', 'path' => '/tarifas',
        'body' => ['token' => TOKEN_QA, 'categoria' => 'QA Nueva', 'descripcion' => 'alta de contrato',
                   'precio' => 7.5, 'edad_minima' => 1, 'edad_maxima' => 99],
        'expect_status' => 200, 'mutating' => true,
        'tables' => ['tarifas'], 'esquema' => ['ingresos'],
    ],
    'tarifas.store.acentos_y_espacios' => [
        // «  Señores VIP  » → se recorta, se pasa a minúsculas y los dos bytes de
        // la ñ se colapsan en un solo `_` → `cantidad_se_ores_vip`.
        'method' => 'POST', 'path' => '/tarifas',
        'body' => ['token' => TOKEN_QA, 'categoria' => '  Señores VIP  ', 'precio' => 15],
        'expect_status' => 200, 'mutating' => true,
        'tables' => ['tarifas'], 'esquema' => ['ingresos'],
    ],
    'tarifas.store.categoria_conocida_no_altera' => [
        // «Adulto Mayor» cae en `cantidad_adultos_mayores`, que ya existe: no hay
        // ALTER, y por tanto `total_personas` NO se reescribe.
        'method' => 'POST', 'path' => '/tarifas',
        'body' => ['token' => TOKEN_QA, 'categoria' => 'Adulto Mayor', 'precio' => 8],
        'expect_status' => 200, 'mutating' => true,
        'tables' => ['tarifas'], 'esquema' => ['ingresos'],
    ],
    'tarifas.store.duplicada' => [
        // `tarifas.categoria` es UNIQUE. Rama «Ya existe una tarifa…», 400.
        'method' => 'POST', 'path' => '/tarifas',
        'body' => ['token' => TOKEN_QA, 'categoria' => 'Adulto', 'precio' => 99],
        'expect_status' => 400, 'mutating' => true,
        'tables' => ['tarifas'], 'esquema' => ['ingresos'],
    ],
    'tarifas.update.renombra_crea_columna' => [
        // [D-2] Renombrar la tarifa 3 cambia su columna destino. La antigua
        // `cantidad_adultos` conserva los datos pero deja de recibirlos.
        'method' => 'POST', 'path' => '/tarifas/update',
        'body' => ['token' => TOKEN_QA, 'id' => 3, 'categoria' => 'Visitante', 'precio' => 12],
        'expect_status' => 200, 'mutating' => true,
        'tables' => ['tarifas'], 'esquema' => ['ingresos'],
    ],
    'tarifas.update.duplicada' => [
        'method' => 'POST', 'path' => '/tarifas/update',
        'body' => ['token' => TOKEN_QA, 'id' => 3, 'categoria' => 'Academia', 'precio' => 12],
        'expect_status' => 400, 'mutating' => true,
        'tables' => ['tarifas'], 'esquema' => ['ingresos'],
    ],
    'tarifas.update.desactiva' => [
        // `activo = 0` la saca de `mapaDePrecios()` pero NO de `sincronizar()`,
        // que lee todas las tarifas: la columna se queda.
        'method' => 'POST', 'path' => '/tarifas/update',
        'body' => ['token' => TOKEN_QA, 'id' => 5, 'categoria' => 'Academia', 'precio' => 3, 'activo' => 0],
        'expect_status' => 200, 'mutating' => true,
        'tables' => ['tarifas'], 'esquema' => ['ingresos'],
    ],
    'tarifas.delete.ok' => [
        // Borrar una tarifa NO borra su columna: `sincronizar()` solo añade.
        // La estructura debe quedar EXACTAMENTE igual que antes.
        'method' => 'POST', 'path' => '/tarifas/delete', 'body' => ['token' => TOKEN_QA, 'id' => 5],
        'expect_status' => 200, 'mutating' => true,
        'tables' => ['tarifas'], 'esquema' => ['ingresos'],
    ],
    'tarifas.store.sin_precio' => [
        'method' => 'POST', 'path' => '/tarifas', 'body' => ['token' => TOKEN_QA, 'categoria' => 'QA Sin Precio'],
        'expect_status' => 422, 'mutating' => true, 'tables' => ['tarifas'],
    ],
    'tarifas.update.sin_id' => [
        'method' => 'POST', 'path' => '/tarifas/update', 'body' => ['token' => TOKEN_QA, 'categoria' => 'X', 'precio' => 1],
        'expect_status' => 422, 'mutating' => true, 'tables' => ['tarifas'],
    ],
    'tarifas.delete.sin_id' => [
        'method' => 'POST', 'path' => '/tarifas/delete', 'body' => ['token' => TOKEN_QA, ], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['tarifas'],
    ],

    // ────────────────────────────── Ingresos ─────────────────────────────
    'ingresos.activos' => [
        // Ventana de 24 h: con el snapshot histórico devuelve lista vacía.
        //
        // Por eso este caso NO ve el cambio de orden de `getActivos`: B ya no
        // antepone las cuentas en PENDIENTE_DEVOLUCION, ordena por
        // `fecha_ingreso DESC, id DESC` a secas. La lista sale vacía en ambos
        // lados, así que no hay nada que declarar como desviación; queda escrito
        // aquí para que nadie lo lea como cobertura.
        'method' => 'GET', 'path' => '/ingresos/activos', 'expect_status' => 200,
    ],
    'ingresos.check_status.con_activo' => [
        'method' => 'GET', 'path' => '/ingresos/check-status', 'query' => ['cliente_id' => 1800], 'expect_status' => 200,
    ],
    'ingresos.check_status.sin_activo' => [
        'method' => 'GET', 'path' => '/ingresos/check-status', 'query' => ['cliente_id' => 241], 'expect_status' => 200,
    ],
    'ingresos.store.sin_caja' => [
        // Sin sesión de caja abierta el legacy rechaza la apertura de cuenta.
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['nombre_completo' => 'QA CONTRATO', 'cantidad_adultos' => 1, 'llaves_entregadas' => 1],
        'expect_status' => 201, 'mutating' => true,
        'tables' => ['ingresos', 'clientes', 'boletas', 'consumos'],
    ],
    'ingresos.store.ok' => [
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['nombre_completo' => 'QA CONTRATO', 'cantidad_adultos' => 1, 'llaves_entregadas' => 1, 'usuario_id' => 1],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['ingresos', 'clientes', 'boletas', 'consumos', 'sesiones_caja'],
    ],
    'ingresos.store.tras_borrado' => [
        // [D-0] Regresión del correlativo. Con `COUNT(*)+1` este caso devolvía
        // 500 «Duplicate entry ING-2026-01709» y NO creaba el ingreso: un solo
        // borrado dejaba recepción sin poder registrar a nadie.
        // Con MAX+1 debe continuar en 01710, saltando el hueco.
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['nombre_completo' => 'QA CORRELATIVO', 'cantidad_adultos' => 1,
                   'llaves_entregadas' => 1, 'usuario_id' => 1],
        'expect_status' => 201, 'mutating' => true,
        'requires' => ['caja_abierta', 'hueco_en_correlativo'],
        'tables' => ['ingresos', 'clientes'],
    ],
    'ingresos.timers' => [
        'method' => 'GET', 'path' => '/ingresos/timers', 'query' => ['ingreso_id' => 2032], 'expect_status' => 200,
        'volatile' => $VOL_TIMERS,
    ],
    'ingresos.agregar_personas.sin_id' => [
        'method' => 'POST', 'path' => '/ingresos/agregar-personas', 'body' => [], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['ingresos'],
    ],
    'ingresos.devolver_llaves.sin_id' => [
        'method' => 'POST', 'path' => '/ingresos/devolver-llaves', 'query' => ['token' => TOKEN_QA], 'body' => [], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['ingresos'],
    ],
    'ingresos.devolver_llaves.ok' => [
        'method' => 'POST', 'path' => '/ingresos/devolver-llaves', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2032, 'cantidad' => 1], 'expect_status' => 200,
        'mutating' => true, 'tables' => ['ingresos'],
    ],
    'ingresos.anular.inexistente' => [
        // Los tres casos de anulación llevan TOKEN_QA desde que el endpoint exige
        // ADMINISTRADOR: sin él chocarían contra el 401 y dejarían de probar la
        // lógica de negocio. El legacy ignora la clave, así que siguen comparando
        // en verde y sin desviación.
        'method' => 'POST', 'path' => '/ingresos/anular',
        'body' => ['token' => TOKEN_QA, 'id' => 999999], 'expect_status' => 500,
        'mutating' => true, 'tables' => ['ingresos', 'boletas', 'productos'],
    ],
    'ingresos.anular.ok' => [
        'method' => 'POST', 'path' => '/ingresos/anular',
        'body' => ['token' => TOKEN_QA, 'id' => 2032], 'expect_status' => 200,
        'mutating' => true,
        'tables' => ['ingresos', 'boletas', 'productos', 'consumos', 'servicios_activos', 'reservas'],
    ],
    'ingresos.anular.dos_veces' => [
        // El ingreso 2024 ya está cerrado, no anulado: se anula bien. Repetirlo
        // en la misma corrida no es posible (el harness restaura entre casos),
        // así que la rama «ya está anulado» se cubre con el 2029 si lo estuviera.
        'method' => 'POST', 'path' => '/ingresos/anular',
        'body' => ['token' => TOKEN_QA, 'id' => 2024], 'expect_status' => 200,
        'mutating' => true, 'tables' => ['ingresos', 'boletas', 'productos', 'consumos'],
        'desviaciones' => [
            // `boletas` ya tenia `anulada_por` y `motivo_anulacion`, y solo se
            // rellenaba `anulada_at`: no quedaba rastro de quien anulaba ni por
            // que. Anular repone stock, descuadra el arqueo y marca una boleta
            // ya entregada al cliente.
            'efectos en BD' => 'A deja `boletas.anulada_por` a NULL; B lo firma con el usuario del token. El motivo sigue siendo el literal de siempre cuando la peticion no manda uno, que es lo que hace este caso',
        ],
    ],
    /*
     * ── Anular un ingreso exige ADMINISTRADOR ─────────────────────────────
     *
     * El legacy lo dejaba abierto a cualquiera, y anular repone stock, marca la
     * boleta y descuadra el arqueo del turno. Los tres casos usan el ingreso
     * 2032 —ACTIVO en el snapshot— para que el lado A tenga algo real que anular
     * y la diferencia en BD se vea: A escribe, B no.
     *
     * El comportamiento nuevo se verifica en
     * `tests/Feature/AnularIngresoProtegidoTest.php`.
     */
    'ingresos.anular.sin_token' => [
        'method' => 'POST', 'path' => '/ingresos/anular', 'body' => ['id' => 2032],
        'expect_status' => 401, 'mutating' => true, 'tables' => ['ingresos', 'boletas', 'productos', 'consumos', 'servicios_activos'],
        'desviaciones' => [
            'estado'        => 'A anula sin pedir nada; B exige sesión',
            'cuerpo'        => 'A confirma la anulación; B el sobre 401',
            'efectos en BD' => 'A anula el ingreso y repone el stock; B no escribe nada',
        ],
    ],
    'ingresos.anular.cocina' => [
        'method' => 'POST', 'path' => '/ingresos/anular',
        'body' => ['token' => TOKEN_QA_SIN_ROL, 'id' => 2032],
        'expect_status' => 403, 'mutating' => true, 'tables' => ['ingresos', 'boletas', 'productos', 'consumos', 'servicios_activos'],
        'desviaciones' => [
            'estado'        => 'A deja anular a COCINA; B exige ADMINISTRADOR',
            'cuerpo'        => 'A confirma la anulación; B el sobre 403',
            'efectos en BD' => 'A anula el ingreso y repone el stock; B no escribe nada',
        ],
    ],
    'ingresos.anular.recepcionista' => [
        // El caso que motivó el cambio: en Cuentas Activas la papelera estaba
        // oculta solo para COCINA, así que un RECEPCIONISTA podía anular.
        'method' => 'POST', 'path' => '/ingresos/anular',
        'body' => ['token' => TOKEN_QA_RECEPCION, 'id' => 2032],
        'expect_status' => 403, 'mutating' => true, 'tables' => ['ingresos', 'boletas', 'productos', 'consumos', 'servicios_activos'],
        'desviaciones' => [
            'estado'        => 'A deja anular a RECEPCIONISTA; B exige ADMINISTRADOR',
            'cuerpo'        => 'A confirma la anulación; B el sobre 403',
            'efectos en BD' => 'A anula el ingreso y repone el stock; B no escribe nada',
        ],
    ],
    'ingresos.check_status.sin_id' => [
        'method' => 'GET', 'path' => '/ingresos/check-status', 'expect_status' => 422,
    ],
    'ingresos.devolver_llaves.cantidad_cero' => [
        'method' => 'POST', 'path' => '/ingresos/devolver-llaves', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2032, 'cantidad' => 0], 'expect_status' => 400,
        'mutating' => true, 'tables' => ['ingresos'],
    ],
    'ingresos.devolver_llaves.mas_de_las_entregadas' => [
        'method' => 'POST', 'path' => '/ingresos/devolver-llaves', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2032, 'cantidad' => 99], 'expect_status' => 400,
        'mutating' => true, 'tables' => ['ingresos'],
    ],
    'ingresos.devolver_llaves.inexistente' => [
        'method' => 'POST', 'path' => '/ingresos/devolver-llaves', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 999999, 'cantidad' => 1], 'expect_status' => 404,
        'mutating' => true, 'tables' => ['ingresos'],
    ],
    'ingresos.agregar_personas.ok' => [
        // Suma dos adultos: sube `cantidad_adultos`, `subtotal_acceso` y, por la
        // columna GENERATED, también `total_personas` y `total`.
        'method' => 'POST', 'path' => '/ingresos/agregar-personas',
        'body' => ['ingreso_id' => 2032, 'cantidad_adultos' => 2], 'expect_status' => 200,
        'mutating' => true, 'tables' => ['ingresos', 'consumos'],
    ],
    'ingresos.agregar_personas.resta_abarata' => [
        // Cantidad negativa: el legacy la acepta y RESTA del subtotal. La columna
        // se recorta a cero, pero el coste se descuenta igual.
        'method' => 'POST', 'path' => '/ingresos/agregar-personas',
        'body' => ['ingreso_id' => 2032, 'cantidad_adultos' => -1], 'expect_status' => 200,
        'mutating' => true, 'tables' => ['ingresos', 'consumos'],
    ],
    'ingresos.agregar_personas.solo_candados' => [
        'method' => 'POST', 'path' => '/ingresos/agregar-personas',
        'body' => ['ingreso_id' => 2032, 'cantidad_candados' => 1], 'expect_status' => 200,
        'mutating' => true, 'tables' => ['ingresos'],
    ],
    'ingresos.agregar_personas.sin_cambios' => [
        // Ninguna cantidad distinta de cero → «No hay cambios» y nada escrito.
        'method' => 'POST', 'path' => '/ingresos/agregar-personas',
        'body' => ['ingreso_id' => 2032], 'expect_status' => 200,
        'mutating' => true, 'tables' => ['ingresos'],
    ],
    'ingresos.agregar_personas.inexistente' => [
        'method' => 'POST', 'path' => '/ingresos/agregar-personas',
        'body' => ['ingreso_id' => 999999, 'cantidad_adultos' => 1], 'expect_status' => 404,
        'mutating' => true, 'tables' => ['ingresos'],
    ],
    'ingresos.store.cliente_con_cuenta_activa' => [
        // El cliente 1800 ya tiene el ingreso 2032 ACTIVO: se rechaza con 400 y
        // el mensaje lleva su nombre. Ocurre ANTES de abrir la transacción.
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['cliente_id' => 1800, 'cantidad_adultos' => 1, 'usuario_id' => 1],
        'expect_status' => 400, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['ingresos', 'clientes'],
    ],
    /*
     * ── [D-12] El adelanto tambien rechaza tarjeta, Plin y transferencia ───
     *
     * El cierre se hizo en `/checkout` y este camino se quedo abierto: el
     * legacy calculaba `metodo_pago = 'PLIN'` sobre una columna
     * `enum('EFECTIVO','YAPE','MIXTO')` y, sin modo estricto, MySQL lo guardaba
     * como cadena vacia. Despues `cambiar-monto` movia ese dinero a efectivo.
     *
     * Nadie lo disparo nunca: 0 de 1.665 boletas tienen el metodo vacio. Esto
     * cierra la puerta antes de que alguien la use.
     */
    'ingresos.store.adelanto_tarjeta_rechazado' => [
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['cliente_nombre' => 'QA TARJETA', 'cliente_dni' => '66666661',
                   'cantidad_adultos' => 2, 'llaves_entregadas' => 1, 'usuario_id' => 1,
                   'pago_anticipado' => true, 'monto_efectivo' => 0, 'monto_tarjeta' => 30],
        'expect_status' => 422, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['ingresos', 'clientes', 'boletas', 'sesiones_caja'],
        'desviaciones' => [
            'estado'        => 'A acepta el adelanto con tarjeta; B lo rechaza con 422',
            'cuerpo'        => 'A devuelve el ingreso creado; B el sobre 422',
            'efectos en BD' => 'A crea ingreso, cliente y boleta con metodo_pago vacio; B no escribe nada',
        ],
    ],
    'ingresos.store.adelanto_plin_rechazado' => [
        // Plin era el unico de los tres que el codigo llegaba a NOMBRAR:
        // `$metodoPago = 'PLIN'`. Los otros dos caian en MIXTO o EFECTIVO.
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['cliente_nombre' => 'QA PLIN', 'cliente_dni' => '66666662',
                   'cantidad_adultos' => 2, 'llaves_entregadas' => 1, 'usuario_id' => 1,
                   'pago_anticipado' => true, 'monto_efectivo' => 0, 'monto_plin' => 30],
        'expect_status' => 422, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['ingresos', 'clientes', 'boletas', 'sesiones_caja'],
        'desviaciones' => [
            'estado'        => 'A acepta el adelanto con Plin; B lo rechaza con 422',
            'cuerpo'        => 'A devuelve el ingreso creado; B el sobre 422',
            'efectos en BD' => 'A crea ingreso, cliente y boleta con metodo_pago vacio; B no escribe nada',
        ],
    ],
    'ingresos.store.adelanto_yape' => [
        // La otra mitad: Yape sigue valiendo y la boleta sale con YAPE.
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['cliente_nombre' => 'QA YAPE', 'cliente_dni' => '66666663',
                   'cantidad_adultos' => 2, 'llaves_entregadas' => 1, 'usuario_id' => 1,
                   'pago_anticipado' => true, 'monto_efectivo' => 0, 'monto_yape' => 24],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['ingresos', 'clientes', 'boletas', 'sesiones_caja'],
    ],
    'ingresos.store.con_pago_anticipado' => [
        // Cobra por adelantado → emite boleta B001 y la imputa a la sesión de
        // caja. Cubre el reparto de pago y el desglose de IGV.
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['cliente_nombre' => 'QA ANTICIPADO', 'cliente_dni' => '66666666',
                   'cantidad_adultos' => 2, 'llaves_entregadas' => 1, 'usuario_id' => 1,
                   'pago_anticipado' => true, 'monto_efectivo' => 30],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['ingresos', 'clientes', 'boletas', 'consumos', 'sesiones_caja'],
    ],
    'ingresos.store.pago_con_vuelto' => [
        // Paga 50 por 24 de acceso: el vuelto se descuenta SOLO del efectivo.
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['cliente_nombre' => 'QA VUELTO', 'cantidad_adultos' => 2,
                   'llaves_entregadas' => 1, 'usuario_id' => 1,
                   'pago_anticipado' => true, 'monto_efectivo' => 50],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['ingresos', 'clientes', 'boletas'],
    ],
    'ingresos.store.pago_mixto' => [
        // Efectivo + Yape → `metodo_pago` MIXTO en la boleta.
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['cliente_nombre' => 'QA MIXTO', 'cantidad_adultos' => 2,
                   'llaves_entregadas' => 1, 'usuario_id' => 1,
                   'pago_anticipado' => true, 'monto_efectivo' => 10, 'monto_yape' => 14],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['ingresos', 'clientes', 'boletas'],
    ],
    'ingresos.store.pago_sin_caja_abierta' => [
        // Con `pago_anticipado` y ninguna caja abierta el legacy lanza y responde
        // 500. Sin `pago_anticipado` (ver `ingresos.store.sin_caja`) sí deja abrir.
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['cliente_nombre' => 'QA SIN CAJA', 'cantidad_adultos' => 1,
                   'usuario_id' => 1, 'pago_anticipado' => true, 'monto_efectivo' => 12],
        'expect_status' => 500, 'mutating' => true,
        'tables' => ['ingresos', 'clientes', 'boletas'],
    ],
    'ingresos.store.con_consumos' => [
        // Consumos iniciales: crea las filas y descuenta stock SIN mirar
        // ubicación ni categoría — la cuarta variante de las reglas de D-4.
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['cliente_nombre' => 'QA CON CONSUMOS', 'cantidad_adultos' => 1,
                   'llaves_entregadas' => 1, 'usuario_id' => 1,
                   'consumos' => [['producto_id' => 419, 'cantidad' => 2]]],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['ingresos', 'clientes', 'consumos', 'productos'],
    ],
    'ingresos.store.consumo_producto_inexistente' => [
        // El producto no existe: se ignora en silencio, sin error ni consumo.
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['cliente_nombre' => 'QA CONSUMO FANTASMA', 'cantidad_adultos' => 1,
                   'usuario_id' => 1, 'consumos' => [['producto_id' => 999999, 'cantidad' => 1]]],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['ingresos', 'clientes', 'consumos', 'productos'],
    ],
    'ingresos.store.desde_reserva' => [
        // Vincula la reserva 9103: la marca EN_USO, crea el consumo de servicio
        // con el producto cableado 25 y deja el temporizador PENDIENTE.
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['cliente_nombre' => 'QA RESERVA', 'cantidad_adultos' => 1,
                   'llaves_entregadas' => 1, 'usuario_id' => 1, 'reserva_id' => 9103],
        'expect_status' => 201, 'mutating' => true,
        'requires' => ['caja_abierta', 'reservas_sembradas'],
        'tables' => ['ingresos', 'clientes', 'consumos', 'servicios_activos', 'reservas', 'boletas'],
    ],
    'ingresos.store.desde_reserva_con_adelanto' => [
        // La reserva 9101 tiene 10.00 de adelanto: eso por sí solo marca la
        // cuenta como pagada por anticipado y dispara la emisión de boleta.
        'method' => 'POST', 'path' => '/ingresos',
        'body' => ['cliente_nombre' => 'QA ADELANTO', 'cantidad_adultos' => 1,
                   'llaves_entregadas' => 1, 'usuario_id' => 1, 'reserva_id' => 9101],
        'expect_status' => 201, 'mutating' => true,
        'requires' => ['caja_abierta', 'reservas_sembradas'],
        'tables' => ['ingresos', 'clientes', 'consumos', 'servicios_activos', 'reservas', 'boletas'],
    ],

    // ───────────────────────────── Consumos ──────────────────────────────
    'consumos.por_ingreso' => [
        'method' => 'GET', 'path' => '/consumos', 'query' => ['ingreso_id' => 2032], 'expect_status' => 200,
    ],
    'consumos.por_ingreso.vacio' => [
        'method' => 'GET', 'path' => '/consumos', 'query' => ['ingreso_id' => 999999], 'expect_status' => 200,
    ],
    'consumos.por_reserva' => [
        'method' => 'GET', 'path' => '/consumos/reserva', 'query' => ['reserva_id' => 1], 'expect_status' => 200,
    ],
    'consumos.store.sin_datos' => [
        'method' => 'POST', 'path' => '/consumos', 'query' => ['token' => TOKEN_QA], 'body' => [], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['consumos', 'productos'],
    ],
    'consumos.store.venta_ok' => [
        'method' => 'POST', 'path' => '/consumos', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2032, 'producto_id' => 1, 'cantidad' => 1],
        'expect_status' => 201, 'mutating' => true,
        'tables' => ['consumos', 'productos', 'ingresos'],
    ],
    'consumos.store.servicio_crea_timer' => [
        'method' => 'POST', 'path' => '/consumos', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2032, 'producto_id' => 25, 'cantidad' => 1, 'recurso_id' => 1],
        'expect_status' => 201, 'mutating' => true,
        'tables' => ['consumos', 'servicios_activos', 'ingresos'],
    ],
    'consumos.store.alquiler' => [
        'method' => 'POST', 'path' => '/consumos', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2032, 'producto_id' => 9, 'cantidad' => 1, 'tipo' => 'ALQUILER'],
        'expect_status' => 201, 'mutating' => true,
        'tables' => ['consumos', 'productos', 'ingresos'],
    ],
    'consumos.timer.inexistente' => [
        'method' => 'GET', 'path' => '/consumos/timer', 'query' => ['id' => 999999], 'expect_status' => 404,
    ],
    'consumos.extender.sin_datos' => [
        'method' => 'POST', 'path' => '/consumos/extender', 'query' => ['token' => TOKEN_QA], 'body' => [], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['servicios_activos'],
    ],
    'consumos.iniciar_servicio.inexistente' => [
        'method' => 'POST', 'path' => '/consumos/iniciar-servicio', 'query' => ['token' => TOKEN_QA], 'body' => ['consumo_id' => 999999],
        'expect_status' => 404, 'mutating' => true, 'tables' => ['servicios_activos'],
    ],
    'consumos.devolver.sin_datos' => [
        'method' => 'POST', 'path' => '/consumos/devolver', 'query' => ['token' => TOKEN_QA], 'body' => [], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['consumos'],
    ],
    /*
     * ── Permisos de consumos: quién puede escribir ─────────────────────────
     *
     * El legacy dejaba TODAS estas rutas abiertas: sin token y sin rol. La
     * matriz de la ficha 02 del rediseño las reparte en dos niveles, así que
     * A responde 200 a todo y B distingue. La divergencia es el objetivo.
     *
     * Los tokens del harness cubren los tres perfiles: TOKEN_QA es el usuario 1
     * (ADMINISTRADOR), TOKEN_QA_SIN_ROL el 2 (solo COCINA) y TOKEN_QA_RECEPCION
     * el 9 (RECEPCIONISTA + COCINA).
     */
    'consumos.store.sin_token' => [
        'method' => 'POST', 'path' => '/consumos',
        'body' => ['ingreso_id' => 2032, 'producto_id' => 1, 'cantidad' => 1],
        'expect_status' => 401, 'mutating' => true,
        'tables' => ['consumos', 'productos', 'ingresos'],
        'desviaciones' => [
            'estado'        => 'A no autentica y crea el consumo; B exige token',
            'cuerpo'        => 'A confirma el alta; B el sobre 401',
            'efectos en BD' => 'A inserta el consumo y descuenta stock; B no toca nada',
        ],
    ],
    'consumos.store.cocina' => [
        // Agregar consumos es el trabajo diario de Cocina: debe seguir pudiendo.
        'method' => 'POST', 'path' => '/consumos', 'query' => ['token' => TOKEN_QA_SIN_ROL],
        'body' => ['ingreso_id' => 2032, 'producto_id' => 1, 'cantidad' => 1],
        'expect_status' => 201, 'mutating' => true,
        'tables' => ['consumos', 'productos', 'ingresos'],
    ],
    'consumos.devolver.cocina' => [
        // Devolver o marcar PERDIDO decide si al cliente se le cobra penalidad.
        // Ficha 02: Cocina no.
        'method' => 'POST', 'path' => '/consumos/devolver', 'query' => ['token' => TOKEN_QA_SIN_ROL],
        'body' => ['consumo_id' => 9203, 'estado' => 'DEVUELTO'],
        'expect_status' => 403, 'mutating' => true, 'requires' => ['servicios_sembrados'],
        'tables' => ['consumos', 'productos'],
        'desviaciones' => [
            'estado'        => 'A deja devolver a cualquiera; B exige RECEPCIONISTA o ADMINISTRADOR',
            'cuerpo'        => 'A confirma la devolución; B el sobre 403',
            'efectos en BD' => 'A cambia estado_alquiler; B no toca nada',
        ],
    ],
    'consumos.devolver.recepcion' => [
        // El mismo caso con el perfil que SÍ puede: confirma que la restricción
        // no se ha pasado de frenada.
        'method' => 'POST', 'path' => '/consumos/devolver', 'query' => ['token' => TOKEN_QA_RECEPCION],
        'body' => ['consumo_id' => 9203, 'estado' => 'DEVUELTO'],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['servicios_sembrados'],
        'tables' => ['consumos', 'productos'],
    ],
    'consumos.delete.cocina_reciente' => [
        /*
         * La mitad positiva: Cocina SI deshace lo que acaba de agregar.
         *
         * A y B coinciden en el 200 —el legacy deja borrar a cualquiera—, asi
         * que este caso no declara desviacion de estado. Su valor esta en que
         * detectaria una ventana rota: si `recienAgregado()` fallara, B daria
         * 403 y el caso se pondria rojo.
         */
        'method' => 'POST', 'path' => '/consumos/delete', 'query' => ['token' => TOKEN_QA_SIN_ROL],
        'body' => ['id' => 9250],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['consumo_recien_creado'],
        'tables' => ['consumos', 'productos', 'ingresos'],
        'desviaciones' => AVISOS_PHP,
    ],
    'consumos.delete.cocina_antiguo' => [
        /*
         * El consumo 5635 es del histórico del snapshot, así que está muy fuera
         * de la ventana de diez minutos. Cocina deshace lo recién agregado, no
         * corrige lo antiguo (ficha 06).
         */
        'method' => 'POST', 'path' => '/consumos/delete', 'query' => ['token' => TOKEN_QA_SIN_ROL],
        'body' => ['id' => 5635],
        'expect_status' => 403, 'mutating' => true,
        'tables' => ['consumos', 'productos', 'ingresos'],
        'desviaciones' => AVISOS_PHP + [
            'estado'        => 'A deja borrar cualquier consumo a cualquiera; B limita a Cocina a los recientes',
            'cuerpo'        => 'A confirma el borrado; B el sobre 403',
            // El aviso [D-4] solo salta en A: B corta con el 403 antes de llegar
            // a leer la columna `categoria_id` que no existe.
            'efectos en BD' => 'A borra la fila y repone stock fantasma; B no toca nada',
        ],
    ],
    'consumos.delete.recepcion_antiguo' => [
        // Recepción sí corrige lo antiguo: sin ventana.
        'method' => 'POST', 'path' => '/consumos/delete', 'query' => ['token' => TOKEN_QA_RECEPCION],
        'body' => ['id' => 5635],
        'expect_status' => 200, 'mutating' => true,
        'tables' => ['consumos', 'productos', 'ingresos'],
        'desviaciones' => AVISOS_PHP,
    ],
    'ingresos.devolver_llaves.cocina' => [
        // Devolver llaves es la condición para cerrar la cuenta. Ficha 02: Cocina no.
        'method' => 'POST', 'path' => '/ingresos/devolver-llaves', 'query' => ['token' => TOKEN_QA_SIN_ROL],
        'body' => ['ingreso_id' => 2032, 'cantidad' => 1],
        'expect_status' => 403, 'mutating' => true, 'tables' => ['ingresos'],
        'desviaciones' => [
            'estado'        => 'A deja devolver llaves a cualquiera; B exige RECEPCIONISTA o ADMINISTRADOR',
            'cuerpo'        => 'A confirma la devolución; B el sobre 403',
            'efectos en BD' => 'A descuenta las llaves pendientes; B no toca nada',
        ],
    ],
    'consumos.delete.por_post' => [
        'method' => 'POST', 'path' => '/consumos/delete', 'query' => ['token' => TOKEN_QA], 'body' => ['id' => 5635],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['consumos', 'productos', 'ingresos'],
        // [D-4] `$consumo['categoria_id']` sobre una columna que no existe: el
        // aviso salta en TODA eliminación de consumo de tipo VENTA.
        'desviaciones' => AVISOS_PHP,
    ],
    'consumos.delete.por_verbo_delete' => [
        'method' => 'DELETE', 'path' => '/consumos/5634', 'query' => ['token' => TOKEN_QA],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['consumos', 'productos', 'ingresos'],
        'desviaciones' => AVISOS_PHP,
    ],
    'consumos.delete.inexistente' => [
        'method' => 'POST', 'path' => '/consumos/delete', 'query' => ['token' => TOKEN_QA], 'body' => ['id' => 999999],
        'expect_status' => 404, 'mutating' => true, 'tables' => ['consumos'],
    ],
    'timers.activos' => [
        // Sin sembrar: los 123 servicios del snapshot son FINALIZADO → lista vacía.
        'method' => 'GET', 'path' => '/timers/activos', 'expect_status' => 200, 'volatile' => $VOL_TIMERS,
    ],
    'consumos.por_ingreso.sin_id' => [
        'method' => 'GET', 'path' => '/consumos', 'expect_status' => 422,
    ],
    'consumos.por_reserva.sin_id' => [
        'method' => 'GET', 'path' => '/consumos/reserva', 'expect_status' => 422,
    ],
    'consumos.timer.sin_id' => [
        'method' => 'GET', 'path' => '/consumos/timer', 'expect_status' => 422,
    ],
    'consumos.timers_por_ingreso.sin_id' => [
        'method' => 'GET', 'path' => '/ingresos/timers', 'expect_status' => 422,
    ],
    'consumos.store.producto_inexistente' => [
        'method' => 'POST', 'path' => '/consumos', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2032, 'producto_id' => 999999, 'cantidad' => 1],
        'expect_status' => 404, 'mutating' => true, 'tables' => ['consumos', 'productos', 'ingresos'],
    ],

    /*
     * ── Las cuatro reglas de stock de D-4, una por caso ────────────────────
     *
     * La validación y el descuento NO comparten condición, así que hay
     * productos para los que se comprueba el stock pero no se descuenta, y al
     * revés. Cada caso fija un anclaje concreto del snapshot:
     *
     *   405 «Tohalla»            categoría 12, stock  0  → se valida  → 422
     *   509 «Salchipapa Clásica» categoría  3, stock -174 → NO se valida, SÍ se descuenta
     *   404 «Top»                categoría  4, stock  0  → NO se valida, NO se descuenta
     */
    'consumos.store.stock_insuficiente' => [
        'method' => 'POST', 'path' => '/consumos', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2032, 'producto_id' => 405, 'cantidad' => 1],
        'expect_status' => 422, 'mutating' => true, 'tables' => ['consumos', 'productos', 'ingresos'],
    ],
    'consumos.store.categoria_exenta_si_descuenta' => [
        // Stock ya negativo y aun así se admite la venta: el stock baja a -175.
        'method' => 'POST', 'path' => '/consumos', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2032, 'producto_id' => 509, 'cantidad' => 1],
        'expect_status' => 201, 'mutating' => true, 'tables' => ['consumos', 'productos', 'ingresos'],
    ],
    'consumos.store.categoria4_no_descuenta' => [
        'method' => 'POST', 'path' => '/consumos', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2032, 'producto_id' => 404, 'cantidad' => 1],
        'expect_status' => 201, 'mutating' => true, 'tables' => ['consumos', 'productos', 'ingresos'],
    ],
    /*
     * La rama de reservas de `store()` está MUERTA, para cualquier tipo de
     * producto: la validación acepta `reserva_id` como alternativa a
     * `ingreso_id`, pero el INSERT no guarda `reserva_id` y manda NULL a
     * `consumos.ingreso_id`, que es NOT NULL → error 1048 y 500.
     *
     * Los dos casos cubren la misma muerte por dos caminos distintos, y de paso
     * fijan el contenido de `error.details`: el mensaje CRUDO del driver. Es lo
     * que obliga a `Db::mensajeDriver()`, porque Laravel le añadiría
     * « (Connection: mysql, SQL: insert into …) » y volcaría la consulta entera
     * al cliente.
     */
    'consumos.store.servicio_por_reserva_falla' => [
        'method' => 'POST', 'path' => '/consumos', 'query' => ['token' => TOKEN_QA],
        'body' => ['reserva_id' => 1, 'producto_id' => 25, 'cantidad' => 1],
        'expect_status' => 500, 'mutating' => true,
        'tables' => ['consumos', 'servicios_activos', 'ingresos'],
    ],
    'consumos.store.venta_por_reserva_falla' => [
        'method' => 'POST', 'path' => '/consumos', 'query' => ['token' => TOKEN_QA],
        'body' => ['reserva_id' => 1, 'producto_id' => 419, 'cantidad' => 1],
        'expect_status' => 500, 'mutating' => true, 'tables' => ['consumos', 'productos'],
    ],

    /*
     * ── Temporizadores con datos sembrados ────────────────────────────────
     *
     * Ver la precondición `servicios_sembrados` en ab.php. Cubre las dos ramas
     * del cálculo —PENDIENTE y reloj corriendo— con fechas fijas, de modo que el
     * resultado no depende del momento de la corrida y no hace falta marcarlo
     * como volátil.
     */
    'timers.activos.con_datos' => [
        'method' => 'GET', 'path' => '/timers/activos', 'expect_status' => 200,
        'requires' => ['servicios_sembrados'],
    ],
    'consumos.timer.pendiente' => [
        // Servicio sin arrancar: quedan los 90 minutos íntegros y sin alertas.
        'method' => 'GET', 'path' => '/consumos/timer', 'query' => ['id' => 9201],
        'expect_status' => 200, 'requires' => ['servicios_sembrados'],
    ],
    'consumos.timer.vencido' => [
        // Reloj corriendo con final en el pasado: todo a cero y `vencido` true.
        // Además no tiene recurso, así que `producto_nombre` cae al del producto.
        'method' => 'GET', 'path' => '/consumos/timer', 'query' => ['id' => 9202],
        'expect_status' => 200, 'requires' => ['servicios_sembrados'],
    ],
    'consumos.timers_por_ingreso.con_datos' => [
        'method' => 'GET', 'path' => '/ingresos/timers', 'query' => ['ingreso_id' => 2032],
        'expect_status' => 200, 'requires' => ['servicios_sembrados'],
    ],
    'consumos.iniciar_servicio.ok' => [
        'method' => 'POST', 'path' => '/consumos/iniciar-servicio', 'query' => ['token' => TOKEN_QA], 'body' => ['consumo_id' => 9201],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['servicios_sembrados'],
        'tables' => ['servicios_activos'],
    ],
    'consumos.iniciar_servicio.no_pendiente' => [
        'method' => 'POST', 'path' => '/consumos/iniciar-servicio', 'query' => ['token' => TOKEN_QA], 'body' => ['consumo_id' => 9202],
        'expect_status' => 400, 'mutating' => true, 'requires' => ['servicios_sembrados'],
        'tables' => ['servicios_activos'],
    ],
    'consumos.iniciar_servicio.sin_datos' => [
        'method' => 'POST', 'path' => '/consumos/iniciar-servicio', 'query' => ['token' => TOKEN_QA], 'body' => [],
        'expect_status' => 422, 'mutating' => true, 'tables' => ['servicios_activos'],
    ],
    'consumos.extender.ok' => [
        'method' => 'POST', 'path' => '/consumos/extender', 'query' => ['token' => TOKEN_QA], 'body' => ['consumo_id' => 9202, 'minutos' => 15],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['servicios_sembrados'],
        'tables' => ['servicios_activos'],
    ],
    'consumos.extender.inexistente' => [
        // El UPDATE no afecta a ninguna fila y aun así responde «extendido
        // correctamente»: `extenderTiempo()` devuelve true incondicionalmente.
        'method' => 'POST', 'path' => '/consumos/extender', 'query' => ['token' => TOKEN_QA], 'body' => ['consumo_id' => 999999, 'minutos' => 15],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['servicios_activos'],
    ],
    'consumos.devolver.ok' => [
        'method' => 'POST', 'path' => '/consumos/devolver', 'query' => ['token' => TOKEN_QA], 'body' => ['consumo_id' => 9203, 'estado' => 'DEVUELTO'],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['servicios_sembrados'],
        'tables' => ['consumos', 'productos'],
    ],
    'consumos.devolver.perdido_no_cobra' => [
        // Marcar PERDIDO solo cambia el estado: ni penaliza ni toca el stock.
        'method' => 'POST', 'path' => '/consumos/devolver', 'query' => ['token' => TOKEN_QA], 'body' => ['consumo_id' => 9203, 'estado' => 'PERDIDO'],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['servicios_sembrados'],
        'tables' => ['consumos', 'productos'],
    ],
    'consumos.devolver.estado_invalido' => [
        'method' => 'POST', 'path' => '/consumos/devolver', 'query' => ['token' => TOKEN_QA], 'body' => ['consumo_id' => 9203, 'estado' => 'ROTO'],
        'expect_status' => 400, 'mutating' => true, 'requires' => ['servicios_sembrados'],
        'tables' => ['consumos'],
    ],
    'consumos.devolver.no_es_alquiler' => [
        'method' => 'POST', 'path' => '/consumos/devolver', 'query' => ['token' => TOKEN_QA], 'body' => ['consumo_id' => 9204, 'estado' => 'DEVUELTO'],
        'expect_status' => 400, 'mutating' => true, 'requires' => ['servicios_sembrados'],
        'tables' => ['consumos'],
    ],
    'consumos.devolver.inexistente' => [
        'method' => 'POST', 'path' => '/consumos/devolver', 'query' => ['token' => TOKEN_QA], 'body' => ['consumo_id' => 999999, 'estado' => 'DEVUELTO'],
        'expect_status' => 404, 'mutating' => true, 'tables' => ['consumos'],
    ],
    'consumos.delete.repone_stock_fantasma' => [
        // [D-4] El consumo 9204 es del producto 404 (categoría 4, stock 0), al
        // que `store` NUNCA le descontó nada. Al borrarlo, la condición
        // `$consumo['categoria_id'] != 4` mira una columna que no existe, sale
        // cierta, y el stock pasa de 0 a 2. Inventario creado de la nada.
        'method' => 'POST', 'path' => '/consumos/delete', 'query' => ['token' => TOKEN_QA], 'body' => ['id' => 9204],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['servicios_sembrados'],
        'tables' => ['consumos', 'productos', 'ingresos'],
        'desviaciones' => AVISOS_PHP,
    ],
    'consumos.delete.servicio_borra_timer' => [
        'method' => 'POST', 'path' => '/consumos/delete', 'query' => ['token' => TOKEN_QA], 'body' => ['id' => 9201],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['servicios_sembrados'],
        'tables' => ['consumos', 'servicios_activos', 'productos', 'ingresos'],
    ],

    // ───────────────────────────── Reportes ──────────────────────────────
    'reportes.ventas_diarias' => [
        'method' => 'GET', 'path' => '/reportes/ventas-diarias', 'query' => $RANGO, 'expect_status' => 200,
    ],
    'reportes.ventas_diarias.rango_vacio' => [
        'method' => 'GET', 'path' => '/reportes/ventas-diarias',
        'query' => ['inicio' => '2020-01-01', 'fin' => '2020-01-31'], 'expect_status' => 200,
    ],
    'reportes.ventas_diarias.sin_parametros' => [
        // Sin rango el legacy usa el mes en curso: el resultado depende del día.
        'method' => 'GET', 'path' => '/reportes/ventas-diarias', 'expect_status' => 200,
    ],
    'reportes.productos_vendidos' => [
        'method' => 'GET', 'path' => '/reportes/productos-vendidos', 'query' => $RANGO, 'expect_status' => 200,
    ],
    'reportes.detalle_movimientos' => [
        'method' => 'GET', 'path' => '/reportes/detalle-movimientos', 'query' => $RANGO, 'expect_status' => 200,
    ],
    'reportes.metodos_pago' => [
        'method' => 'GET', 'path' => '/reportes/metodos-pago', 'query' => $RANGO, 'expect_status' => 200,
    ],
    'reportes.gerencial' => [
        'method' => 'GET', 'path' => '/reportes/gerencial', 'query' => $RANGO, 'expect_status' => 200,
    ],

    // ──────────────────────── Productos y categorías ─────────────────────
    'productos.index' => [
        'method' => 'GET', 'path' => '/productos', 'expect_status' => 200,
    ],
    'productos.alertas_stock' => [
        'method' => 'GET', 'path' => '/productos/alertas', 'expect_status' => 200,
    ],
    'categorias.index' => [
        'method' => 'GET', 'path' => '/categorias', 'expect_status' => 200,
    ],
    'productos.store.sin_datos' => [
        'method' => 'POST', 'path' => '/productos', 'body' => [], 'expect_status' => 400,
        'mutating' => true, 'tables' => ['productos'],
    ],
    'productos.store.ok' => [
        'method' => 'POST', 'path' => '/productos',
        'body' => ['nombre' => 'PRODUCTO QA CONTRATO', 'precio_venta' => 5.5, 'costo' => 2,
                   'tipo' => 'VENTA', 'categoria_id' => 1, 'stock' => 10, 'ubicacion' => 'RECEPCION'],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['productos'],
    ],
    'productos.update.ok' => [
        'method' => 'POST', 'path' => '/productos/update', 'query' => ['id' => 1],
        'body' => ['nombre' => 'PRODUCTO QA EDITADO', 'precio_venta' => 9.9, 'costo' => 1, 'stock' => 42],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['productos', 'historial_stock'],
        'desviaciones' => [
            // El cuerpo no trae `tipo`; el legacy lo lee sin `??` y emite un aviso
            // que Laravel no imprime. El valor escrito es el mismo (NULL) y el
            // diff de BD lo confirma: solo desaparece el ruido HTML.
            'avisos php' => 'HALLAZGOS.md §1 · aprobada por el dueño',
        ],
    ],
    'productos.update.con_tipo' => [
        // Con `tipo` presente no hay aviso ni en el legacy: comparación estricta,
        // que es la que de verdad valida el port de este endpoint.
        'method' => 'POST', 'path' => '/productos/update', 'query' => ['id' => 1],
        'body' => ['nombre' => 'PRODUCTO QA ESTRICTO', 'tipo' => 'VENTA', 'precio_venta' => 7.5, 'stock' => 33],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['productos', 'historial_stock'],
    ],
    'productos.update.inexistente' => [
        'method' => 'POST', 'path' => '/productos/update', 'query' => ['id' => 999999],
        'body' => ['nombre' => 'X'], 'expect_status' => 200,
        'mutating' => true, 'tables' => ['productos'],
        'desviaciones' => ['avisos php' => 'HALLAZGOS.md §1 · aprobada por el dueño'],
    ],
    'productos.ajuste_stock.suma' => [
        'method' => 'POST', 'path' => '/productos/ajuste-stock',
        'body' => ['producto_id' => 1, 'cantidad' => 5, 'accion' => 'SUMAR',
                   'tipo_movimiento' => 'INGRESO', 'motivo' => 'QA contrato', 'usuario_id' => 1],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['productos', 'historial_stock'],
    ],
    'productos.ajuste_stock.negativo_prohibido' => [
        'method' => 'POST', 'path' => '/productos/ajuste-stock',
        'body' => ['producto_id' => 1, 'cantidad' => 999999, 'accion' => 'RESTAR',
                   'tipo_movimiento' => 'SALIDA', 'motivo' => 'QA contrato', 'usuario_id' => 1],
        'expect_status' => 400, 'mutating' => true, 'tables' => ['productos', 'historial_stock'],
    ],
    'productos.delete.ok' => [
        'method' => 'POST', 'path' => '/productos/delete', 'query' => ['id' => 1],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['productos'],
    ],

    // ───────────────────────────── Recursos ──────────────────────────────
    'recursos.index' => [
        'method' => 'GET', 'path' => '/recursos', 'expect_status' => 200,
    ],
    'recursos.disponibilidad' => [
        'method' => 'GET', 'path' => '/recursos/disponibilidad',
        'query' => ['id' => 1, 'fecha' => '2026-04-20'], 'expect_status' => 200,
    ],
    'recursos.disponibilidad.sin_id' => [
        'method' => 'GET', 'path' => '/recursos/disponibilidad', 'expect_status' => 400,
    ],

    // ───────────────────────────── Reservas ──────────────────────────────
    'reservas.index' => [
        'method' => 'GET', 'path' => '/reservas', 'query' => ['fecha' => '2026-04-20'], 'expect_status' => 200,
    ],
    'reservas.calendario' => [
        'method' => 'GET', 'path' => '/reservas/calendario', 'query' => ['fecha' => '2026-04-20'], 'expect_status' => 200,
    ],
    'reservas.detalle.inexistente' => [
        'method' => 'GET', 'path' => '/reservas/detalle', 'query' => ['id' => 999999], 'expect_status' => 404,
    ],
    'reservas.store.sin_datos' => [
        'method' => 'POST', 'path' => '/reservas', 'body' => [], 'expect_status' => 400,
        'mutating' => true, 'tables' => ['reservas'],
    ],
    'reservas.store.ok' => [
        'method' => 'POST', 'path' => '/reservas',
        'body' => ['recurso_id' => 1, 'fecha' => '2026-04-20', 'hora_inicio' => '10:00:00',
                   'duracion_minutos' => 60, 'nombre_temporal' => 'RESERVA QA', 'creado_por' => 1],
        'expect_status' => 201, 'mutating' => true, 'tables' => ['reservas'],
        // `$input['cliente_id'] ?: null` sin `??`: el legacy avisa «Undefined array
        // key cliente_id» en TODA reserva creada desde el frontend, que nunca envía
        // esa clave. Afecta a todos los `store` y `update` de este dominio.
        'desviaciones' => AVISOS_PHP,
    ],
    'reservas.update.inexistente' => [
        'method' => 'POST', 'path' => '/reservas/update', 'query' => ['id' => 999999],
        'body' => ['estado' => 'CONFIRMADA'], 'expect_status' => 400,
        'mutating' => true, 'tables' => ['reservas'],
    ],
    'reservas.delete.inexistente' => [
        'method' => 'POST', 'path' => '/reservas/delete', 'query' => ['id' => 999999],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['reservas'],
    ],
    'reservas.store.sin_cliente' => [
        // Pasa la primera validación pero no la segunda: ni cliente_id ni nombre.
        'method' => 'POST', 'path' => '/reservas',
        'body' => ['recurso_id' => 1, 'fecha' => '2026-04-20', 'hora_inicio' => '10:00:00'],
        'expect_status' => 400, 'mutating' => true, 'tables' => ['reservas'],
    ],
    'reservas.store.recurso_inexistente' => [
        // La excepción se envuelve: 400 «Error al crear reserva: Recurso no encontrado…».
        'method' => 'POST', 'path' => '/reservas',
        'body' => ['recurso_id' => 999999, 'fecha' => '2026-04-20', 'hora_inicio' => '10:00:00',
                   'nombre_temporal' => 'RESERVA QA', 'creado_por' => 1],
        'expect_status' => 400, 'mutating' => true, 'tables' => ['reservas', 'clientes'],
        'desviaciones' => AVISOS_PHP,
    ],
    'reservas.detalle.sin_id' => [
        'method' => 'GET', 'path' => '/reservas/detalle', 'expect_status' => 400,
    ],
    'reservas.delete.sin_id' => [
        'method' => 'POST', 'path' => '/reservas/delete', 'expect_status' => 400,
        'mutating' => true, 'tables' => ['reservas'],
    ],

    /*
     * ── Reservas CON datos sembrados ──────────────────────────────────────
     *
     * La tabla `reservas` está vacía en el snapshot, así que todo lo anterior
     * solo cubre altas y errores. Estos casos usan la precondición
     * `reservas_sembradas` (ver ab.php) para llegar a la lógica que de otro modo
     * nunca se ejecuta: la detección de solapamiento por CAPACIDAD y las dos
     * listas de estados excluidos, que NO son la misma.
     *
     *   index/calendario excluyen  CANCELADA, NO_SHOW
     *   existeConflicto  excluye   CANCELADA, NO_SHOW, COMPLETADA
     *
     * Una reserva COMPLETADA se lista pero no bloquea. Es exactamente el tipo de
     * diferencia que un port «limpio» unificaría sin darse cuenta.
     */
    'reservas.index.con_datos' => [
        // Deben salir 9101, 9102, 9103 y la COMPLETADA 9105; fuera la CANCELADA
        // 9104 y la NO_SHOW 9106.
        'method' => 'GET', 'path' => '/reservas', 'query' => ['fecha' => '2026-04-20'],
        'expect_status' => 200, 'requires' => ['reservas_sembradas'],
    ],
    'reservas.calendario.con_datos' => [
        'method' => 'GET', 'path' => '/reservas/calendario', 'query' => ['fecha' => '2026-04-20'],
        'expect_status' => 200, 'requires' => ['reservas_sembradas'],
    ],
    'reservas.detalle.existente' => [
        'method' => 'GET', 'path' => '/reservas/detalle', 'query' => ['id' => 9101],
        'expect_status' => 200, 'requires' => ['reservas_sembradas'],
    ],
    'reservas.store.conflicto' => [
        // Recurso 3 (capacidad 2) está lleno de 10:00 a 11:30. Una reserva a las
        // 10:30 solapa con las dos → 2 >= 2 → 409.
        'method' => 'POST', 'path' => '/reservas',
        'body' => ['recurso_id' => 3, 'fecha' => '2026-04-20', 'hora_inicio' => '10:30:00',
                   'duracion_minutos' => 60, 'nombre_temporal' => 'RESERVA QA', 'creado_por' => 1],
        'expect_status' => 409, 'mutating' => true, 'requires' => ['reservas_sembradas'],
        'tables' => ['reservas', 'clientes'],
        'desviaciones' => AVISOS_PHP,
    ],
    'reservas.store.cabe_por_capacidad' => [
        // Mismo solapamiento, pero en el recurso 1 (capacidad 6) que solo tiene
        // una reserva a esa hora → 1 < 6 → se admite. Prueba que el conflicto es
        // por aforo y no booleano.
        'method' => 'POST', 'path' => '/reservas',
        'body' => ['recurso_id' => 1, 'fecha' => '2026-04-20', 'hora_inicio' => '14:30:00',
                   'duracion_minutos' => 60, 'nombre_temporal' => 'RESERVA QA', 'creado_por' => 1],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['reservas_sembradas'],
        'tables' => ['reservas', 'clientes'],
        'desviaciones' => AVISOS_PHP,
    ],
    'reservas.store.estados_no_bloquean' => [
        // Recurso 10 (capacidad 2) tiene sus dos plazas ocupadas de 12:00 a 12:20,
        // pero por una COMPLETADA y una NO_SHOW: ninguna cuenta → 0 >= 2 falso.
        'method' => 'POST', 'path' => '/reservas',
        'body' => ['recurso_id' => 10, 'fecha' => '2026-04-20', 'hora_inicio' => '12:00:00',
                   'duracion_minutos' => 20, 'nombre_temporal' => 'RESERVA QA', 'creado_por' => 1],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['reservas_sembradas'],
        'tables' => ['reservas', 'clientes'],
        'desviaciones' => AVISOS_PHP,
    ],
    'reservas.store.dni_reusa_cliente' => [
        // El DNI 10000241 ya existe (cliente 241): no debe crearse uno nuevo.
        'method' => 'POST', 'path' => '/reservas',
        'body' => ['recurso_id' => 5, 'fecha' => '2026-04-20', 'hora_inicio' => '16:00:00',
                   'nombre_temporal' => 'OTRO NOMBRE', 'cliente_dni' => '10000241', 'creado_por' => 1],
        'expect_status' => 201, 'mutating' => true, 'tables' => ['reservas', 'clientes'],
        'desviaciones' => AVISOS_PHP,
    ],
    'reservas.store.dni_crea_cliente' => [
        // DNI inexistente y nombre nuevo → alta de cliente + reserva.
        'method' => 'POST', 'path' => '/reservas',
        'body' => ['recurso_id' => 5, 'fecha' => '2026-04-20', 'hora_inicio' => '16:00:00',
                   'nombre_temporal' => 'CLIENTE NUEVO QA', 'cliente_dni' => '77777777', 'creado_por' => 1],
        'expect_status' => 201, 'mutating' => true, 'tables' => ['reservas', 'clientes'],
        'desviaciones' => AVISOS_PHP,
    ],
    'reservas.update.se_excluye_a_si_misma' => [
        // Editar la 9101 sin mover el horario. Si `existeConflicto` no se excluyera
        // a sí misma contaría 2 >= 2 y devolvería 409 en vez de guardar.
        'method' => 'POST', 'path' => '/reservas/update', 'query' => ['id' => 9101],
        'body' => ['estado' => 'CONFIRMADA', 'notas' => 'editada por el harness'],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['reservas_sembradas'],
        'tables' => ['reservas'],
        'desviaciones' => AVISOS_PHP,
    ],
    'reservas.update.conflicto' => [
        // Mover la 9103 al recurso 3, que ya está lleno a esa hora → 409.
        'method' => 'POST', 'path' => '/reservas/update', 'query' => ['id' => 9103],
        'body' => ['recurso_id' => 3, 'hora_inicio' => '10:00:00', 'duracion_minutos' => 90],
        'expect_status' => 409, 'mutating' => true, 'requires' => ['reservas_sembradas'],
        'tables' => ['reservas'],
    ],
    'reservas.update.mueve_horario' => [
        'method' => 'POST', 'path' => '/reservas/update', 'query' => ['id' => 9103],
        'body' => ['hora_inicio' => '18:00:00', 'duracion_minutos' => 45, 'estado' => 'EN_USO'],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['reservas_sembradas'],
        'tables' => ['reservas'],
        'desviaciones' => AVISOS_PHP,
    ],
    'reservas.delete.existente' => [
        // Borrado FÍSICO: la fila 9101 debe desaparecer del volcado.
        'method' => 'POST', 'path' => '/reservas/delete', 'query' => ['id' => 9101],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['reservas_sembradas'],
        'tables' => ['reservas'],
    ],
    'reservas.delete.verbo_delete' => [
        // El router legacy acepta DELETE además de POST en la misma URI.
        'method' => 'DELETE', 'path' => '/reservas/delete', 'query' => ['id' => 9102],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['reservas_sembradas'],
        'tables' => ['reservas'],
    ],

    // ─────────────────────────────── Caja ────────────────────────────────
    /*
     * ── Caja sin token: 401 ────────────────────────────────────────────────
     *
     * Los endpoints de caja pasan a exigir token (`Actor::autenticado()`). El
     * legacy no miraba ninguno, así que A responde 200 y B 401: la divergencia
     * es el objetivo del cambio, no un efecto colateral.
     *
     * El resto de casos `caja.*` llevan `TOKEN_QA` en la query —el usuario 1,
     * que es de quien son las 50 sesiones del snapshot—, de modo que siguen
     * comparando lo mismo que antes y sus efectos en BD no cambian.
     *
     * Estos tres cubren los tres perfiles: una lectura, una escritura que abre
     * la caja y una escritura que mueve dinero dentro de ella.
     */
    'caja.sesion_actual.sin_token' => [
        'method' => 'GET', 'path' => '/caja/sesion-actual', 'expect_status' => 401,
        'desviaciones' => [
            'estado' => 'A no autentica y responde 200; B exige token — ficha 09 del rediseño',
            'cuerpo' => 'A devuelve la sesión; B el sobre 401',
        ],
    ],
    'caja.abrir.sin_token' => [
        'method' => 'POST', 'path' => '/caja/abrir', 'body' => ['monto_inicial' => 100],
        'expect_status' => 401, 'mutating' => true, 'tables' => ['sesiones_caja'],
        'desviaciones' => [
            'estado'        => 'A no autentica y abre la caja; B exige token',
            'cuerpo'        => 'A confirma la apertura; B el sobre 401',
            'efectos en BD' => 'A inserta la sesión a nombre del usuario 1; B no inserta nada',
        ],
    ],
    'caja.movimiento.sin_token' => [
        'method' => 'POST', 'path' => '/caja/movimiento',
        'body' => ['tipo' => 'EGRESO', 'monto' => 25, 'concepto' => 'QA sin token'],
        'expect_status' => 401, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['caja_movimientos'],
        'desviaciones' => [
            'estado'        => 'A no autentica y registra el movimiento; B exige token',
            'cuerpo'        => 'A confirma el registro; B el sobre 401',
            'efectos en BD' => 'A inserta el movimiento a nombre del usuario 1; B no inserta nada',
        ],
    ],

    'caja.sesion_actual.cerrada' => [
        'method' => 'GET', 'path' => '/caja/sesion-actual', 'query' => ['token' => TOKEN_QA], 'expect_status' => 200,
    ],
    'caja.sesion_actual.abierta' => [
        'method' => 'GET', 'path' => '/caja/sesion-actual', 'query' => ['token' => TOKEN_QA], 'expect_status' => 200,
        'requires' => ['caja_abierta'],
    ],
    'caja.sesiones' => [
        'method' => 'GET', 'path' => '/caja/sesiones', 'query' => ['token' => TOKEN_QA], 'expect_status' => 200,
    ],
    'caja.sesion_detalle' => [
        'method' => 'GET', 'path' => '/caja/sesion-detalle', 'query' => ['token' => TOKEN_QA, 'id' => 62], 'expect_status' => 200,
        'desviaciones' => [
            'cuerpo' => 'B añade arqueo_congelado; ver el bloque de divergencias del arqueo',
        ],
    ],
    'caja.sesion_detalle.inexistente' => [
        'method' => 'GET', 'path' => '/caja/sesion-detalle', 'query' => ['token' => TOKEN_QA, 'id' => 999999], 'expect_status' => 404,
    ],
    'caja.movimientos' => [
        'method' => 'GET', 'path' => '/caja/movimientos', 'query' => ['token' => TOKEN_QA, 'sesion_id' => 62], 'expect_status' => 200,
    ],
    'caja.abrir.ok' => [
        'method' => 'POST', 'path' => '/caja/abrir', 'query' => ['token' => TOKEN_QA],
        'body' => ['monto_inicial' => 100, 'notas' => 'QA contrato'],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['sesiones_caja'],
    ],
    'caja.abrir.ya_abierta' => [
        'method' => 'POST', 'path' => '/caja/abrir', 'query' => ['token' => TOKEN_QA], 'body' => ['monto_inicial' => 100],
        'expect_status' => 400, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['sesiones_caja'],
        'desviaciones' => [
            // La caja dejó de ser «tuya»: hay una sola, física, y la comprueba
            // entera en vez de mirar solo las sesiones del usuario que llama.
            // El mensaje cambia con el modelo.
            'cuerpo' => 'A dice «Ya tienes una sesión abierta»; B, «Ya hay una sesión abierta»',
        ],
    ],
    'caja.cerrar.sin_sesion' => [
        'method' => 'POST', 'path' => '/caja/cerrar', 'query' => ['token' => TOKEN_QA], 'body' => ['monto_final' => 100],
        'expect_status' => 400, 'mutating' => true, 'tables' => ['sesiones_caja'],
        'desviaciones' => [
            'cuerpo' => 'A dice «No tienes una sesión abierta»; B, «No hay una sesión abierta»',
        ],
    ],
    'caja.cerrar.ok' => [
        'method' => 'POST', 'path' => '/caja/cerrar', 'query' => ['token' => TOKEN_QA], 'body' => ['monto_final' => 100, 'notas' => 'QA'],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['sesiones_caja'],
    ],
    'caja.movimiento.sin_datos' => [
        'method' => 'POST', 'path' => '/caja/movimiento', 'query' => ['token' => TOKEN_QA], 'body' => [], 'expect_status' => 400,
        'mutating' => true, 'tables' => ['caja_movimientos'],
    ],
    'caja.movimiento.ingreso' => [
        'method' => 'POST', 'path' => '/caja/movimiento', 'query' => ['token' => TOKEN_QA],
        'body' => ['tipo' => 'INGRESO', 'monto' => 50, 'concepto' => 'QA contrato', 'usuario_id' => 1],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['caja_movimientos', 'sesiones_caja'],
    ],
    'caja.egreso.no_enrutado' => [
        // El frontend lo llama pero el router legacy no lo tiene: 404. Ver D-1.
        'method' => 'POST', 'path' => '/caja/egreso', 'query' => ['token' => TOKEN_QA],
        'body' => ['monto' => 10, 'concepto' => 'X'], 'expect_status' => 404,
    ],

    /*
     * ── [D-6] Las tres fórmulas de efectivo esperado ──────────────────────
     *
     * Con la caja vacía las tres dan el monto inicial y el harness no
     * distinguiría un port que las hubiera unificado. La precondición
     * `caja_con_actividad` mete dinero elegido para que den tres números
     * distintos: 200, 160 y 190 (el detalle está en ab.php).
     *
     * Los 40 que separan a la primera de la segunda son el Yape cobrado más el
     * vuelto: el cierre los cuenta como billetes en el cajón, así que esta
     * sesión cierra con un faltante ficticio de 40.
     */
    /*
     * ── DIVERGENCIAS DELIBERADAS EN EL ARQUEO ─────────────────────────────
     *
     * El análisis de las 50 sesiones cerradas destapó que el importe «contado»
     * no se contaba: **ninguna cuadraba con el efectivo físico y 28 coincidían
     * al céntimo con la fórmula del sistema, Yape incluido**. Por decisión del
     * responsable se corrigió el arqueo, y eso rompe la paridad a propósito:
     *
     *   1. El Yape deja de contar como efectivo esperado.
     *   2. El cierre CONGELA el desglose en las columnas que existían y nadie
     *      rellenaba, para que anular una boleta después no reescriba el pasado.
     *   3. `sesion-detalle` añade `arqueo_congelado`, que le dice al frontend si
     *      está viendo cifras firmadas o recalculadas.
     *
     * Estos casos se pueden borrar cuando se apague el legacy: el comportamiento
     * nuevo lo fijan los casos `*.nuevo` de más abajo, que no comparan con A.
     */
    'caja.sesion_actual.con_actividad' => [
        // A devuelve `neto_efectivo` 160 y `monto_esperado` 190 —dos cifras
        // incompatibles en la misma respuesta—. B devuelve 160 en ambas, que es
        // el efectivo que de verdad hay en el cajón.
        'method' => 'GET', 'path' => '/caja/sesion-actual', 'query' => ['token' => TOKEN_QA], 'expect_status' => 200,
        'requires' => ['caja_con_actividad'],
        'desviaciones' => [
            'cuerpo' => 'B unifica neto_efectivo y monto_esperado en 160; A daba 160 y 190',
        ],
    ],
    /*
     * ── Endpoints NUEVOS: el recuento anclado en el servidor ───────────────
     *
     * No existen en el legacy, así que A responde 404 y B el resultado real. Es
     * la pieza que impide revisar la cifra contada después de ver el esperado:
     * el primer recuento se graba y `cerrar()` usa ese, ignorando el cuerpo.
     *
     * Como A siempre da 404, estos casos comparan poco. Lo que de verdad fija el
     * comportamiento son los tres seguidos: contar → recontar (mismo número) →
     * cerrar (ignora el cuerpo). El harness los ejecuta con la base restaurada
     * entre medias, así que cada uno arranca limpio; la secuencia completa se
     * verifica en `tests/Feature/ConteoDeCajaTest.php`.
     */
    'caja.contar.primera_vez' => [
        'method' => 'POST', 'path' => '/caja/contar', 'query' => ['token' => TOKEN_QA], 'body' => ['monto_contado' => 130],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['caja_con_actividad'],
        'tables' => ['sesiones_caja'],
        'desviaciones' => [
            'estado'        => 'endpoint nuevo: el legacy no lo tiene y responde 404',
            'cuerpo'        => 'A devuelve el 404 del legacy; B el resultado del conteo',
            'efectos en BD' => 'B graba el recuento en monto_final con la sesión aún abierta',
        ],
    ],
    'caja.contar.sin_sesion' => [
        'method' => 'POST', 'path' => '/caja/contar', 'query' => ['token' => TOKEN_QA], 'body' => ['monto_contado' => 50],
        'expect_status' => 400, 'mutating' => true, 'tables' => ['sesiones_caja'],
        'desviaciones' => [
            'estado' => 'endpoint nuevo: A responde 404, B 400 porque no hay caja abierta',
            'cuerpo' => 'mensajes distintos por el mismo motivo',
        ],
    ],
    'caja.reabrir_conteo.sin_rol' => [
        'method' => 'POST', 'path' => '/caja/reabrir-conteo', 'body' => ['token' => TOKEN_QA_SIN_ROL],
        'expect_status' => 403, 'mutating' => true, 'requires' => ['caja_con_actividad'],
        'tables' => ['sesiones_caja'],
        'desviaciones' => [
            'estado' => 'endpoint nuevo: A responde 404, B 403 por falta de rol',
            'cuerpo' => 'A devuelve el 404 del legacy; B el sobre 403',
        ],
    ],
    'caja.reabrir_conteo.admin' => [
        'method' => 'POST', 'path' => '/caja/reabrir-conteo', 'body' => ['token' => TOKEN_QA],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['caja_con_actividad'],
        'tables' => ['sesiones_caja'],
        'desviaciones' => [
            'estado' => 'endpoint nuevo: A responde 404',
            'cuerpo' => 'A devuelve el 404 del legacy; B confirma la reapertura',
        ],
    ],

    'caja.cerrar.con_actividad' => [
        // Entregando los 160 que hay en el cajón: A guarda una diferencia de −40
        // (cuenta el Yape como billetes) y B guarda 0, que es lo correcto.
        // B rellena además el desglose congelado.
        'method' => 'POST', 'path' => '/caja/cerrar', 'query' => ['token' => TOKEN_QA],
        'body' => ['monto_final' => 160, 'notas_cierre' => 'arqueo de contrato'],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['caja_con_actividad'],
        'tables' => ['sesiones_caja'],
        'desviaciones' => [
            'efectos en BD' => 'A guarda diferencia −40 (Yape como efectivo); B guarda 0 y congela el desglose',
        ],
    ],
    'caja.sesion_detalle.abierta' => [
        'method' => 'GET', 'path' => '/caja/sesion-detalle', 'query' => ['token' => TOKEN_QA, 'id' => 9001],
        'expect_status' => 200, 'requires' => ['caja_con_actividad'],
        'desviaciones' => [
            'cuerpo' => 'saldo_teorico sin Yape (160 en vez de 190) y campo arqueo_congelado nuevo',
        ],
    ],
    'caja.sesion_detalle.cerrada' => [
        // Sesión 62 del snapshot: cerrada ANTES de este cambio, así que sus
        // columnas de desglose están a 0 y B la recalcula, marcándola con
        // `arqueo_congelado: false`.
        'method' => 'GET', 'path' => '/caja/sesion-detalle', 'query' => ['token' => TOKEN_QA, 'id' => 62],
        'expect_status' => 200,
        'desviaciones' => [
            'cuerpo' => 'B añade arqueo_congelado: false — cifras recalculadas, no las firmadas',
        ],
    ],
    'caja.sesion_detalle.sin_id' => [
        'method' => 'GET', 'path' => '/caja/sesion-detalle', 'query' => ['token' => TOKEN_QA], 'expect_status' => 400,
    ],
    // El de sesión inexistente ya está en el bloque original de caja.
    'caja.movimientos.sin_sesion' => [
        // Sin caja abierta cae al filtro por FECHA, que con «hoy» no devuelve nada
        // en el snapshot histórico.
        'method' => 'GET', 'path' => '/caja/movimientos', 'query' => ['token' => TOKEN_QA], 'expect_status' => 200,
    ],
    'caja.movimientos.con_actividad' => [
        // Con caja abierta filtra por sesión: dos boletas (la anulada fuera) y
        // los dos movimientos manuales, todo en una lista.
        'method' => 'GET', 'path' => '/caja/movimientos', 'query' => ['token' => TOKEN_QA], 'expect_status' => 200,
        'requires' => ['caja_con_actividad'],
    ],
    'caja.movimientos.por_sesion_explicita' => [
        'method' => 'GET', 'path' => '/caja/movimientos', 'query' => ['token' => TOKEN_QA, 'sesion_id' => 9001],
        'expect_status' => 200, 'requires' => ['caja_con_actividad'],
    ],
    'caja.movimientos.por_fecha' => [
        'method' => 'GET', 'path' => '/caja/movimientos', 'query' => ['token' => TOKEN_QA, 'fecha' => '2026-04-20'],
        'expect_status' => 200,
    ],
    'caja.movimiento.egreso' => [
        'method' => 'POST', 'path' => '/caja/movimiento', 'query' => ['token' => TOKEN_QA],
        'body' => ['tipo' => 'EGRESO', 'monto' => 25, 'concepto' => 'QA egreso', 'usuario_id' => 1],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['caja_movimientos', 'sesiones_caja'],
    ],
    'caja.movimiento.tipo_invalido' => [
        'method' => 'POST', 'path' => '/caja/movimiento', 'query' => ['token' => TOKEN_QA],
        'body' => ['tipo' => 'DEVOLUCION', 'monto' => 10, 'concepto' => 'X'],
        'expect_status' => 400, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['caja_movimientos'],
    ],
    'caja.movimiento.monto_cero' => [
        'method' => 'POST', 'path' => '/caja/movimiento', 'query' => ['token' => TOKEN_QA],
        'body' => ['tipo' => 'INGRESO', 'monto' => 0, 'concepto' => 'X'],
        'expect_status' => 400, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['caja_movimientos'],
    ],
    'caja.movimiento.sin_sesion' => [
        'method' => 'POST', 'path' => '/caja/movimiento', 'query' => ['token' => TOKEN_QA],
        'body' => ['tipo' => 'INGRESO', 'monto' => 10, 'concepto' => 'X'],
        'expect_status' => 400, 'mutating' => true, 'tables' => ['caja_movimientos'],
    ],
    'caja.movimiento.usuario_sin_caja_usa_la_ajena' => [
        /*
         * Dos cosas distintas, y solo una cambia.
         *
         * SE CONSERVA: quien no tiene sesión propia registra el movimiento en la
         * que esté abierta. Con una sola caja física es lo correcto, y sigue
         * siendo lo que hace B.
         *
         * CAMBIA: a quién se le imputa. El cuerpo pide `usuario_id: 2` mientras
         * el token es del 1. A se cree el cuerpo; B se queda con el token. Es
         * justo lo que se quería cerrar: en `caja_movimientos` esa columna es lo
         * único que dice quién sacó el dinero, y era editable por quien llamara.
         */
        'method' => 'POST', 'path' => '/caja/movimiento', 'query' => ['token' => TOKEN_QA],
        'body' => ['tipo' => 'INGRESO', 'monto' => 12, 'concepto' => 'QA ajena', 'usuario_id' => 2],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['caja_movimientos', 'sesiones_caja'],
        'desviaciones' => [
            'efectos en BD' => 'A imputa el movimiento al usuario 2 que pide el cuerpo; B al 1 del token',
        ],
    ],
    'caja.abrir.monto_negativo' => [
        'method' => 'POST', 'path' => '/caja/abrir', 'query' => ['token' => TOKEN_QA], 'body' => ['monto_inicial' => -5],
        'expect_status' => 400, 'mutating' => true, 'tables' => ['sesiones_caja'],
    ],
    'caja.abrir.sin_datos' => [
        'method' => 'POST', 'path' => '/caja/abrir', 'query' => ['token' => TOKEN_QA], 'body' => [], 'expect_status' => 400,
        'mutating' => true, 'tables' => ['sesiones_caja'],
    ],
    'caja.cerrar.monto_negativo' => [
        'method' => 'POST', 'path' => '/caja/cerrar', 'query' => ['token' => TOKEN_QA], 'body' => ['monto_final' => -1],
        'expect_status' => 400, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['sesiones_caja'],
    ],

    // ─────────────────────── Checkout y boletas ──────────────────────────
    /*
     * ── [A3] Cobrar exige token y rol ──────────────────────────────────────
     *
     * El legacy dejaba `/checkout` abierto: sin token y sin rol, y firmaba la
     * boleta con el `usuario_id` que viniera en el cuerpo. Cocina no maneja
     * dinero (ficha 02), y `boletas.usuario_id` es lo unico que dice quien hizo
     * la venta.
     */
    'checkout.sin_token' => [
        'method' => 'POST', 'path' => '/checkout',
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 40, 'monto_yape' => 0,
                   'devolver_todo' => true],
        'expect_status' => 401, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos'],
        'desviaciones' => [
            'estado'        => 'A cobra sin pedir nada; B exige sesion',
            'cuerpo'        => 'A devuelve la boleta creada; B el sobre 401',
            'efectos en BD' => 'A emite boleta y finaliza el ingreso; B no escribe nada',
        ],
    ],
    'checkout.cocina' => [
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA_SIN_ROL],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 40, 'monto_yape' => 0,
                   'devolver_todo' => true],
        'expect_status' => 403, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos'],
        'desviaciones' => [
            'estado'        => 'A deja cobrar a COCINA; B exige RECEPCIONISTA o ADMINISTRADOR',
            'cuerpo'        => 'A devuelve la boleta creada; B el sobre 403',
            'efectos en BD' => 'A emite boleta y finaliza el ingreso; B no escribe nada',
        ],
    ],
    'checkout.firma_el_del_token' => [
        /*
         * El cuerpo pide `usuario_id: 2` mientras el token es del 9 (liz,
         * RECEPCIONISTA). A se cree el cuerpo; B firma la boleta con el 9.
         */
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA_RECEPCION],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 40, 'monto_yape' => 0,
                   'devolver_todo' => true, 'usuario_id' => 2],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos'],
        'desviaciones' => [
            'efectos en BD' => 'A firma la boleta con el usuario 2 del cuerpo; B con el 9 del token',
            'cuerpo' => 'B anade el bloque `sunat` con el estado del comprobante electronico; A no emite a SUNAT (facturacion electronica, docs/08)',
        ],
    ],

    /*
     * ── [A4] Los importes manuales no pueden ser negativos ─────────────────
     *
     * Los tres los teclea una persona y los tres mueven el total. Un descuento
     * negativo SUBE la cuenta; una penalidad negativa la baja. El legacy los
     * aceptaba sin mirar.
     */
    'checkout.descuento_negativo' => [
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 100, 'monto_yape' => 0,
                   'descuento' => -50, 'devolver_todo' => true],
        'expect_status' => 422, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos'],
        'desviaciones' => [
            'estado'        => 'A acepta el descuento negativo y cobra 87 por una cuenta de 37; B lo rechaza',
            'cuerpo'        => 'A devuelve la boleta creada; B el sobre 422',
            'efectos en BD' => 'A emite boleta de 87,00; B no escribe nada',
        ],
    ],
    'checkout.penalidad_negativa' => [
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 40, 'monto_yape' => 0,
                   'recargo_penalidad' => -20, 'devolver_todo' => true],
        'expect_status' => 422, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos'],
        'desviaciones' => [
            'estado'        => 'A acepta la penalidad negativa como descuento encubierto; B la rechaza',
            'cuerpo'        => 'A devuelve la boleta creada; B el sobre 422',
            'efectos en BD' => 'A emite boleta de 17,00 por una cuenta de 37; B no escribe nada',
        ],
    ],
    'checkout.descuento_mayor_que_la_cuenta' => [
        /*
         * 500 de descuento sobre una cuenta de 37. En A el total queda negativo
         * y el `max(0, …)` lo esconde: el cliente se va sin pagar y el registro
         * no delata nada.
         */
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 0, 'monto_yape' => 0,
                   'descuento' => 500, 'devolver_todo' => true],
        'expect_status' => 422, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos'],
        'desviaciones' => [
            'estado'        => 'A deja la cuenta a cero con un descuento imposible; B lo rechaza',
            'cuerpo'        => 'A devuelve la boleta creada; B el sobre 422',
            'efectos en BD' => 'A emite boleta de 0,00 y finaliza el ingreso; B no escribe nada',
        ],
    ],
    'checkout.descuento_valido' => [
        // La otra mitad: un descuento normal sigue funcionando.
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 27, 'monto_yape' => 0,
                   'descuento' => 10, 'devolver_todo' => true],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos'],
        'desviaciones' => [
            'cuerpo' => 'B anade el bloque `sunat` con el estado del comprobante electronico; A no emite a SUNAT (facturacion electronica, docs/08)',
            'efectos en BD' => 'B escribe las columnas `sunat_*` de `boletas` (migracion 2026_08_21_boletas_datos_sunat); A las deja a NULL',
        ],
    ],
    'checkout.datos_incompletos' => [
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA], 'body' => [], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['boletas', 'ingresos'],
    ],
    'checkout.ingreso_inexistente' => [
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 999999, 'monto_efectivo' => 10, 'monto_yape' => 0],
        'expect_status' => 404, 'mutating' => true, 'tables' => ['boletas', 'ingresos'],
    ],
    'checkout.ya_procesado' => [
        // El ingreso 2024 ya tiene boleta y está finalizado.
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2024, 'monto_efectivo' => 10, 'monto_yape' => 0],
        'expect_status' => 400, 'mutating' => true, 'tables' => ['boletas', 'ingresos'],
    ],
    'checkout.con_pendientes_bloquea' => [
        // El ingreso 2032 tiene 2 llaves sin devolver: debe bloquear.
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2032, 'monto_efectivo' => 40, 'monto_yape' => 0, 'usuario_id' => 1],
        'expect_status' => 400, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos', 'consumos', 'caja_movimientos'],
    ],
    'checkout.devolver_todo_ok' => [
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2032, 'monto_efectivo' => 40, 'monto_yape' => 0,
                   'devolver_todo' => true, 'usuario_id' => 1],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos', 'consumos', 'servicios_activos', 'caja_movimientos', 'sesiones_caja'],
        'desviaciones' => [
            'efectos en BD' => 'A suma al ingreso el importe entregado (vuelto incluido) y deja las columnas `sunat_*` a NULL; B suma lo realmente cobrado y las escribe',
            'cuerpo' => 'B anade el bloque `sunat` con el estado del comprobante electronico; A no emite a SUNAT (facturacion electronica, docs/08)',
        ],
    ],
    'checkout.permitir_pendientes' => [
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 40, 'monto_yape' => 0,
                   'permitir_pendientes' => true, 'usuario_id' => 1],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos', 'consumos', 'caja_movimientos'],
        'desviaciones' => [
            'efectos en BD' => 'A suma al ingreso el importe entregado (vuelto incluido) y deja las columnas `sunat_*` a NULL; B suma lo realmente cobrado y las escribe',
            'cuerpo' => 'B anade el bloque `sunat` con el estado del comprobante electronico; A no emite a SUNAT (facturacion electronica, docs/08)',
        ],
    ],
    /*
     * ── [D-28] Cerrar una cuenta ya cobrada NO la vuelve a cobrar ──────────
     *
     * ING-2026-00910 (id 1234) es el caso real, tal cual quedó en la base: se
     * cobró dejando la llave sin devolver, así que está en PENDIENTE_DEVOLUCION
     * con los 20,50 ya cobrados en `monto_pagado_inicio`… y `pagado_inicio`
     * todavía en 0, porque ese flag solo se escribe al ABRIR la cuenta y nadie
     * lo actualiza después.
     *
     * Cerrarla cuando el cliente devuelve la llave la cobraba ENTERA otra vez:
     * el descuento de lo ya pagado colgaba de ese flag, y la guarda de reentrada
     * de `processCheckout` solo mira FINALIZADO/CERRADO. Cuatro cuentas de
     * producción acabaron con dos boletas idénticas no anuladas por esto:
     * ING-2026-00351 (102,50 ×2), ING-2026-00419 (47,50 ×2), ING-2026-01118
     * (35,00 ×2) e ING-2026-00357 (6,00 ×2). S/ 191 cobrados de más.
     *
     * B descuenta SIEMPRE `monto_pagado_inicio` —que es lo que esa columna
     * significa: el propio checkout le suma lo cobrado—, así que el saldo sale a
     * 0 y la segunda boleta es de 0,00 en vez de repetir el importe.
     *
     * Este caso existe para que el arreglo no se pueda deshacer sin que salte.
     */
    'checkout.pendiente_devolucion_no_recobra' => [
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 1234, 'monto_efectivo' => 0, 'monto_yape' => 0,
                   'devolver_todo' => true, 'usuario_id' => 1],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos', 'consumos', 'servicios_activos', 'caja_movimientos'],
        'desviaciones' => [
            'cuerpo' => 'A cobra otra vez los 20,50 ya pagados; B los descuenta y cierra a 0',
            'efectos en BD' => 'A emite una segunda boleta de 20,50; B una de 0,00',
        ],
    ],
    /*
     * ── El detalle de boleta EXIGE SESIÓN ──────────────────────────────────
     *
     * El legacy responde 200 a cualquiera. Como el `id` es un correlativo,
     * bastaba iterarlo para extraer **1.185 boletas con 965 DNIs distintos**,
     * nombres completos e importes. Estaba abierto en producción.
     *
     * El token va por QUERY, que es uno de los cuatro sitios donde el sistema lo
     * busca. A ignora el parámetro de más, así que sigue comparando el payload.
     */
    'boletas.detalle' => [
        'method' => 'GET', 'path' => '/boletas/detalle',
        'query' => ['id' => 2004, 'token' => TOKEN_QA], 'expect_status' => 200,
    ],
    'boletas.detalle.inexistente' => [
        'method' => 'GET', 'path' => '/boletas/detalle',
        'query' => ['id' => 999999, 'token' => TOKEN_QA], 'expect_status' => 404,
    ],
    'boletas.detalle.sin_sesion' => [
        // El caso que fija el arreglo: sin token no se ve nada.
        'method' => 'GET', 'path' => '/boletas/detalle', 'query' => ['id' => 2004],
        'expect_status' => 401,
        'desviaciones' => [
            'estado' => 'A expone la boleta a cualquiera; B exige sesión',
            'cuerpo' => 'A devuelve nombre, DNI e importes; B el sobre 401',
        ],
    ],
    'boletas.items' => [
        'method' => 'GET', 'path' => '/boletas/items', 'query' => ['id' => 2024], 'expect_status' => 200,
    ],
    'boletas.anular.inexistente' => [
        'method' => 'POST', 'path' => '/boletas/anular', 'body' => ['id' => 999999],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['boletas', 'ingresos'],
    ],
    'boletas.anular.ok' => [
        'method' => 'POST', 'path' => '/boletas/anular',
        'body' => ['token' => TOKEN_QA, 'id' => 2024, 'motivo' => 'QA contrato', 'usuario_id' => 1],
        'expect_status' => 200, 'mutating' => true,
        'tables' => ['boletas', 'ingresos', 'productos', 'solicitudes_ajustes'],
    ],
    'boletas.cambiar_metodo.inexistente' => [
        'method' => 'POST', 'path' => '/boletas/cambiar-metodo',
        'body' => ['id' => 999999, 'metodo' => 'YAPE'], 'expect_status' => 404,
        'mutating' => true, 'tables' => ['boletas', 'ingresos'],
    ],
    'boletas.cambiar_metodo.ok' => [
        'method' => 'POST', 'path' => '/boletas/cambiar-metodo',
        'body' => ['token' => TOKEN_QA, 'id' => 2024, 'metodo' => 'YAPE', 'usuario_id' => 1],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['boletas', 'ingresos'],
    ],
    'boletas.cambiar_monto.ok' => [
        // Convierte la diferencia en descuento y `ingresos.total` (GENERATED) se recalcula.
        'method' => 'POST', 'path' => '/boletas/cambiar-monto',
        'body' => ['token' => TOKEN_QA, 'id' => 2024, 'monto' => 10, 'usuario_id' => 1],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['boletas', 'ingresos'],
    ],
    /*
     * ── DIVERGENCIA DELIBERADA: editar una boleta de una caja cerrada ──────
     *
     * Salió de los datos: hay **50 boletas anuladas después** de que su sesión
     * se cerrara, y cada una reescribía retroactivamente lo que aquel turno
     * «debería» haber tenido. Ahora hace falta rol de ADMINISTRADOR.
     *
     * El legacy (A) no pide nada y responde 200, así que estos dos casos
     * divergen enteros. El resto de casos de edición llevan `token => TOKEN_QA`
     * —usuario 1, administrador— para que sigan probando su lógica de negocio
     * en vez de chocar contra el 401.
     *
     * Durante el turno el cajero no necesita token: lo cubre
     * `boletas.cambiar_monto.caja_abierta_no_pide_rol`.
     */
    'boletas.anular.caja_cerrada_sin_token' => [
        'method' => 'POST', 'path' => '/boletas/anular',
        'body' => ['id' => 2024, 'motivo' => 'QA sin token'],
        'expect_status' => 401, 'mutating' => true, 'tables' => ['boletas'],
        'desviaciones' => [
            'estado'        => 'B exige administrador porque la caja de esa boleta ya se cerró',
            'cuerpo'        => 'B devuelve el sobre 401 en vez de «Boleta anulada»',
            'efectos en BD' => 'A anula la boleta de un turno ya cerrado; B no la toca',
        ],
    ],
    'boletas.anular.caja_cerrada_sin_rol' => [
        // Token válido pero de un usuario cuyo único rol activo es COCINA.
        'method' => 'POST', 'path' => '/boletas/anular',
        'body' => ['id' => 2024, 'motivo' => 'QA sin rol', 'token' => TOKEN_QA_SIN_ROL],
        'expect_status' => 403, 'mutating' => true, 'tables' => ['boletas'],
        'desviaciones' => [
            'estado'        => 'B exige rol ADMINISTRADOR; el legacy no mira quién llama',
            'cuerpo'        => 'B devuelve el sobre 403',
            'efectos en BD' => 'A anula; B no',
        ],
    ],
    'boletas.cambiar_monto.caja_abierta_no_pide_rol' => [
        // NO REGRESIÓN: con la caja del turno abierta, el cajero sigue
        // corrigiendo sin token ni rol. La restricción solo aplica tras cerrar.
        'method' => 'POST', 'path' => '/boletas/cambiar-monto',
        'body' => ['id' => 2024, 'monto' => 30],
        'expect_status' => 200, 'mutating' => true,
        'requires' => ['boleta_en_caja_abierta'],
        'tables' => ['boletas', 'ingresos'],
    ],

    /*
     * ── [D-17] El recuento de personas vuelve a actualizarse ───────────────
     *
     * `getAjusteItems` devuelve las claves que produce `TarifaColumnas`, que con
     * las tarifas reales son `cantidad_adolecentes` y `cantidad_se_ores`. El
     * legacy escribía una lista FIJA de cinco nombres canónicos que no las
     * incluía, así que el precio se recalculaba y el recuento no.
     *
     * Medido antes del arreglo: corrigiendo de 2 adolescentes y 1 señor a 5 y 3,
     * `subtotal_acceso` pasaba de 12 a 80 y `total_personas` se quedaba en 3.
     * Se cobraba por ocho personas y el registro decía tres.
     *
     * El cuerpo usa las claves REALES que manda el frontend, no las canónicas.
     */
    'boletas.items_update.actualiza_el_recuento' => [
        'method' => 'POST', 'path' => '/boletas/items/update',
        'body' => [
            'ingreso_id' => 2024,
            'counts' => [
                'cantidad_ninos' => 0, 'cantidad_adolecentes' => 5,
                'cantidad_adultos' => 0, 'cantidad_academia' => 0, 'cantidad_se_ores' => 3,
            ],
            'consumos' => [],
        ],
        'expect_status' => 200, 'mutating' => true,
        'requires' => ['ingreso_con_cantidades_raras'],
        'tables' => ['ingresos', 'boletas', 'consumos'],
        'desviaciones' => [
            'efectos en BD' => 'A deja el recuento sin tocar (total_personas 3 con cobro de 80); B escribe todas las columnas cantidad_* y deja total_personas 8',
        ],
    ],

    /*
     * ── [D-14] Editar la boleta completa la solicitud aprobada ─────────────
     *
     * El legacy escribía en `solicitudes_ajuste` (singular, vestigial y siempre
     * vacía), así que no cerraba nada. Arreglar solo el nombre de la tabla habría
     * sido peor: la transición era PENDIENTE → APROBADA, o sea que el cajero se
     * habría aprobado a sí mismo con solo editar.
     *
     * Ahora es APROBADA → COMPLETADA. Los dos casos comprueban las dos mitades.
     */
    'boletas.cambiar_monto.completa_la_solicitud_aprobada' => [
        'method' => 'POST', 'path' => '/boletas/cambiar-monto',
        'body' => ['id' => 2024, 'monto' => 30],
        'expect_status' => 200, 'mutating' => true,
        'requires' => ['solicitud_aprobada'],
        'tables' => ['boletas', 'ingresos', 'solicitudes_ajustes'],
        'desviaciones' => [
            'efectos en BD' => 'A no cierra la solicitud (escribe en la tabla vestigial); B la pasa de APROBADA a COMPLETADA',
        ],
    ],
    'boletas.anular.no_aprueba_una_pendiente' => [
        // La solicitud 9602 está PENDIENTE: editar la boleta NO debe aprobarla.
        // Sin desviación a propósito: aquí A y B coinciden, y esa coincidencia es
        // justo lo que hay que proteger.
        'method' => 'POST', 'path' => '/boletas/anular',
        'body' => ['id' => 2030, 'motivo' => 'QA pendiente intacta'],
        'expect_status' => 200, 'mutating' => true,
        'requires' => ['solicitud_aprobada'],
        'tables' => ['boletas', 'solicitudes_ajustes'],
    ],

    'boletas.items_update.sin_datos' => [
        'method' => 'POST', 'path' => '/boletas/items/update', 'body' => [], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['boletas', 'ingresos', 'consumos'],
    ],

    /*
     * ── [D-12] El enum `metodo_pago` no admite los métodos que el código escribe ──
     *
     * `boletas.metodo_pago` es enum('EFECTIVO','YAPE','MIXTO'), pero el checkout
     * puede calcular PLIN, TRANSFERENCIA o TARJETA. MySQL no corre en modo
     * estricto, así que el valor se trunca a CADENA VACÍA con un warning.
     *
     * El diff de tablas del harness es lo que lo demuestra: la fila queda con
     * `metodo_pago = ''` y el importe sí en `monto_tarjeta`.
     */
    /*
     * ── [D-12] Tarjeta, Plin y transferencia RETIRADOS ─────────────────────
     *
     * El legacy (A) acepta el cobro y deja `metodo_pago` en cadena vacía, porque
     * el enum no admite esos valores y MySQL no está en modo estricto. Un ajuste
     * posterior movía ese dinero a efectivo.
     *
     * Por decisión del responsable esos medios no se van a usar, así que B los
     * rechaza con 422 en vez de aceptarlos y corromper el dato. Nunca se usaron:
     * 0 de 1.654 boletas.
     */
    'checkout.tarjeta_rechazada' => [
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 0, 'monto_yape' => 0,
                   'monto_tarjeta' => 40, 'permitir_pendientes' => true, 'usuario_id' => 1],
        'expect_status' => 422, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos'],
        'desviaciones' => [
            'estado'        => 'A cobra y deja metodo_pago vacío; B rechaza el cobro con 422',
            'cuerpo'        => 'A devuelve la boleta creada; B el sobre 422',
            'efectos en BD' => 'A emite boleta y finaliza el ingreso; B no escribe nada',
        ],
    ],
    'checkout.plin_rechazado' => [
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 0, 'monto_yape' => 0,
                   'monto_plin' => 40, 'permitir_pendientes' => true, 'usuario_id' => 1],
        'expect_status' => 422, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos'],
        'desviaciones' => [
            'estado'        => 'A cobra y deja metodo_pago vacío; B rechaza el cobro con 422',
            'cuerpo'        => 'A devuelve la boleta creada; B el sobre 422',
            'efectos en BD' => 'A emite boleta y finaliza el ingreso; B no escribe nada',
        ],
    ],
    'boletas.cambiar_metodo.plin_rechazado' => [
        // Era el ÚNICO camino de [D-12] alcanzable desde fuera: la pantalla de
        // cobro nunca ofreció esos métodos, pero este endpoint escribía en la
        // columna lo que le mandaran. Ahora valida contra el enum.
        'method' => 'POST', 'path' => '/boletas/cambiar-metodo',
        'body' => ['token' => TOKEN_QA, 'id' => 2024, 'metodo' => 'PLIN', 'usuario_id' => 1],
        'expect_status' => 422, 'mutating' => true, 'tables' => ['boletas', 'ingresos'],
        'desviaciones' => [
            'estado'        => 'A acepta PLIN y deja metodo_pago vacío; B lo rechaza con 422',
            'cuerpo'        => 'A confirma el cambio; B el sobre 422',
            'efectos en BD' => 'A reescribe los importes de la boleta; B no la toca',
        ],
    ],

    /*
     * El vuelto se descuenta del efectivo de la boleta, pero al ingreso se le
     * suma el input ÍNTEGRO. Pagando 100 por una cuenta de 40, la boleta guarda
     * 40 de efectivo y el ingreso 100 de «pagado».
     */
    'checkout.vuelto_descuadra_el_ingreso' => [
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 100, 'monto_yape' => 0,
                   'permitir_pendientes' => true, 'usuario_id' => 1],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos'],
        'desviaciones' => [
            'efectos en BD' => 'A suma al ingreso el importe entregado (vuelto incluido) y deja las columnas `sunat_*` a NULL; B suma lo realmente cobrado y las escribe',
            'cuerpo' => 'B anade el bloque `sunat` con el estado del comprobante electronico; A no emite a SUNAT (facturacion electronica, docs/08)',
        ],
    ],
    'checkout.caja_cerrada' => [
        // Sin `requires`, así que no hay sesión abierta: 422 y nada se escribe.
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 40, 'monto_yape' => 0,
                   'permitir_pendientes' => true, 'usuario_id' => 1],
        'expect_status' => 422, 'mutating' => true, 'tables' => ['boletas', 'ingresos'],
    ],
    /*
     * ── [A1] El cobro tiene que cubrir el total ────────────────────────────
     *
     * El legacy no lo comprobaba: emitia la boleta por el total con el dinero
     * que le mandaran, aunque fuera menos. Y el arqueo no lo delata, porque el
     * efectivo esperado se calcula sumando lo REGISTRADO en la boleta.
     *
     * El ingreso 2031 debe 37,00 en el snapshot.
     */
    'checkout.pago_insuficiente' => [
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 20, 'monto_yape' => 0,
                   'devolver_todo' => true, 'usuario_id' => 1],
        'expect_status' => 422, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos', 'caja_movimientos'],
        'desviaciones' => [
            'estado'        => 'A acepta 20 por una cuenta de 37; B lo rechaza',
            'cuerpo'        => 'A confirma el cobro; B dice cuanto falta',
            'efectos en BD' => 'A emite boleta de 37,00 con 20,00 en el cajon; B no escribe nada',
        ],
    ],
    'checkout.pago_insuficiente.mixto' => [
        // El faltante tambien se detecta repartido entre efectivo y Yape.
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 10, 'monto_yape' => 10,
                   'devolver_todo' => true, 'usuario_id' => 1],
        'expect_status' => 422, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos', 'caja_movimientos'],
        'desviaciones' => [
            'estado'        => 'A acepta 20 repartidos por una cuenta de 37; B lo rechaza',
            'cuerpo'        => 'A confirma el cobro; B dice cuanto falta',
            'efectos en BD' => 'A emite boleta de 37,00 con 20,00 cobrados; B no escribe nada',
        ],
    ],
    'checkout.pago_exacto' => [
        /*
         * La otra mitad: pagar clavado sigue valiendo.
         *
         * Sin este caso, una tolerancia mal puesta —comparar sin margen contra
         * un flotante— rechazaria el cobro exacto y nadie se enteraria hasta
         * tenerlo en recepcion.
         */
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 37, 'monto_yape' => 0,
                   'devolver_todo' => true, 'usuario_id' => 1],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos', 'caja_movimientos'],
        'desviaciones' => [
            'cuerpo' => 'B anade el bloque `sunat` con el estado del comprobante electronico; A no emite a SUNAT (facturacion electronica, docs/08)',
            'efectos en BD' => 'B escribe las columnas `sunat_*` de `boletas` (migracion 2026_08_21_boletas_datos_sunat); A las deja a NULL',
        ],
    ],
    'checkout.metodo_mixto' => [
        // Efectivo insuficiente + digital: el único camino que produce un valor
        // VÁLIDO del enum distinto de EFECTIVO/YAPE.
        'method' => 'POST', 'path' => '/checkout', 'query' => ['token' => TOKEN_QA],
        'body' => ['ingreso_id' => 2031, 'monto_efectivo' => 10, 'monto_yape' => 30,
                   'permitir_pendientes' => true, 'usuario_id' => 1],
        'expect_status' => 201, 'mutating' => true, 'requires' => ['caja_abierta'],
        'tables' => ['boletas', 'ingresos'],
        'desviaciones' => [
            'efectos en BD' => 'A suma al ingreso el importe entregado (vuelto incluido) y deja las columnas `sunat_*` a NULL; B suma lo realmente cobrado y las escribe',
            'cuerpo' => 'B anade el bloque `sunat` con el estado del comprobante electronico; A no emite a SUNAT (facturacion electronica, docs/08)',
        ],
    ],

    /*
     * `cambiarMonto` contabiliza la diferencia como descuento del ingreso. Al
     * SUBIR el importe la diferencia es negativa y el descuento se vuelve
     * negativo, lo que infla `ingresos.total` (columna GENERATED).
     */
    'boletas.cambiar_monto.subida_deja_descuento_negativo' => [
        'method' => 'POST', 'path' => '/boletas/cambiar-monto',
        'body' => ['token' => TOKEN_QA, 'id' => 2024, 'monto' => 500, 'usuario_id' => 1],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['boletas', 'ingresos'],
    ],
    'boletas.cambiar_monto.inexistente' => [
        'method' => 'POST', 'path' => '/boletas/cambiar-monto',
        'body' => ['id' => 999999, 'monto' => 10], 'expect_status' => 404,
        'mutating' => true, 'tables' => ['boletas', 'ingresos'],
    ],
    'boletas.cambiar_monto.negativo' => [
        'method' => 'POST', 'path' => '/boletas/cambiar-monto',
        'body' => ['id' => 2024, 'monto' => -1], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['boletas', 'ingresos'],
    ],
    'boletas.items.inexistente' => [
        'method' => 'GET', 'path' => '/boletas/items', 'query' => ['id' => 999999], 'expect_status' => 404,
    ],
    'boletas.items.sin_id' => [
        'method' => 'GET', 'path' => '/boletas/items', 'expect_status' => 422,
    ],
    'boletas.detalle.sin_id' => [
        // Con sesión pero sin `id`. El 401 se comprueba antes que el 422, así
        // que sin token este caso daría 401 y no probaría la validación.
        'method' => 'GET', 'path' => '/boletas/detalle',
        'query' => ['token' => TOKEN_QA], 'expect_status' => 422,
    ],

    /*
     * El camino real de `items/update`: borra los consumos y los reinserta.
     * NO toca el stock — ni repone al borrar ni descuenta al insertar—, por eso
     * `productos` entra en el diff: para dejar constancia de que no cambia.
     */
    'boletas.items_update.ok' => [
        'method' => 'POST', 'path' => '/boletas/items/update',
        'body' => ['token' => TOKEN_QA, 
            'ingreso_id' => 2024,
            'counts' => ['cantidad_adultos' => 2, 'cantidad_ninos' => 1],
            'consumos' => [
                ['producto_id' => 1, 'cantidad' => 2, 'precio_unitario' => 5.00, 'tipo' => 'VENTA'],
            ],
        ],
        'expect_status' => 200, 'mutating' => true,
        'tables' => ['boletas', 'ingresos', 'consumos', 'productos', 'solicitudes_ajuste'],
    ],
    'boletas.items_update.sin_consumos_los_borra' => [
        // `consumos` por defecto es [], así que esta llamada BORRA todos los
        // consumos del ingreso sin reponer stock.
        'method' => 'POST', 'path' => '/boletas/items/update',
        'body' => ['token' => TOKEN_QA, 'ingreso_id' => 2024, 'counts' => ['cantidad_adultos' => 1]],
        'expect_status' => 200, 'mutating' => true,
        'tables' => ['boletas', 'ingresos', 'consumos', 'productos'],
    ],

    // ───────────────────────── Admin y configuración ─────────────────────
    'admin.config.index' => [
        'method' => 'GET', 'path' => '/admin/config', 'query' => ['token' => TOKEN_QA], 'expect_status' => 200,
    ],
    'admin.config.update' => [
        'method' => 'POST', 'path' => '/admin/config',
        'body' => ['token' => TOKEN_QA, 'EMPRESA_NOMBRE' => 'SAUNA QA CONTRATO'], 'expect_status' => 200,
        'mutating' => true, 'tables' => ['configuracion'],
    ],
    'admin.roles' => [
        'method' => 'GET', 'path' => '/admin/roles', 'query' => ['token' => TOKEN_QA], 'expect_status' => 200,
    ],
    'admin.users.index' => [
        'method' => 'GET', 'path' => '/admin/users', 'query' => ['token' => TOKEN_QA], 'expect_status' => 200,
    ],
    'admin.users.store.sin_datos' => [
        'method' => 'POST', 'path' => '/admin/users', 'body' => ['token' => TOKEN_QA, ], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['usuarios', 'usuario_roles'],
    ],
    'admin.users.store.ok' => [
        'method' => 'POST', 'path' => '/admin/users',
        'body' => ['token' => TOKEN_QA, 'username' => 'qa_contrato', 'password' => 'test1234',
                   'nombre_completo' => 'QA CONTRATO', 'roles' => [1]],
        'expect_status' => 201, 'mutating' => true, 'tables' => ['usuarios', 'usuario_roles'],
    ],
    'admin.users.update.inexistente' => [
        'method' => 'POST', 'path' => '/admin/users/update', 'query' => ['id' => 999999],
        'body' => ['token' => TOKEN_QA, 'nombre_completo' => 'X'], 'expect_status' => 200,
        'mutating' => true, 'tables' => ['usuarios'],
    ],
    'admin.users.toggle' => [
        'method' => 'POST', 'path' => '/admin/users/toggle', 'query' => ['id' => 1, 'token' => TOKEN_QA],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['usuarios'],
    ],

    /*
     * ── Borrado de personal (endpoint nuevo) ──────────────────────────────
     *
     * `POST|DELETE /admin/users/delete` no existe en el legacy: A responde 404 en
     * los cinco casos, así que lo que fijan de verdad es el comportamiento de B.
     * La secuencia completa se verifica en `tests/Feature/BorrarPersonalTest.php`.
     *
     * El borrado es DURO y solo se permite sin rastro, porque `usuarios` no tiene
     * ni una FOREIGN KEY apuntándola: sin la comprobación, borrar a un cajero
     * dejaría sus sesiones y boletas colgando de un id inexistente.
     */
    'admin.users.delete.sin_id' => [
        'method' => 'POST', 'path' => '/admin/users/delete', 'body' => ['token' => TOKEN_QA],
        'expect_status' => 422, 'mutating' => true, 'tables' => ['usuarios', 'usuario_roles'],
        'desviaciones' => [
            'estado' => 'endpoint nuevo: el legacy no tiene borrado de personal y responde 404',
            'cuerpo' => 'A devuelve el 404 del legacy; B el sobre 422',
        ],
    ],
    'admin.users.delete.inexistente' => [
        'method' => 'POST', 'path' => '/admin/users/delete', 'query' => ['id' => 999999],
        'body' => ['token' => TOKEN_QA],
        'expect_status' => 404, 'mutating' => true, 'tables' => ['usuarios', 'usuario_roles'],
        'desviaciones' => [
            // Los dos responden 404, por motivos distintos: A porque la ruta no
            // existe, B porque el usuario no existe. Solo difiere el cuerpo.
            'cuerpo' => 'A devuelve el 404 del legacy; B «Usuario no encontrado»',
        ],
    ],
    'admin.users.delete.a_si_mismo' => [
        // TOKEN_QA es el usuario 1: no debe poder borrarse y dejar el sistema
        // sin administrador. Se comprueba ANTES que el rastro, así que el 409
        // que sale es el de la autoprotección, no el del historial.
        'method' => 'POST', 'path' => '/admin/users/delete', 'query' => ['id' => 1],
        'body' => ['token' => TOKEN_QA],
        'expect_status' => 409, 'mutating' => true, 'tables' => ['usuarios', 'usuario_roles'],
        'desviaciones' => [
            'estado'        => 'endpoint nuevo: el legacy no tiene borrado de personal y responde 404',
            'cuerpo'        => 'A devuelve el 404 del legacy; B el sobre 409',
            'efectos en BD' => 'ninguno en los dos lados: nadie borra nada',
        ],
    ],
    'admin.users.delete.con_rastro' => [
        // Empleado 9202, sembrado con un movimiento de `historial_stock`.
        'method' => 'POST', 'path' => '/admin/users/delete', 'query' => ['id' => 9202],
        'body' => ['token' => TOKEN_QA],
        'expect_status' => 409, 'mutating' => true, 'requires' => ['personal_con_rastro'],
        'tables' => ['usuarios', 'usuario_roles', 'historial_stock'],
        'desviaciones' => [
            'estado'        => 'endpoint nuevo: el legacy no tiene borrado de personal y responde 404',
            'cuerpo'        => 'A devuelve el 404 del legacy; B el 409 con el detalle del historial',
            'efectos en BD' => 'ninguno en los dos lados: el usuario se conserva',
        ],
    ],
    'admin.users.delete.ok' => [
        // Empleado 9201, sembrado limpio y con un rol asignado: debe irse él y
        // su fila de `usuario_roles`.
        'method' => 'DELETE', 'path' => '/admin/users/delete', 'query' => ['id' => 9201, 'token' => TOKEN_QA],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['personal_borrable'],
        'tables' => ['usuarios', 'usuario_roles'],
        'desviaciones' => [
            'estado'        => 'endpoint nuevo: el legacy no tiene borrado de personal y responde 404',
            'cuerpo'        => 'A devuelve el 404 del legacy; B confirma el borrado',
            'efectos en BD' => 'A conserva al usuario 9201; B lo borra junto a su rol',
        ],
    ],
    'admin.users.delete.sin_rol' => [
        // Un COCINA no puede borrar personal, igual que no puede crearlo.
        'method' => 'POST', 'path' => '/admin/users/delete', 'query' => ['id' => 9201],
        'body' => ['token' => TOKEN_QA_SIN_ROL],
        'expect_status' => 403, 'mutating' => true, 'requires' => ['personal_borrable'],
        'tables' => ['usuarios', 'usuario_roles'],
        'desviaciones' => [
            'estado'        => 'endpoint nuevo: A responde 404, B 403 por falta de rol',
            'cuerpo'        => 'A devuelve el 404 del legacy; B el sobre 403',
            'efectos en BD' => 'ninguno en los dos lados',
        ],
    ],

    // ───────────────────────────── Pérdidas ──────────────────────────────
    'perdidas.index' => [
        'method' => 'GET', 'path' => '/perdidas', 'expect_status' => 200,
    ],
    'perdidas.store.sin_datos' => [
        'method' => 'POST', 'path' => '/perdidas', 'body' => [], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['perdidas', 'productos'],
    ],
    'perdidas.store.ok' => [
        'method' => 'POST', 'path' => '/perdidas',
        'body' => ['producto_id' => 1, 'cantidad' => 1, 'motivo' => 'QA contrato', 'usuario_id' => 1],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['perdidas', 'productos'],
    ],

    // ───────────────────────────── Asistencia ────────────────────────────





    // ──────────────────── Solicitudes de ajuste (dos familias) ───────────
    'solicitudes.index' => [
        'method' => 'GET', 'path' => '/solicitudes', 'expect_status' => 200,
    ],
    'solicitudes.mis_resueltas' => [
        'method' => 'GET', 'path' => '/solicitudes/mis-resueltas', 'query' => ['usuario_id' => 1], 'expect_status' => 200,
    ],
    'solicitudes.crear.sin_datos' => [
        'method' => 'POST', 'path' => '/solicitudes/crear', 'body' => [], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes.aprobar.sin_token' => [
        // Único controlador que valida JWT: sin token responde 400, no 401.
        'method' => 'POST', 'path' => '/solicitudes/aprobar', 'body' => ['id' => 1],
        'expect_status' => 400, 'mutating' => true, 'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes.rechazar.sin_token' => [
        'method' => 'POST', 'path' => '/solicitudes/rechazar', 'body' => ['id' => 1],
        'expect_status' => 400, 'mutating' => true, 'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes.marcar_vista.sin_datos' => [
        'method' => 'POST', 'path' => '/solicitudes/marcar-vista', 'body' => [], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes_ajuste.index' => [
        // Familia duplicada de rutas, muerta en el frontend pero viva en el router.
        'method' => 'GET', 'path' => '/solicitudes-ajuste', 'expect_status' => 200,
    ],
    'solicitudes_ajuste.mis_resueltas' => [
        'method' => 'GET', 'path' => '/solicitudes-ajuste/mis-resueltas', 'query' => ['usuario_id' => 1], 'expect_status' => 200,
    ],
    'solicitudes_ajuste.store.sin_datos' => [
        'method' => 'POST', 'path' => '/solicitudes-ajuste', 'body' => [], 'expect_status' => 422,
        'mutating' => true, 'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes_ajuste.aprobar_con_id_en_ruta' => [
        'method' => 'POST', 'path' => '/solicitudes-ajuste/1/aprobar', 'body' => [],
        'expect_status' => 400, 'mutating' => true, 'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes_ajuste.rechazar_con_id_en_ruta' => [
        'method' => 'POST', 'path' => '/solicitudes-ajuste/1/rechazar', 'body' => [],
        'expect_status' => 400, 'mutating' => true, 'tables' => ['solicitudes_ajustes'],
    ],
    /*
     * ── Flujo autenticado de solicitudes ──────────────────────────────────
     *
     * El token va en el CUERPO, que es uno de los cuatro sitios donde el legacy
     * lo busca (cabecera Authorization, X-Auth-Token, cuerpo y query). Así los
     * casos no dependen de que el harness sepa mandar cabeceras.
     *
     * Está acuñado con el secreto de `JWT.php` y expira en 2036, para que no se
     * convierta en una bomba de relojería. Si alguna vez hay que rehacerlo:
     *
     *   php -r 'require "backend/vendor/autoload.php";
     *           echo App\Utils\JWT::encode(["sub"=>1], 10*365*24*3600);'
     */
    'solicitudes.crear.ok' => [
        'method' => 'POST', 'path' => '/solicitudes/crear',
        'body' => ['motivo' => 'QA contrato', 'ingreso_id' => 2031, 'monto' => 15, 'tipo' => 'salida',
                   'token' => TOKEN_QA],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes.crear.sin_ingreso' => [
        // Sin `ingreso_id` no se comprueba duplicado: se pueden crear infinitas.
        'method' => 'POST', 'path' => '/solicitudes/crear',
        'body' => ['motivo' => 'ajuste suelto', 'monto' => 5, 'tipo' => 'ingreso', 'token' => TOKEN_QA],
        'expect_status' => 200, 'mutating' => true, 'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes.crear.duplicada' => [
        'method' => 'POST', 'path' => '/solicitudes/crear',
        'body' => ['motivo' => 'otra mas', 'ingreso_id' => 2024, 'token' => TOKEN_QA],
        'expect_status' => 400, 'mutating' => true, 'requires' => ['solicitud_pendiente'],
        'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes.crear.sin_token' => [
        'method' => 'POST', 'path' => '/solicitudes/crear', 'body' => ['motivo' => 'sin token'],
        'expect_status' => 401, 'mutating' => true, 'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes.aprobar.ok' => [
        'method' => 'POST', 'path' => '/solicitudes/aprobar',
        'body' => ['id' => 9601, 'token' => TOKEN_QA],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['solicitud_pendiente'],
        'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes.aprobar.inexistente' => [
        // «No encontrada» sale como 500, no 404: viaja como excepción hasta el
        // catch genérico.
        'method' => 'POST', 'path' => '/solicitudes/aprobar',
        'body' => ['id' => 999999, 'token' => TOKEN_QA],
        'expect_status' => 500, 'mutating' => true, 'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes.aprobar.ya_resuelta' => [
        // La 9602 ya está APROBADA: el WHERE no casa y da 500 igual.
        'method' => 'POST', 'path' => '/solicitudes/aprobar',
        'body' => ['id' => 9602, 'token' => TOKEN_QA],
        'expect_status' => 500, 'mutating' => true, 'requires' => ['solicitud_pendiente'],
        'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes.rechazar.ok' => [
        'method' => 'POST', 'path' => '/solicitudes/rechazar',
        'body' => ['id' => 9601, 'motivo_rechazo' => 'QA rechazo', 'token' => TOKEN_QA],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['solicitud_pendiente'],
        'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes_ajuste.aprobar_id_en_ruta.ok' => [
        // El id de la ruta llega por el truco del `$_POST` en el router legacy.
        'method' => 'POST', 'path' => '/solicitudes-ajuste/9601/aprobar',
        'body' => ['token' => TOKEN_QA],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['solicitud_pendiente'],
        'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes_ajuste.rechazar_id_en_ruta.ok' => [
        'method' => 'POST', 'path' => '/solicitudes-ajuste/9601/rechazar',
        'body' => ['motivo_rechazo' => 'QA', 'token' => TOKEN_QA],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['solicitud_pendiente'],
        'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes.marcar_vista.ok' => [
        // Sin autenticación y sin comprobar propiedad: cualquiera marca la de
        // cualquiera. Y un id inexistente responde 200 igual.
        'method' => 'POST', 'path' => '/solicitudes/marcar-vista',
        'body' => ['id' => 9602], 'expect_status' => 200, 'mutating' => true,
        'requires' => ['solicitud_pendiente'], 'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes.marcar_vista.inexistente' => [
        'method' => 'POST', 'path' => '/solicitudes/marcar-vista',
        'body' => ['id' => 999999], 'expect_status' => 200, 'mutating' => true,
        'tables' => ['solicitudes_ajustes'],
    ],
    'solicitudes.mis_resueltas.de_otro_usuario' => [
        // `usuario_id` por query se impone al token: se pueden leer las
        // solicitudes resueltas de cualquiera sin autenticarse.
        'method' => 'GET', 'path' => '/solicitudes/mis-resueltas', 'query' => ['usuario_id' => 1],
        'expect_status' => 200, 'requires' => ['solicitud_pendiente'],
    ],
    'solicitudes.index.con_pendientes' => [
        'method' => 'GET', 'path' => '/solicitudes', 'expect_status' => 200,
        'requires' => ['solicitud_pendiente'],
    ],

    /*
     * ── [D-14] Editar la boleta NO cierra la solicitud ────────────────────
     *
     * `markSolicitudAsCompleted()` hace UPDATE sobre `solicitudes_ajuste`
     * (singular), tabla vestigial y siempre vacía. La real lleva S final. Los
     * cuatro endpoints de edición de boleta la llaman y ninguno cierra nada.
     *
     * Las DOS tablas entran en el diff: la plural para probar que la solicitud
     * sigue PENDIENTE, la singular para dejar constancia de que sigue vacía.
     */
    'boletas.anular.no_toca_la_tabla_vestigial' => [
        'method' => 'POST', 'path' => '/boletas/anular',
        'body' => ['token' => TOKEN_QA, 'id' => 2024, 'motivo' => 'QA D-14', 'usuario_id' => 1],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['solicitud_pendiente'],
        'tables' => ['boletas', 'solicitudes_ajustes', 'solicitudes_ajuste'],
    ],
    'boletas.cambiar_monto.no_toca_una_pendiente' => [
        'method' => 'POST', 'path' => '/boletas/cambiar-monto',
        'body' => ['token' => TOKEN_QA, 'id' => 2024, 'monto' => 20, 'usuario_id' => 1],
        'expect_status' => 200, 'mutating' => true, 'requires' => ['solicitud_pendiente'],
        'tables' => ['boletas', 'ingresos', 'solicitudes_ajustes', 'solicitudes_ajuste'],
    ],

    'solicitudes_ajuste.marcar_vista' => [
        'method' => 'POST', 'path' => '/solicitudes-ajuste/marcar-vista', 'body' => [],
        'expect_status' => 422, 'mutating' => true, 'tables' => ['solicitudes_ajustes'],
    ],

    // ─────────────────────────────── Setup ───────────────────────────────
    /*
     * ── Fase A11: autenticación ───────────────────────────────────────────
     *
     * `access_token` y `token` son VOLÁTILES a propósito: el JWT lleva `iat` y
     * `exp` con el instante de la petición, así que A y B nunca acuñan la misma
     * cadena. Lo que sí se compara byte a byte es todo lo demás —usuario, roles,
     * `expires_in`—, que es donde puede esconderse una regresión.
     *
     * El token en sí ya se verificó por otra vía: A11 mantiene `App\Utils\JWT`
     * como acuñador, y en A10 se comprobó que un token de la v6 lo valida la v7.
     */
    'auth.login.ok' => [
        'method' => 'POST', 'path' => '/auth/login',
        'body' => ['username' => 'qa_activo', 'password' => 'qa-contrato-2026'],
        'expect_status' => 200, 'requires' => ['usuarios_credenciales'],
        'volatile' => ['data.access_token'],
    ],
    'auth.login.password_incorrecta' => [
        'method' => 'POST', 'path' => '/auth/login',
        'body' => ['username' => 'qa_activo', 'password' => 'no-es-esta'],
        'expect_status' => 401, 'requires' => ['usuarios_credenciales'],
    ],
    // El caso de usuario inexistente ya existe arriba, en el bloque original de
    // auth; no se repite aquí.
    'auth.login.cuenta_inactiva' => [
        // 403 y no 401: la diferencia permite distinguir «no existe» de «existe
        // pero está desactivado». Se conserva.
        'method' => 'POST', 'path' => '/auth/login',
        'body' => ['username' => 'qa_inactivo', 'password' => 'qa-contrato-2026'],
        'expect_status' => 403, 'requires' => ['usuarios_credenciales'],
    ],
    'auth.login.sin_datos' => [
        'method' => 'POST', 'path' => '/auth/login', 'body' => [], 'expect_status' => 422,
    ],
    'auth.login.password_vacia' => [
        // `empty('')` corta antes de tocar la base: 422, no 401.
        'method' => 'POST', 'path' => '/auth/login',
        'body' => ['username' => 'qa_activo', 'password' => ''], 'expect_status' => 422,
    ],

    /*
     * [D-15] `login-pin` no recibe usuario: prueba el PIN contra TODOS los
     * activos que tengan uno y se queda con el primero que case.
     */



    // El de longitud inválida también está en el bloque original de auth.



    /*
     * ── [D-16] La única divergencia deliberada del proyecto ────────────────
     *
     * En el legacy (lado A) esto es un GET anónimo que ejecuta DDL Y reescribe
     * datos de negocio: cambia duraciones de productos y recursos y reprograma
     * las reservas PENDIENTES. En Laravel (lado B) exige rol de ADMINISTRADOR,
     * así que sin token responde 401 y no escribe nada.
     *
     * Por eso divergen las tres dimensiones a la vez:
     *   estado        200 contra 401
     *   cuerpo        el log del DDL contra el sobre de error
     *   efectos en BD A reescribe reservas, B no toca nada
     *
     * Se declaran como desviación aprobada —el harness las informa SIEMPRE al
     * final de cada corrida, para que no pasen inadvertidas— en vez de retocar
     * `expect_status`: así queda constancia de que el legacy sigue abierto y de
     * que la diferencia es una decisión, no una regresión.
     *
     * El comportamiento nuevo se verifica en `tests/Feature/SetupProtegidoTest.php`.
     *
     * Estos dos casos se pueden BORRAR el día que se apague el legacy: entonces
     * no habrá con qué comparar y el test es la única fuente de verdad.
     */
    /*
     * ── La administración exige rol de ADMINISTRADOR ───────────────────────
     *
     * El legacy no comprobaba nada: un COCINA podía llamar a `POST /admin/users`
     * y **crearse una cuenta de administrador**. El menú le ocultaba el enlace,
     * pero ocultar un enlace no protege un endpoint.
     *
     * Los 22 casos de `/admin/*` y de escritura de tarifas llevan ahora
     * `TOKEN_QA` —usuario 1, administrador— para que sigan probando su lógica de
     * negocio en vez de chocar contra el 401. Estos tres fijan la restricción.
     *
     * `GET /tarifas` queda fuera a propósito: lo llaman el cobro y el alta de
     * personas, y restringirlo rompería la caja.
     */
    'admin.users.sin_token' => [
        'method' => 'GET', 'path' => '/admin/users', 'expect_status' => 401,
        'desviaciones' => [
            'estado' => 'A lista los usuarios a cualquiera; B exige sesión',
            'cuerpo' => 'A devuelve la lista; B el sobre 401',
        ],
    ],
    'admin.users.store.sin_rol' => [
        // El caso que de verdad importa: un COCINA intentando crearse una cuenta.
        'method' => 'POST', 'path' => '/admin/users',
        'body' => ['token' => TOKEN_QA_SIN_ROL, 'username' => 'intruso',
                   'password' => 'x', 'nombre_completo' => 'Intruso'],
        'expect_status' => 403, 'mutating' => true, 'tables' => ['usuarios', 'usuario_roles'],
        'desviaciones' => [
            'estado'        => 'A deja crear el usuario a cualquiera; B exige ADMINISTRADOR',
            'cuerpo'        => 'A confirma el alta; B el sobre 403',
            'efectos en BD' => 'A crea la cuenta; B no escribe nada',
        ],
    ],
    'tarifas.store.sin_rol' => [
        // Escribir tarifas altera la ESTRUCTURA de `ingresos` en caliente.
        'method' => 'POST', 'path' => '/tarifas',
        'body' => ['token' => TOKEN_QA_SIN_ROL, 'categoria' => 'Intrusa', 'precio' => 1],
        'expect_status' => 403, 'mutating' => true, 'tables' => ['tarifas'],
        'esquema' => ['ingresos'],
        'desviaciones' => [
            'estado'            => 'A deja crear la tarifa a cualquiera; B exige ADMINISTRADOR',
            'cuerpo'            => 'A confirma; B el sobre 403',
            'efectos en BD'     => 'A inserta la tarifa; B no',
            'estructura de tablas' => 'A añade una columna a `ingresos`; B no toca el esquema',
        ],
    ],

    'setup.fix_schema' => [
        'method' => 'GET', 'path' => '/setup/fix-schema', 'expect_status' => 200,
        'mutating' => true, 'tables' => ['productos', 'recursos', 'reservas'],
        'desviaciones' => [
            'estado'        => 'B exige rol ADMINISTRADOR; el legacy no pide nada',
            'cuerpo'        => 'B devuelve el sobre 401 en vez del log del DDL',
            'efectos en BD' => 'B no llega a ejecutar los UPDATE de productos y reservas',
        ],
    ],
    'setup.fix_schema.reescribe_reservas' => [
        // Con reservas PENDIENTES sembradas se ve lo que el legacy sigue
        // haciendo: cambiarles la duración y recalcularles `hora_fin`. B ya no.
        'method' => 'GET', 'path' => '/setup/fix-schema', 'expect_status' => 200,
        'mutating' => true, 'requires' => ['reservas_sembradas'],
        'tables' => ['productos', 'recursos', 'reservas'],
        'desviaciones' => [
            'estado'        => 'B exige rol ADMINISTRADOR',
            'cuerpo'        => 'B devuelve el sobre 401',
            'efectos en BD' => 'A reprograma las reservas PENDIENTES; B las deja intactas',
        ],
    ],
];
