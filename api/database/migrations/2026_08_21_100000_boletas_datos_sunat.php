<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Facturación electrónica: columnas de seguimiento en `boletas`.
 *
 * ADITIVA a propósito. No se toca ni una columna existente: el checkout, el
 * arqueo y los cuatro endpoints de corrección siguen leyendo y escribiendo lo
 * mismo que antes. Todo lo que sabe este sistema de la boleta electrónica cabe
 * en estas columnas, y con todas a NULL el comportamiento es el de siempre.
 *
 * `sunat_estado` a NULL significa «esta boleta es anterior a la facturación
 * electrónica, o se emitió con el interruptor apagado». El barrido de pendientes
 * NO las mira: solo recoge 'pendiente' y 'error'. Así activar el módulo no
 * dispara 1.665 emisiones retroactivas.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('boletas', 'sunat_estado')) {
            return;
        }

        /*
         * SQL crudo y no `Schema::table()` por la misma razón que el baseline:
         * `boletas` lleva un CHECK de JSON sobre `detalle_perdidas` y el
         * constructor de esquemas de Laravel no siempre lo conserva al
         * reescribir la tabla. Un ALTER ... ADD COLUMN no la reescribe.
         */
        DB::statement("
            ALTER TABLE boletas
                ADD COLUMN sunat_id INT NULL COMMENT 'id del comprobante en la API de facturación',
                ADD COLUMN sunat_serie VARCHAR(4) NULL,
                ADD COLUMN sunat_correlativo VARCHAR(20) NULL,
                ADD COLUMN sunat_numero VARCHAR(40) NULL COMMENT 'numero_completo devuelto por la API',
                ADD COLUMN sunat_estado VARCHAR(30) NULL COMMENT 'pendiente|enviando|enviado|aceptado|rechazado|anulado|error',
                ADD COLUMN sunat_mensaje TEXT NULL,
                ADD COLUMN sunat_hash VARCHAR(200) NULL,
                ADD COLUMN sunat_intentos SMALLINT NOT NULL DEFAULT 0,
                ADD COLUMN sunat_ultimo_intento_at DATETIME NULL,
                ADD COLUMN sunat_emitida_at DATETIME NULL
        ");

        /*
         * El barrido de pendientes filtra por estado y ordena por id. Sin índice
         * recorrería las 1.665 boletas —y las que vengan— en cada pasada del cron.
         */
        DB::statement('CREATE INDEX idx_sunat_estado ON boletas (sunat_estado)');
    }

    public function down(): void
    {
        if (!Schema::hasColumn('boletas', 'sunat_estado')) {
            return;
        }

        DB::statement('DROP INDEX idx_sunat_estado ON boletas');
        DB::statement('
            ALTER TABLE boletas
                DROP COLUMN sunat_id,
                DROP COLUMN sunat_serie,
                DROP COLUMN sunat_correlativo,
                DROP COLUMN sunat_numero,
                DROP COLUMN sunat_estado,
                DROP COLUMN sunat_mensaje,
                DROP COLUMN sunat_hash,
                DROP COLUMN sunat_intentos,
                DROP COLUMN sunat_ultimo_intento_at,
                DROP COLUMN sunat_emitida_at
        ');
    }
};
