<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Rol del sistema. Solo tiene `created_at`, como buena parte del esquema.
 */
class Rol extends Model
{
    protected $table = 'roles';

    protected $guarded = [];

    /** La tabla no tiene columna updated_at: sin esto, todo INSERT fallaría. */
    public const UPDATED_AT = null;
}
