<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Support\Db;
use App\Support\Legacy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

/**
 * Administración de usuarios y sus roles.
 *
 * Sobre las contraseñas: se usa `password_hash(PASSWORD_DEFAULT)` de PHP, no el
 * `Hash` de Laravel. En PHP 8 equivale a bcrypt con coste 10, exactamente lo que
 * genera el legacy, así que los hash nuevos son indistinguibles de los viejos.
 * El harness compara el prefijo `$2y$10$` del hash —enmascarando solo el
 * digest, que lleva sal aleatoria—, de modo que si alguien pasara al `Hash` de
 * Laravel con su coste 12 por defecto, saltaría como diferencia.
 */
final class UserController extends Controller
{
    /** GET /admin/users */
    public function index(): JsonResponse
    {
        // Dos rarezas que se conservan tal cual:
        //  1. `roles` aparece DOS VECES en el SELECT; al montar la fila la
        //     segunda pisa a la primera y el resultado tiene una sola clave.
        //  2. El GROUP BY viola ONLY_FULL_GROUP_BY, igual que el de asistencia.
        //     Funciona porque `modes` replica el sql_mode de producción.
        return Legacy::success(Db::all("
            SELECT u.id, u.username, u.nombre_completo, u.activo, u.created_at, u.foto_perfil, u.disponible,
                   GROUP_CONCAT(r.nombre SEPARATOR ', ') as roles,
                   GROUP_CONCAT(r.nombre SEPARATOR ', ') as roles,
                   GROUP_CONCAT(r.id) as role_ids
            FROM usuarios u
            LEFT JOIN usuario_roles ur ON u.id = ur.usuario_id
            LEFT JOIN roles r ON ur.rol_id = r.id
            GROUP BY u.id
        "));
    }

    /** POST /admin/users */
    public function store(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true) ?: [];

        // `roles` es un ARRAY de ids, no un `rol_id` suelto.
        if (empty($input['username']) || empty($input['password'])
            || empty($input['nombre_completo']) || empty($input['roles'])) {
            throw ApiException::make('Faltan datos requeridos', 422);
        }

        try {
            $userId = \Illuminate\Support\Facades\DB::transaction(function () use ($input) {
                if (Db::one('SELECT id FROM usuarios WHERE username = ?', [$input['username']])) {
                    throw new \RuntimeException('El nombre de usuario ya existe');
                }

                $id = Db::insert("
                    INSERT INTO usuarios (username, password_hash, nombre_completo, pin_code, foto_perfil, activo)
                    VALUES (?, ?, ?, ?, ?, 1)
                ", [
                    $input['username'],
                    password_hash($input['password'], PASSWORD_DEFAULT),
                    $input['nombre_completo'],
                    !empty($input['pin_code']) ? password_hash($input['pin_code'], PASSWORD_DEFAULT) : null,
                    $input['foto_perfil'] ?? null,
                ]);

                foreach ($input['roles'] as $rolId) {
                    Db::insert('INSERT INTO usuario_roles (usuario_id, rol_id) VALUES (?, ?)', [$id, $rolId]);
                }

                return $id;
            }, 1);
        } catch (Throwable $e) {
            report($e);
            // Incluido el duplicado de username: el legacy lo devuelve como 500.
            throw ApiException::make('Error creando usuario', 500, $e->getMessage());
        }

        return Legacy::success(['id' => $userId], 201);
    }

    /** POST /admin/users/update?id=N */
    public function update(Request $request): JsonResponse
    {
        $id = $request->query('id');
        if (!$id) {
            throw ApiException::make('ID requerido', 422);
        }

        $input = json_decode($request->getContent(), true) ?: [];

        try {
            \Illuminate\Support\Facades\DB::transaction(function () use ($input, $id) {
                // La contraseña y el PIN solo se tocan si vienen con contenido:
                // así una edición de nombre no borra las credenciales.
                $campos = ['nombre_completo = ?', 'foto_perfil = ?'];
                $params = [$input['nombre_completo'] ?? null, $input['foto_perfil'] ?? null];

                if (!empty($input['password'])) {
                    $campos[] = 'password_hash = ?';
                    $params[] = password_hash($input['password'], PASSWORD_DEFAULT);
                }
                if (!empty($input['pin_code'])) {
                    $campos[] = 'pin_code = ?';
                    $params[] = password_hash($input['pin_code'], PASSWORD_DEFAULT);
                }

                $params[] = $id;
                Db::run('UPDATE usuarios SET ' . implode(', ', $campos) . ' WHERE id = ?', $params);

                // Los roles se reemplazan por completo, no se fusionan.
                if (isset($input['roles']) && is_array($input['roles'])) {
                    Db::run('DELETE FROM usuario_roles WHERE usuario_id = ?', [$id]);
                    foreach ($input['roles'] as $rolId) {
                        Db::insert('INSERT INTO usuario_roles (usuario_id, rol_id) VALUES (?, ?)', [$id, $rolId]);
                    }
                }
            }, 1);
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error actualizando usuario', 500, $e->getMessage());
        }

        return Legacy::success(['message' => 'Usuario actualizado']);
    }

    /** POST /admin/users/toggle?id=N */
    public function toggleActivo(Request $request): JsonResponse
    {
        $id = $request->query('id');
        if (!$id) {
            throw ApiException::make('ID requerido', 422);
        }

        // Sin transacción y sin comprobar existencia, igual que el legacy:
        // con un id inexistente responde éxito sin haber cambiado nada.
        Db::run('UPDATE usuarios SET activo = NOT activo WHERE id = ?', [$id]);

        return Legacy::success(['message' => 'Estado cambiado']);
    }
}
