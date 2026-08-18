<?php

declare(strict_types=1);

namespace App\Support;

/*
 * NO importar aquí `Illuminate\Support\Facades\DB`.
 *
 * PHP trata los nombres de clase como insensibles a mayúsculas, así que ese
 * `use` metería el nombre `DB` en este espacio de nombres y chocaría con la
 * clase `Db` de abajo: «Cannot declare class App\Support\Db because the name is
 * already in use», un error fatal que solo aparece al cargar la clase.
 * Por eso la fachada se referencia con su nombre completo.
 */

/**
 * Fachada de acceso a datos para el port mecánico de los controladores legacy.
 *
 * La estrategia de migración es portar el SQL TAL CUAL en un primer paso, no
 * traducirlo a Eloquent. No es pereza: hay tres comportamientos que dependen del
 * driver PDO y que Eloquent cambiaría en silencio.
 *
 *   1. `getBoletaDetail()` hace `SELECT b.*, …, i.*` con JOIN. PDO colapsa las
 *      columnas homónimas quedándose con la ÚLTIMA, así que `i.*` pisa a `b.*`
 *      (id, total, descuento, created_at, metodo_pago, monto_*). El ticket
 *      impreso depende de eso. Un `select()` explícito cambiaría el payload.
 *   2. `ingresos.total`, `ingresos.total_personas` y `consumos.total` son
 *      columnas GENERATED STORED. Un `$model->save()` las incluiría en el UPDATE
 *      y MySQL respondería error 3105.
 *   3. MariaDB devuelve DECIMAL como string vía PDO, y el legacy lo emite tal
 *      cual (`"total":"123.45"`). Un cast de Eloquent lo convertiría en número y
 *      el frontend, que en unos sitios hace parseFloat y en otros concatena,
 *      renderizaría distinto.
 *
 * Los atributos PDO de Laravel ya coinciden con los de `Utils\Database`
 * (ERRMODE_EXCEPTION, EMULATE_PREPARES=false, STRINGIFY_FETCHES=false). La única
 * diferencia es el modo de fetch —objeto en vez de array—, que el cast a `(array)`
 * neutraliza sin alterar la semántica de colisión de columnas.
 */
final class Db
{
    /** @return array<int, array<string, mixed>> */
    public static function all(string $sql, array $bindings = []): array
    {
        return array_map(
            static fn (object $fila): array => (array) $fila,
            \Illuminate\Support\Facades\DB::select($sql, $bindings)
        );
    }

    /** @return array<string, mixed>|null */
    public static function one(string $sql, array $bindings = []): ?array
    {
        $fila = \Illuminate\Support\Facades\DB::selectOne($sql, $bindings);

        return $fila === null ? null : (array) $fila;
    }

    /**
     * Primera columna de la primera fila.
     *
     * Devuelve `false` cuando no hay filas, igual que `PDOStatement::fetchColumn()`,
     * porque el código legacy portado compara contra ese valor.
     */
    public static function col(string $sql, array $bindings = []): mixed
    {
        $fila = self::one($sql, $bindings);

        return $fila === null ? false : array_values($fila)[0];
    }

    /** Filas afectadas por un UPDATE/DELETE. */
    public static function run(string $sql, array $bindings = []): int
    {
        return \Illuminate\Support\Facades\DB::affectingStatement($sql, $bindings);
    }

    /** Ejecuta un INSERT y devuelve el id generado, como `lastInsertId()`. */
    public static function insert(string $sql, array $bindings = []): string
    {
        \Illuminate\Support\Facades\DB::insert($sql, $bindings);

        return (string) \Illuminate\Support\Facades\DB::getPdo()->lastInsertId();
    }

    /**
     * Mensaje de error tal y como lo habría emitido PDO, no Laravel.
     *
     * Varios controladores devuelven `$e->getMessage()` al cliente dentro de
     * `error.details`. El legacy pasaba ahí el mensaje crudo del driver; Laravel
     * envuelve las PDOException en QueryException y le añade
     * « (Connection: mysql, SQL: insert into …) », que además filtra la consulta
     * completa al cliente. Desenvolverlo mantiene el contrato y no empeora la
     * fuga de información.
     */
    public static function mensajeDriver(\Throwable $e): string
    {
        if ($e instanceof \Illuminate\Database\QueryException && $e->getPrevious() !== null) {
            return $e->getPrevious()->getMessage();
        }

        return $e->getMessage();
    }

    /**
     * `lastInsertId()` en el momento en que se llama.
     *
     * `insert()` captura el id inmediatamente, que es lo que casi siempre se
     * quiere. Pero MySQL resetea `mysql_insert_id()` a 0 en cuanto la conexión
     * ejecuta cualquier sentencia que no genere un AUTO_INCREMENT, y hay código
     * legacy que lee el id TARDE, después de otras consultas. `storeTarifa()` es
     * el ejemplo: llama a `syncIngresosColumns()` antes de responder, y por eso
     * devuelve `"id":"0"` en todas y cada una de las altas de tarifa.
     *
     * Existe para poder reproducir esa clase de defecto en el sitio exacto.
     */
    public static function ultimoId(): string
    {
        return (string) \Illuminate\Support\Facades\DB::getPdo()->lastInsertId();
    }

    /**
     * Código de error del driver MySQL (`errorInfo[1]`), o null si no lo hay.
     *
     * Lo usa el reintento del correlativo de ingresos, que solo debe reaccionar
     * ante un 1062 (clave duplicada) y propagar cualquier otro fallo. Mira
     * también la excepción previa porque Laravel envuelve las PDOException.
     */
    public static function codigoDriver(\Throwable $e): ?int
    {
        foreach ([$e, $e->getPrevious()] as $candidato) {
            if ($candidato instanceof \PDOException && isset($candidato->errorInfo[1])) {
                return (int) $candidato->errorInfo[1];
            }
        }

        return null;
    }

    /**
     * Sentencias sin parámetros: DDL y similares.
     *
     * OJO: en MySQL el DDL provoca un commit implícito. Nunca dentro de
     * `DB::transaction()`. Lo usa `syncIngresosColumns()`, que altera la tabla
     * `ingresos` en caliente cada vez que se crea o edita una tarifa.
     */
    public static function ddl(string $sql): void
    {
        \Illuminate\Support\Facades\DB::statement($sql);
    }
}
