<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;

/**
 * Único modelo Eloquent de la fase A2: lo exige el UserProvider del guard.
 *
 * El resto de dominios se portan con SQL crudo (ver `App\Support\Db`), así que no
 * hay más modelos hasta que se refactorice algún dominio con los tests en verde.
 *
 * Anti-convenciones de esta tabla frente a lo que Eloquent espera:
 *   - la contraseña vive en `password_hash`, no en `password`;
 *   - el pivote `usuario_roles` tiene id propio, `rol_id` (no `role_id`) y
 *     `asignado_por`, y carece de `updated_at`.
 */
class Usuario extends Authenticatable
{
    protected $table = 'usuarios';

    /** Esta tabla sí tiene created_at y updated_at; la mayoría del esquema no. */
    public $timestamps = true;

    protected $guarded = [];

    protected $hidden = ['password_hash', 'pin_code', 'sesion_actual'];

    /**
     * Laravel busca `password` por defecto.
     *
     * Los hashes existentes vienen de `password_hash(PASSWORD_DEFAULT)`, que es
     * bcrypt, así que `Hash::check()` los valida sin necesidad de re-hashear a
     * nadie. Ojo: Laravel usa coste 12 por defecto y el legacy 10; `config/hashing.php`
     * lo fija en 10 para que los hashes nuevos sean indistinguibles de los viejos
     * mientras ambos sistemas convivan.
     */
    public function getAuthPassword(): string
    {
        return $this->password_hash;
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Rol::class, 'usuario_roles', 'usuario_id', 'rol_id')
            ->withPivot(['id', 'asignado_por', 'created_at']);
        // Sin ->withTimestamps(): el pivote no tiene updated_at.
    }
}
