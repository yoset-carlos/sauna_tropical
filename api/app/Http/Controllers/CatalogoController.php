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
 * Catálogos de solo lectura: categorías, recursos, roles y configuración.
 *
 * Agrupa endpoints que en el legacy estaban repartidos entre cuatro clases, sin
 * cambiar una coma del SQL. La correspondencia con el router legacy es:
 *
 *   GET /categorias              → ProductoController::getCategorias()   (no CategoriaController)
 *   GET /recursos                → RecursoController::index()
 *   GET /recursos/disponibilidad → RecursoController::getDisponibilidad()
 *   GET /admin/roles             → RoleController::index()
 *   GET /admin/config            → ConfigController::index()
 *
 * Ojo con la primera: el router apunta a `ProductoController`, aunque existe un
 * `CategoriaController::index()` con una consulta idéntica que NO se usa. Portar
 * el que sugiere el nombre de la clase, en vez del que dice el router, es un
 * error fácil de cometer y difícil de detectar.
 */
final class CatalogoController extends Controller
{
    /** GET /categorias */
    public function categorias(): JsonResponse
    {
        return Legacy::success(
            Db::all('SELECT * FROM categorias_producto WHERE activo = 1 ORDER BY nombre ASC')
        );
    }

    /** GET /recursos */
    public function recursos(): JsonResponse
    {
        return Legacy::success(
            Db::all('SELECT * FROM recursos WHERE activo = 1 AND reservable = 1 ORDER BY tipo, nombre')
        );
    }

    /** GET /recursos/disponibilidad */
    public function disponibilidad(Request $request): JsonResponse
    {
        $id = $request->query('id');
        $fecha = $request->query('fecha') ?? date('Y-m-d');

        if (!$id) {
            // El legacy responde 400 aquí, no 422: `Response::error(..., 400)`.
            return Legacy::error('ID de recurso requerido', 400);
        }

        $ocupacion = Db::all(
            'SELECT id, hora_inicio, hora_fin, estado
             FROM reservas
             WHERE recurso_id = ?
             AND fecha = ?
             AND estado NOT IN (\'CANCELADA\', \'NO_SHOW\')
             ORDER BY hora_inicio',
            [$id, $fecha]
        );

        return Legacy::success([
            // `recurso_id` sale tal cual de la query, sin castear: el legacy lo
            // devuelve como CADENA ("1", no 1) y el frontend lo recibe así.
            'recurso_id' => $id,
            'fecha'      => $fecha,
            'ocupacion'  => $ocupacion,
        ]);
    }

    /** GET /admin/roles */
    public function roles(): JsonResponse
    {
        return Legacy::success(
            Db::all('SELECT id, nombre, descripcion FROM roles WHERE activo = 1')
        );
    }

    /** GET /admin/config */
    /**
     * GET /empresa — los datos del emisor que van impresos en el ticket.
     *
     * Existe para que el RUC deje de estar escrito a mano en
     * `TicketBoleta.tsx`. Había tres a la vez —el del componente, el de
     * `configuracion` y el del emisor de la API— y ninguno mandaba sobre los
     * otros. Ahora la tabla `configuracion` es la única fuente, editable desde
     * Administración, y es contra la que compara el panel de facturación.
     *
     * Sin rol, a diferencia de `/admin/config`: esto lo necesita cualquiera que
     * imprima una boleta, y son datos que van en el papel que se entrega al
     * cliente. No devuelve el resto de la tabla.
     */
    public function empresa(): JsonResponse
    {
        if (!auth('api')->id()) {
            throw ApiException::make('No autenticado', 401);
        }

        $filas = [];

        foreach (Db::all("
            SELECT codigo, valor FROM configuracion WHERE categoria = 'EMPRESA'
        ") as $fila) {
            $filas[(string) $fila['codigo']] = (string) $fila['valor'];
        }

        return Legacy::success([
            'nombre'    => $filas['EMPRESA_NOMBRE'] ?? '',
            'ruc'       => $filas['EMPRESA_RUC'] ?? '',
            'direccion' => $filas['EMPRESA_DIRECCION'] ?? '',
            'telefono'  => $filas['EMPRESA_TELEFONO'] ?? '',
        ]);
    }

    public function configuracion(): JsonResponse
    {
        return Legacy::success(
            Db::all('SELECT * FROM configuracion ORDER BY categoria, codigo')
        );
    }

    /**
     * POST /admin/config
     *
     * El cuerpo es un mapa {codigo: valor}, no una lista de objetos. Solo
     * actualiza filas existentes: un código desconocido no da error ni crea nada,
     * simplemente no afecta a ninguna fila.
     */
    public function actualizarConfiguracion(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);

        if (empty($input) || !is_array($input)) {
            throw ApiException::make('Datos inválidos', 422);
        }

        try {
            \Illuminate\Support\Facades\DB::transaction(function () use ($input) {
                foreach ($input as $codigo => $valor) {
                    Db::run('UPDATE configuracion SET valor = ? WHERE codigo = ?', [$valor, $codigo]);
                }
            }, 1);
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al actualizar configuración', 500, $e->getMessage());
        }

        return Legacy::success(['message' => 'Configuración actualizada']);
    }
}
