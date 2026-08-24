<?php

declare(strict_types=1);

/*
 * Facturación electrónica SUNAT.
 *
 * El sauna no habla con SUNAT: habla con una API intermedia (API-PRO) que firma
 * el XML con el certificado digital, lo envía y guarda el CDR. Aquí solo vive la
 * dirección de esa API y sus credenciales.
 *
 * OJO con `env()`: este archivo lo lee `config()`, que con la configuración
 * cacheada se congelaría. En este proyecto `config:cache` está PROHIBIDO por
 * otra razón (ver CLAUDE.md), así que no hay conflicto, pero la regla sigue
 * siendo la misma: ningún `env()` fuera de `config/`.
 */

return [

    /*
     * Interruptor general. En falso el checkout se comporta EXACTAMENTE como
     * antes: emite la boleta interna y no intenta nada contra la API. Es lo que
     * permite desplegar el código sin activarlo.
     */
    'habilitado' => filter_var(env('FACTURACION_HABILITADO', false), FILTER_VALIDATE_BOOL),

    'url' => rtrim((string) env('FACTURACION_API_URL', 'https://api.adminsaunatropical.com/api/v1'), '/'),

    /*
     * El secreto NO puede salir nunca del servidor. Todo lo que el navegador
     * necesita de la API SUNAT —el PDF, el estado— pasa por endpoints de este
     * backend, que son los que añaden las cabeceras.
     */
    'api_key'    => env('FACTURACION_API_KEY'),
    'api_secret' => env('FACTURACION_API_SECRET'),

    /*
     * Serie de boleta REGISTRADA EN LA API, que lleva su propio correlativo y no
     * tiene nada que ver con `boletas.numero` de este sistema. Coinciden en el
     * nombre («B001») y divergen en el número: el interno va por 1.665 y el de
     * SUNAT empieza donde lo dejó la API.
     */
    'serie' => env('FACTURACION_SERIE_BOLETA', 'B001'),

    /*
     * Segundos que el checkout está dispuesto a esperar a la API antes de dejar
     * la boleta en cola. No bloquea el cobro: el dinero ya está confirmado
     * cuando esto corre (ver `BoletasController::processCheckout`).
     */
    'timeout' => (int) env('FACTURACION_TIMEOUT', 8),

    /*
     * Y los que se espera a que baje un PDF, que es otra cosa.
     *
     * Los 8 s de arriba protegen la CAJA: si la API tarda, la boleta se queda
     * en cola y el cajero sigue atendiendo. Descargar un comprobante no tiene
     * esa urgencia —nadie tiene una transacción abierta y alguien acaba de
     * pulsar el botón a propósito—, y con 8 s no llegaba: MEDIDO el 2026-08-21,
     * un ticket-80 de 52 KB se corta con
     * `cURL error 28 ... with 630 out of 52747 bytes received`. La API lo sirve
     * despacio, no falla.
     */
    'timeout_pdf' => (int) env('FACTURACION_TIMEOUT_PDF', 30),

    /*
     * Reintentos DENTRO de una misma llamada, solo para fallos de red o 5xx.
     * Un 422 es un error de datos: reintentarlo es perder el tiempo y gastar
     * cuota del plan.
     */
    'reintentos' => (int) env('FACTURACION_REINTENTOS', 1),

    /* Formato del PDF que se le da al cliente. La impresora es de 80 mm. */
    'formato_pdf' => env('FACTURACION_FORMATO_PDF', 'ticket-80'),

    /*
     * Cuántas veces se reintenta una boleta que quedó pendiente antes de darla
     * por perdida y exigir intervención manual.
     */
    'max_intentos' => (int) env('FACTURACION_MAX_INTENTOS', 8),

    /*
     * Nombre con el que se identifica al cliente cuando no hay DNI. SUNAT lo
     * admite hasta S/ 700; por encima exige documento.
     */
    'cliente_generico' => [
        'tipo_doc'     => '0',
        'num_doc'      => '-',
        'razon_social' => 'CLIENTES VARIOS',
    ],

];
