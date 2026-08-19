<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Esquema baseline: el DDL real de producción, tal cual.
 *
 * Se genera con `mysqldump --no-data` de la base VIVA, nunca desde un dump
 * guardado. Los que había en la raíz del repositorio estaban desfasados —enums
 * con menos valores, columnas ya nullables, y una vista `v_cuentas_activas` que
 * en la base real no existe— y se borraron por eso. Regenerarlo:
 *
 *   mysqldump --no-data --routines --events --skip-dump-date \
 *             --skip-add-drop-table --default-character-set=utf8mb4 \
 *             sauna_tropical > database/schema/baseline.sql
 *
 * No se traduce a la sintaxis de Schema a propósito. Las tres columnas GENERATED
 * llevan expresiones con nombres corruptos (`cantidad_se_ores`, `cantidad_adolecentes`)
 * y cualquier reescritura que las altere rompe `total` y `total_personas` en
 * silencio. El objetivo no es tener migraciones bonitas: es que local ≡ producción.
 *
 * EN PRODUCCIÓN NO SE EJECUTA NUNCA. Se marca como aplicada a mano:
 *
 *   INSERT INTO migrations (migration, batch)
 *   VALUES ('0001_01_01_000000_baseline_schema', 1);
 */
return new class extends Migration
{
    public function up(): void
    {
        $ruta = database_path('schema/baseline.sql');

        if (!is_file($ruta)) {
            throw new RuntimeException("No existe el baseline: $ruta");
        }

        $sql = file_get_contents($ruta);

        // Salvaguarda: si el baseline perdiera las columnas GENERATED, el esquema
        // resultante parecería correcto pero `ingresos.total` dejaría de calcularse
        // y los totales saldrían a cero sin ningún error.
        $generadas = substr_count($sql, 'GENERATED ALWAYS AS');
        if ($generadas !== 3) {
            throw new RuntimeException(
                "El baseline debe tener 3 columnas GENERATED (consumos.total, "
                . "ingresos.total, ingresos.total_personas) y tiene $generadas."
            );
        }

        DB::unprepared($sql);
    }

    public function down(): void
    {
        throw new RuntimeException(
            'El baseline no es reversible: recrea el esquema entero de producción.'
        );
    }
};
