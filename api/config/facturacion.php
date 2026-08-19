<?php

declare(strict_types=1);

/**
 * Facturación electrónica: emisión de boletas de venta a SUNAT.
 *
 * El sauna no habla con SUNAT directamente. Delega en una API externa
 * (`api.adminsaunatropical.com`) que firma el XML, lo envía, guarda el CDR y
 * genera el PDF con QR. Aquí solo vive cómo llegar a ella.
 *
 * ── `enabled` está en FALSO por defecto, y es deliberado ──────────────────
 *
 * Sin ese interruptor encendido no sale ni una petición a la red. Importa por
 * tres motivos:
 *
 *   1. El harness de contrato (`tools/contract/ab.php`) ejecuta 280 casos, y
 *      varios cobran de verdad. Con la emisión activa cada corrida dispararía
 *      decenas de boletas reales contra SUNAT. `ab.php` aborta si lo encuentra
 *      encendido, pero el valor por defecto es la primera defensa.
 *   2. Un clon del proyecto recién instalado no debe emitir nada por accidente.
 *   3. Permite desplegar el código en producción y encenderlo cuando el tenant
 *      esté verificado, no antes.
 *
 * ── El régimen es NRUS ────────────────────────────────────────────────────
 *
 * El emisor está acogido al Nuevo RUS: no cobra IGV, cada ítem sale como
 * inafecto (`tip_afe_igv=30`) y la operación es `0113`. **Eso NO se configura
 * aquí ni se manda en el payload**: lo resuelve la API a partir del régimen del
 * tenant. Mandarlo a mano es la vía directa al rechazo SUNAT 2020. Ver
 * `facturacion/03-NRUS.md`.
 */

return [

    'enabled' => (bool) env('FACTURACION_ENABLED', false),

    'url' => env('FACTURACION_API_URL', 'https://api.adminsaunatropical.com/api/v1'),

    // Se muestran una sola vez al registrar el tenant; el secret no se recupera.
    'api_key'    => env('FACTURACION_API_KEY'),
    'api_secret' => env('FACTURACION_API_SECRET'),

    // Serie y sucursal con las que se emite. La numeración de esta serie la
    // lleva la API, NO tiene relación con `boletas.numero` del sauna.
    'serie'       => env('FACTURACION_SERIE_BOLETA', 'B001'),
    'sucursal_id' => env('FACTURACION_SUCURSAL_ID') !== null
        ? (int) env('FACTURACION_SUCURSAL_ID')
        : null,

    // Serie de notas de crédito contra boletas. Solo hace falta para anular
    // pasado el plazo de 7 días del resumen.
    'serie_nota_credito' => env('FACTURACION_SERIE_NC', 'BC01'),

    /*
     * El techo de espera del intento en caliente, el que corre dentro del
     * checkout. Ocho segundos es el máximo que un cajero puede esperar con el
     * cliente delante; pasado eso la boleta queda pendiente y la emite el cron.
     */
    'timeout'          => (int) env('FACTURACION_TIMEOUT', 8),
    'timeout_conexion' => (int) env('FACTURACION_TIMEOUT_CONEXION', 3),

    // Intentos antes de rendirse y dejar la boleta para revisión manual.
    'max_intentos' => (int) env('FACTURACION_MAX_INTENTOS', 20),

    /*
     * Backoff entre reintentos, en minutos. El último valor se repite hasta
     * agotar `max_intentos`: 1, 2, 5, 15, 30 min y luego cada hora.
     */
    'backoff_minutos' => [1, 2, 5, 15, 30, 60],

];
