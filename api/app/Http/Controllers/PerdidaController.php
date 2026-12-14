<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Support\Db;
use App\Support\Actor;
use App\Support\Legacy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

/**
 * Registro de mermas y pérdidas de inventario.
 */
final class PerdidaController extends Controller
{
    /** GET /perdidas */
    public function index(): JsonResponse
    {
        // JOIN, no LEFT JOIN: una pérdida cuyo producto o responsable se hubiera
        // borrado desaparecería del listado. Se conserva el comportamiento.
        return Legacy::success(Db::all("
            SELECT p.id, p.cantidad, p.motivo, p.created_at,
                   prod.nombre as producto,
                   u.nombre_completo as responsable
            FROM perdidas p
            JOIN productos prod ON p.producto_id = prod.id
            JOIN usuarios u ON p.responsable_id = u.id
            ORDER BY p.created_at DESC
        "));
    }

    /** POST /perdidas */
    public function store(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true) ?: [];

        // `usuario_id` es obligatorio aquí, a diferencia del resto del sistema,
        // que cae al usuario 1 por defecto. Por eso no se usa Actor::id().
        if (empty($input['producto_id']) || empty($input['cantidad'])
            || empty($input['motivo'])) {
            throw ApiException::make('Faltan datos requeridos', 422);
        }

        $cantidad = filter_var($input['cantidad'], FILTER_VALIDATE_INT);
        $productoId = filter_var($input['producto_id'], FILTER_VALIDATE_INT);
        if (is_bool($input['cantidad']) || is_bool($input['producto_id']) || $cantidad === false || $cantidad < 1 || $cantidad > 10000 || $productoId === false || $productoId < 1) throw ApiException::make('Producto o cantidad inválidos', 422);
        if (!is_string($input['motivo']) || trim($input['motivo']) === '' || mb_strlen($input['motivo']) > 255) throw ApiException::make('Motivo inválido',422);
        $responsable = Actor::autenticado();
        try {
            \Illuminate\Support\Facades\DB::transaction(function () use ($input, $cantidad, $productoId, $responsable) {
                $producto = Db::one('SELECT stock, controla_stock FROM productos WHERE id = ? FOR UPDATE', [$productoId]);
                if (!$producto || !(bool) $producto['controla_stock']) {
                    throw ApiException::make('El producto no tiene control de stock', 422);
                }

                if ((int)$producto['stock'] < $cantidad) throw ApiException::make('Stock insuficiente para registrar la pérdida', 422);
                Db::insert(
                    'INSERT INTO perdidas (producto_id, cantidad, motivo, responsable_id) VALUES (?, ?, ?, ?)',
                    [$productoId, $cantidad, $input['motivo'], $responsable]
                );

                // Descuenta sin bloquear la fila ni comprobar que quede en positivo:
                // es otra de las cuatro reglas de stock del sistema (landmine D-4).
                Db::run(
                    'UPDATE productos SET stock = stock - ? WHERE id = ?',
                    [$cantidad, $productoId]
                );
            }, 1);
        } catch (ApiException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error registrando pérdida', 500, $e->getMessage());
        }

        // El mensaje va DENTRO de `data`, no como mensaje del sobre.
        return Legacy::success(['message' => 'Pérdida registrada']);
    }
}
