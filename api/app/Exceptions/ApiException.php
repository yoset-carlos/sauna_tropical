<?php

declare(strict_types=1);

namespace App\Exceptions;

use RuntimeException;

/**
 * Error de negocio que se traduce al sobre de respuesta legacy.
 *
 * Existe por una razón concreta y crítica. En el legacy, `Response::error()`
 * termina con `exit`, incluso dentro de una transacción abierta: la conexión se
 * cierra y MySQL hace ROLLBACK implícito. Al portar a Laravel, escribir
 * `return Legacy::error(...)` dentro de un closure de `DB::transaction()` hace que
 * el closure retorne con normalidad y la transacción **haga COMMIT**. Los datos
 * a medias se guardarían, y la respuesta al cliente sería idéntica: un fallo
 * silencioso, en el checkout, con dinero de por medio.
 *
 * Por eso todo camino de error sale lanzando esto. `tools/contract/lint_tx.php`
 * verifica que no se cuele ningún `return` de respuesta dentro de transacciones.
 */
class ApiException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly int $status = 400,
        public readonly mixed $details = null,
    ) {
        parent::__construct($message);
    }

    /** Azúcar para que el port sea mecánico: Response::error('X', 422) → throw ApiException::make('X', 422). */
    public static function make(string $message, int $status = 400, mixed $details = null): self
    {
        return new self($message, $status, $details);
    }
}
