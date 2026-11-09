<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('productos', 'controla_stock')) {
            DB::statement('ALTER TABLE productos ADD controla_stock TINYINT(1) NOT NULL DEFAULT 1 AFTER stock_minimo');
        }

        // Conserva el comportamiento del formulario anterior al activar la migración.
        DB::statement("UPDATE productos SET controla_stock = CASE
            WHEN tipo IN ('SERVICIO', 'ALQUILER') OR categoria_id IN (3, 4, 5, 13) THEN 0
            ELSE 1
        END");
    }

    public function down(): void
    {
        if (Schema::hasColumn('productos', 'controla_stock')) {
            DB::statement('ALTER TABLE productos DROP COLUMN controla_stock');
        }
    }
};
