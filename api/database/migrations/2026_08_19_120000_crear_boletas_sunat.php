<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * `boletas_sunat`: el estado de cada boleta interna frente a SUNAT.
 *
 * ── Por qué una tabla nueva y no columnas en `boletas` ────────────────────
 *
 * El harness de contrato compara el contenido de `boletas` en veinte casos.
 * Columnas nuevas que solo escribe Laravel —el legacy no sabe de facturación
 * electrónica— producirían una diferencia en cada uno de esos casos, y habría
 * que declararlas una por una como desviación. Una tabla que ningún caso lista
 * en `tables` sencillamente no se compara.
 *
 * Además `boletas` ya arrastra suficiente: cinco columnas de importe de las que
 * tres están a cero en las 1.654 filas, y un enum que el código puede violar.
 *
 * ── Una fila por boleta, y el UNIQUE es el seguro ─────────────────────────
 *
 * `uk_boleta` es lo que impide emitir dos veces la misma venta. El segundo
 * INSERT falla en la base, no en una comprobación que se pueda olvidar.
 *
 * ── `referencia` ──────────────────────────────────────────────────────────
 *
 * Viaja a la API en el campo `observacion` como `SAUNA-{boleta_id}`. Sirve para
 * el caso feo: la petición expira, no sabemos si la boleta llegó a crearse allí,
 * y antes de reintentar hay que preguntar «¿ya existe una con esta marca?». Sin
 * ella, un timeout con la boleta ya creada al otro lado produce un duplicado
 * ante SUNAT, que es caro de deshacer.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
            CREATE TABLE `boletas_sunat` (
              `id` int(11) NOT NULL AUTO_INCREMENT,
              `boleta_id` int(11) NOT NULL,
              `estado` enum(
                  'PENDIENTE',
                  'EMITIDA',
                  'ACEPTADA',
                  'RECHAZADA',
                  'ANULACION_EN_PROCESO',
                  'ANULADA',
                  'REQUIERE_NOTA_CREDITO',
                  'AGOTADA'
              ) NOT NULL DEFAULT 'PENDIENTE',

              -- Identidad del documento en la API de facturación.
              `documento_id` int(11) DEFAULT NULL,
              `serie` varchar(4) DEFAULT NULL,
              `correlativo` varchar(20) DEFAULT NULL,
              `numero_completo` varchar(30) DEFAULT NULL,

              -- Lo declarado a SUNAT. Puede diferir de `boletas.total` cuando la
              -- cuenta llevaba adelanto: la boleta electrónica cubre la venta
              -- entera, no solo el saldo que se cobró en el mostrador.
              `total_enviado` decimal(10,2) DEFAULT NULL,

              `referencia` varchar(40) NOT NULL,

              -- Respuesta cruda de la API / SUNAT.
              `sunat_status` varchar(30) DEFAULT NULL,
              `sunat_code` varchar(20) DEFAULT NULL,
              `sunat_description` varchar(500) DEFAULT NULL,

              -- El JSON enviado. Se guarda para reintentar sin recalcular
              -- —los precios de `tarifas` pueden haber cambiado entretanto— y
              -- para poder auditar qué se declaró exactamente.
              `payload` longtext DEFAULT NULL,

              `intentos` int(11) NOT NULL DEFAULT 0,
              `proximo_intento` datetime DEFAULT NULL,
              `ultimo_error` varchar(500) DEFAULT NULL,
              -- La petición expiró sin saber si el documento se creó al otro
              -- lado. Obliga a reconciliar antes del siguiente intento.
              `ambiguo` tinyint(1) NOT NULL DEFAULT 0,

              `emitida_at` datetime DEFAULT NULL,
              `anulacion_resumen_id` int(11) DEFAULT NULL,
              `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
              `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),

              PRIMARY KEY (`id`),
              UNIQUE KEY `uk_boleta` (`boleta_id`),
              KEY `idx_cola` (`estado`,`proximo_intento`),
              KEY `idx_referencia` (`referencia`),
              CONSTRAINT `fk_boletas_sunat_boleta`
                FOREIGN KEY (`boleta_id`) REFERENCES `boletas` (`id`) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        SQL);
    }

    public function down(): void
    {
        DB::statement('DROP TABLE IF EXISTS `boletas_sunat`');
    }
};
