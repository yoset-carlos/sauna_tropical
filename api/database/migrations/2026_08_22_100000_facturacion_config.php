<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * La conexión con la API de facturación, editable desde Administración.
 *
 * Hasta ahora esto vivía solo en `api/.env`, así que poner unas credenciales
 * nuevas era un despliegue y no una tarea de administración. Peor: el
 * `api_secret` de la API **se muestra una sola vez** y no se puede recuperar
 * (ver `23-Credenciales.md` de su documentación), de modo que perderlo en ese
 * trasiego obliga a regenerarlo e invalidar el anterior.
 *
 * ── UNA SOLA FILA ────────────────────────────────────────────────────────────
 *
 * `id` es siempre 1. No es una tabla de ajustes genérica como `configuracion`:
 * esos valores los devuelve `GET /admin/config` con un `SELECT *`, y aquí hay un
 * secreto que NO puede salir del servidor. Tabla aparte, endpoint aparte que
 * jamás lo devuelve.
 *
 * ── NULL SIGNIFICA «LO QUE DIGA EL .env» ─────────────────────────────────────
 *
 * Toda columna vacía cae al valor de `config/facturacion.php`, que sigue
 * leyendo el entorno. Así esta migración no cambia el comportamiento de nada
 * hasta que alguien guarde algo, y vaciar la fila devuelve el sistema al `.env`
 * sin reiniciar.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('facturacion_config')) {
            return;
        }

        /*
         * SQL crudo y no `Schema::create()` por coherencia con el resto del
         * esquema, que viene de un volcado del legacy: el constructor de Laravel
         * elige tipos y colaciones propios y aquí interesa que la tabla se
         * parezca a sus vecinas.
         */
        DB::statement("
            CREATE TABLE facturacion_config (
                id TINYINT UNSIGNED NOT NULL PRIMARY KEY COMMENT 'siempre 1: fila única',
                url VARCHAR(255) NULL,
                api_key VARCHAR(255) NULL COMMENT 'identificador público del tenant',
                api_secret_cifrado TEXT NULL COMMENT 'Crypt::encryptString. NUNCA se devuelve al navegador',
                serie VARCHAR(4) NULL,
                formato_pdf VARCHAR(20) NULL,
                habilitado TINYINT(1) NULL COMMENT 'NULL = lo que diga FACTURACION_HABILITADO',
                timeout SMALLINT UNSIGNED NULL,
                timeout_pdf SMALLINT UNSIGNED NULL,
                probado_at DATETIME NULL COMMENT 'última prueba de conexión correcta',
                probado_ruc VARCHAR(11) NULL,
                probado_razon_social VARCHAR(255) NULL,
                probado_entorno VARCHAR(20) NULL,
                actualizado_por INT NULL,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
        ");

        // La fila nace vacía: todo a NULL es «manda el .env», que es exactamente
        // el estado de hoy. Existe para que guardar sea siempre un UPDATE.
        DB::statement('INSERT INTO facturacion_config (id) VALUES (1)');
    }

    public function down(): void
    {
        DB::statement('DROP TABLE IF EXISTS facturacion_config');
    }
};
