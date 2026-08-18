<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Support\FactilizaService;
use App\Support\Db;
use App\Support\Legacy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

final class ClientesController extends Controller
{
    /** GET /clientes/search */
    public function search(Request $request): JsonResponse
    {
        $q = $request->query('q') ?? '';

        // Sin término de búsqueda devuelve lista vacía, no un error.
        if ($q === '') {
            return Legacy::success([]);
        }

        $patron = "%$q%";

        return Legacy::success(Db::all(
            'SELECT id, dni, nombre_completo, telefono, es_academia, total_visitas
             FROM clientes
             WHERE dni LIKE ? OR nombre_completo LIKE ? OR telefono LIKE ?
             LIMIT 10',
            [$patron, $patron, $patron]
        ));
    }

    /** GET /clientes/buscar-dni */
    public function findByDni(Request $request): JsonResponse
    {
        $dni = $request->query('dni') ?? '';

        /*
         * DESVIACIÓN DELIBERADA: no se porta el volcado de depuración.
         *
         * El legacy escribe en cada llamada un `file_put_contents()` con la URI y
         * todo `$_GET` a la ruta ABSOLUTA `c:/xampp/htdocs/sistema_s/debug_log.txt`.
         * En el servidor de producción, que es Linux, esa ruta no existe: el
         * `file_put_contents` falla y, con `display_errors=1`, el aviso se imprime
         * DENTRO del cuerpo de la respuesta, invalidando su JSON.
         *
         * Es depuración olvidada que además vuelca datos a disco. Se elimina.
         */

        if ($dni === '') {
            throw ApiException::make('DNI es requerido', 422);
        }

        $cliente = Db::one('SELECT * FROM clientes WHERE dni = ?', [$dni]);

        if (!$cliente) {
            throw ApiException::make('Cliente no encontrado', 404);
        }

        return Legacy::success($cliente);
    }

    /** GET /clientes/consultar-dni — consulta a la API externa de Factiliza. */
    public function consultarDni(Request $request, FactilizaService $factiliza): JsonResponse
    {
        $dni = $request->query('dni') ?? '';

        if ($dni === '') {
            throw ApiException::make('DNI es requerido', 422);
        }

        if (!preg_match('/^\d{8}$/', $dni)) {
            throw ApiException::make('DNI debe tener 8 dígitos', 422);
        }

        $datos = $factiliza->consultarDni($dni);

        if (!$datos) {
            throw ApiException::make('No se pudo consultar el DNI. Verifique el número o intente más tarde.', 404);
        }

        // La API a veces devuelve el nombre partido en tres campos y a veces
        // entero; el legacy lo recompone en ese orden concreto.
        $nombreCompleto = $datos['nombre_completo'] ?? '';
        if (empty($nombreCompleto) && isset($datos['apellido_paterno'], $datos['nombres'])) {
            $nombreCompleto = trim(
                ($datos['apellido_paterno'] ?? '') . ' '
                . ($datos['apellido_materno'] ?? '') . ' '
                . ($datos['nombres'] ?? '')
            );
        }

        return Legacy::success([
            'dni'              => $datos['numero'] ?? $dni,
            'nombre_completo'  => $nombreCompleto,
            'nombres'          => $datos['nombres'] ?? '',
            'apellido_paterno' => $datos['apellido_paterno'] ?? '',
            'apellido_materno' => $datos['apellido_materno'] ?? '',
            'direccion'        => $datos['direccion_completa'] ?? $datos['direccion'] ?? '',
            'departamento'     => $datos['departamento'] ?? '',
            'provincia'        => $datos['provincia'] ?? '',
            'distrito'         => $datos['distrito'] ?? '',
            'ubigeo'           => $datos['ubigeo'] ?? null,
        ]);
    }

    /** POST /clientes */
    public function store(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true) ?: [];

        if (empty($input['nombre_completo'])) {
            throw ApiException::make('El nombre completo es requerido', 422);
        }

        try {
            // UPSERT: `dni` es UNIQUE y el frontend reenvía clientes existentes.
            // `id = LAST_INSERT_ID(id)` es el truco que hace que lastInsertId()
            // devuelva el id de la fila EXISTENTE cuando la sentencia actualiza
            // en vez de insertar. Sin eso, un cliente repetido devolvería 0.
            Db::insert(
                'INSERT INTO clientes (dni, nombre_completo, telefono, email, direccion, es_academia)
                 VALUES (?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                 nombre_completo = VALUES(nombre_completo),
                 telefono = VALUES(telefono),
                 email = VALUES(email),
                 direccion = VALUES(direccion),
                 es_academia = VALUES(es_academia),
                 id = LAST_INSERT_ID(id)',
                [
                    $input['dni'] ?? null,
                    $input['nombre_completo'],
                    $input['telefono'] ?? null,
                    $input['email'] ?? null,
                    $input['direccion'] ?? null,
                    // Sin `??`: el legacy accede directo y emite un aviso cuando
                    // falta la clave. Laravel no imprime avisos, así que aquí se
                    // usa `?? null`, que produce el MISMO valor (0) sin el ruido.
                    // Es la desviación aprobada de HALLAZGOS.md §1.
                    ($input['es_academia'] ?? null) ? 1 : 0,
                ]
            );

            $id = \Illuminate\Support\Facades\DB::getPdo()->lastInsertId();

            // Se relee para devolver la fila tal y como quedó en la base.
            $cliente = Db::one('SELECT * FROM clientes WHERE id = ?', [$id]);

            return Legacy::success($cliente, 201);
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al guardar cliente', 500, $e->getMessage());
        }
    }
}
