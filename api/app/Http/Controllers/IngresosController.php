<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Support\Actor;
use App\Support\Db;
use App\Support\Legacy;
use App\Support\TarifaColumnas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

/**
 * Tarifas y cuentas de ingreso. El dominio de mayor riesgo de la migración.
 *
 * Tres cosas que hay que tener presentes antes de tocar nada:
 *
 * 1. **DDL en caliente.** Crear o editar una tarifa altera la tabla `ingresos`
 *    en producción: añade columnas y reescribe la expresión GENERATED de
 *    `total_personas`. Vive en `TarifaColumnas::sincronizar()` y nunca puede
 *    ejecutarse dentro de una transacción (el DDL hace commit implícito).
 *
 * 2. **Columnas GENERATED.** `ingresos.total` y `ingresos.total_personas` no
 *    aceptan escritura: incluirlas en un INSERT o UPDATE da error 3105.
 *
 * 3. **[D-0] El correlativo.** `ING-AAAA-NNNNN` se deriva de MAX, no de COUNT.
 *    Es el único defecto que se corrigió durante la migración, con aprobación
 *    explícita: con `COUNT(*)+1`, borrar un ingreso que no fuera el último
 *    bloqueaba TODAS las aperturas de cuenta con un 1062. El detalle está en
 *    `siguienteCodigoIngreso()`.
 */
final class IngresosController extends Controller
{
    // ─────────────────────────────── Tarifas ────────────────────────────────

    /** GET /tarifas */
    public function getTarifas(): JsonResponse
    {
        return Legacy::success(Db::all('SELECT * FROM tarifas WHERE activo = 1'));
    }

    /** POST /tarifas */
    public function storeTarifa(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);

        if (empty($input['categoria']) || !isset($input['precio'])) {
            throw ApiException::make('Categoría y precio son obligatorios', 422);
        }

        try {
            Db::insert('
                INSERT INTO tarifas (categoria, descripcion, precio, edad_minima, edad_maxima, activo)
                VALUES (?, ?, ?, ?, ?, 1)
            ', [
                trim((string) $input['categoria']),
                $input['descripcion'] ?? null,
                (float) $input['precio'],
                isset($input['edad_minima']) && $input['edad_minima'] !== '' ? (int) $input['edad_minima'] : null,
                isset($input['edad_maxima']) && $input['edad_maxima'] !== '' ? (int) $input['edad_maxima'] : null,
            ]);

            // Fuera de cualquier transacción, siempre.
            TarifaColumnas::sincronizar();

            /*
             * El `id` que devuelve este endpoint es SIEMPRE "0", y hay que
             * conservarlo.
             *
             * El legacy lee `lastInsertId()` aquí, después de `sincronizar()`, y
             * MySQL ya ha reseteado `mysql_insert_id()` a cero: basta con que la
             * conexión ejecute una sentencia que no genere AUTO_INCREMENT —el
             * `SELECT categoria FROM tarifas` de sincronizar, sin ir más lejos—
             * para perderlo. Ocurre incluso cuando no hay ningún ALTER.
             *
             * Capturar el id justo tras el INSERT devolvería el valor correcto y
             * ROMPERÍA el contrato, así que se lee tarde, igual que el original.
             */
            return Legacy::success(['message' => 'Tarifa creada correctamente', 'id' => Db::ultimoId()]);
        } catch (Throwable $e) {
            throw $this->errorDeTarifa($e, 'Error al crear tarifa: ');
        }
    }

    /** POST /tarifas/update */
    public function updateTarifa(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);

        if (empty($input['id']) || empty($input['categoria']) || !isset($input['precio'])) {
            throw ApiException::make('ID, categoría y precio son obligatorios', 422);
        }

        try {
            Db::run('
                UPDATE tarifas
                SET categoria = ?, descripcion = ?, precio = ?, edad_minima = ?, edad_maxima = ?, activo = ?
                WHERE id = ?
            ', [
                trim((string) $input['categoria']),
                $input['descripcion'] ?? null,
                (float) $input['precio'],
                isset($input['edad_minima']) && $input['edad_minima'] !== '' ? (int) $input['edad_minima'] : null,
                isset($input['edad_maxima']) && $input['edad_maxima'] !== '' ? (int) $input['edad_maxima'] : null,
                isset($input['activo']) ? (int) $input['activo'] : 1,
                (int) $input['id'],
            ]);

            TarifaColumnas::sincronizar();

            return Legacy::success(['message' => 'Tarifa actualizada correctamente']);
        } catch (Throwable $e) {
            throw $this->errorDeTarifa($e, 'Error al actualizar tarifa: ');
        }
    }

    /**
     * POST /tarifas/delete
     *
     * Borra la fila pero **no** la columna: `sincronizar()` solo añade. La
     * columna huérfana sigue sumando en `total_personas` con los valores
     * históricos, que es lo que evita que las cuentas antiguas cambien de cifra.
     */
    public function deleteTarifa(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);

        if (empty($input['id'])) {
            throw ApiException::make('ID es obligatorio', 422);
        }

        try {
            Db::run('DELETE FROM tarifas WHERE id = ?', [(int) $input['id']]);

            TarifaColumnas::sincronizar();

            return Legacy::success(['message' => 'Tarifa eliminada correctamente']);
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al eliminar tarifa: ' . Db::mensajeDriver($e), 500);
        }
    }

    /**
     * Traduce un fallo de tarifa al mismo error que emitía el legacy.
     *
     * `tarifas.categoria` es UNIQUE, así que la colisión es un camino real y no
     * teórico. La comprobación mira el código SQLSTATE **y** el texto, igual que
     * el original: Laravel envuelve la PDOException y el código puede llegar
     * distinto, pero «Duplicate entry» sigue estando en el mensaje.
     */
    private function errorDeTarifa(Throwable $e, string $prefijo): ApiException
    {
        if ($e instanceof ApiException) {
            return $e;
        }

        if ($e->getCode() == 23000 || str_contains($e->getMessage(), 'Duplicate entry')) {
            return ApiException::make('Ya existe una tarifa con esa categoría', 400);
        }

        report($e);

        return ApiException::make($prefijo . Db::mensajeDriver($e), 500);
    }

    // ─────────────────────────────── Ingresos ───────────────────────────────

    /**
     * POST /ingresos — apertura de cuenta.
     *
     * El método más largo del sistema. Orden de operaciones, que importa:
     * cliente (busca o crea) → comprobación de cuenta activa → **transacción**
     * → tarifas y subtotal → correlativo → INSERT con reintento → consumos
     * iniciales → vínculo con la reserva → boleta si hubo pago anticipado.
     *
     * La comprobación de cuenta activa ocurre ANTES de abrir la transacción,
     * igual que en el legacy.
     */
    public function store(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);

        try {
            $clienteId = $this->resolverCliente($input);

            // Un cliente no puede tener dos cuentas abiertas a la vez.
            if ($clienteId) {
                $activo = Db::one("SELECT id FROM ingresos WHERE cliente_id = ? AND estado = 'ACTIVO'", [$clienteId]);
                if ($activo) {
                    $nombreCliente = Db::col('SELECT nombre_completo FROM clientes WHERE id = ?', [$clienteId])
                        ?: 'El cliente';
                    throw ApiException::make(
                        "$nombreCliente ya tiene una cuenta ACTIVA. Debe cerrar la cuenta anterior antes de abrir una nueva.",
                        400
                    );
                }
            }

            $resultado = \Illuminate\Support\Facades\DB::transaction(
                fn () => $this->crearIngreso($input, $clienteId),
                1 // reintentar duplicaría correlativos y boletas
            );
        } catch (ApiException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al registrar ingreso: ' . Db::mensajeDriver($e), 500);
        }

        return Legacy::success($resultado, 201);
    }

    /**
     * Busca o crea el cliente a partir de los datos manuales del formulario.
     *
     * Primero por DNI, luego por nombre exacto, y si no aparece lo da de alta.
     * La misma lógica está duplicada en `ReservaController::store()`.
     */
    private function resolverCliente(mixed $input): mixed
    {
        $clienteId = $input['cliente_id'] ?? null;

        if ($clienteId || empty($input['cliente_nombre'])) {
            return $clienteId;
        }

        $nombreManual = trim((string) $input['cliente_nombre']);
        $dniManual = !empty($input['cliente_dni']) ? trim((string) $input['cliente_dni']) : null;

        if ($dniManual) {
            $existing = Db::one('SELECT id, nombre_completo FROM clientes WHERE dni = ?', [$dniManual]);
            if ($existing) {
                $clienteId = $existing['id'];
            }
        }

        if (!$clienteId) {
            $existing = Db::one('SELECT id FROM clientes WHERE nombre_completo = ?', [$nombreManual]);
            if ($existing) {
                $clienteId = $existing['id'];
            }
        }

        if (!$clienteId) {
            $clienteId = Db::insert(
                'INSERT INTO clientes (dni, nombre_completo) VALUES (?, ?)',
                [$dniManual, $nombreManual]
            );
        }

        return $clienteId;
    }

    /** Cuerpo transaccional de `store()`. */
    private function crearIngreso(mixed $input, mixed $clienteId): array
    {
        // 1. Tarifas vigentes y subtotal de acceso, columna a columna.
        $tarifaColMap = TarifaColumnas::mapaDePrecios();

        $subtotalAcceso = 0;
        foreach ($tarifaColMap as $col => $precio) {
            $subtotalAcceso += (int) ($input[$col] ?? 0) * $precio;
        }

        $pagoAnticipado = !empty($input['pago_anticipado']);
        $sesionCajaId = null;
        $boletaId = null;
        $numeroBoleta = null;

        if ($pagoAnticipado) {
            // Se busca la sesión del usuario y, si no la tiene, CUALQUIERA que
            // esté abierta. El cobro se acaba imputando a una caja ajena; es el
            // comportamiento actual y se conserva.
            $sesion = Db::one("SELECT id FROM sesiones_caja WHERE usuario_id = ? AND estado = 'ABIERTA'",
                [$input['usuario_id'] ?? 1]);

            if (!$sesion) {
                $sesion = Db::one("SELECT id FROM sesiones_caja WHERE estado = 'ABIERTA' ORDER BY id DESC LIMIT 1");
            }
            if (!$sesion) {
                throw new \Exception('No hay ninguna sesión de caja abierta. Por favor abra una caja antes de cobrar.');
            }

            $sesionCajaId = $sesion['id'];
            /*
             * El legacy calcula aquí un `$montoPagadoInicio` contra
             * `$subtotalAcceso`… y lo descarta unas líneas más abajo, donde lo
             * recalcula contra `$totalGeneral`. También hay un `if` con el cuerpo
             * comentado que no valida nada. Se omite el cálculo muerto; el que
             * cuenta es el segundo.
             */
        }

        // 2. Consumos iniciales: primero solo para calcular el total.
        $items = $input['consumos'] ?? [];
        $subtotalConsumos = 0;
        foreach ($items as $item) {
            $p = Db::one('SELECT precio_venta, precio_alquiler, tipo FROM productos WHERE id = ?',
                [$item['producto_id']]);
            if ($p) {
                $precio = ($p['tipo'] === 'ALQUILER') ? (float) $p['precio_alquiler'] : (float) $p['precio_venta'];
                $subtotalConsumos += $precio * (int) $item['cantidad'];
            }
        }

        $totalGeneral = $subtotalAcceso + $subtotalConsumos;

        // 3. Reparto del pago. El vuelto se descuenta SOLO del efectivo, así que
        // pagar de más en digital deja el excedente registrado como cobrado.
        if ($pagoAnticipado) {
            /*
             * DIVERGENCIA DELIBERADA [D-12]: Plin, transferencia y tarjeta
             * están RETIRADOS también aquí.
             *
             * El cierre se hizo en `/checkout` y este camino se quedó abierto:
             * unas líneas más abajo el legacy calculaba `$metodoPago = 'PLIN'`
             * y lo escribía en `boletas.metodo_pago`, que es
             * `enum('EFECTIVO','YAPE','MIXTO')`. Con MySQL fuera de modo
             * estricto —comprobado: `sql_mode` no lleva `STRICT_TRANS_TABLES`—
             * eso se guarda como CADENA VACÍA sin avisar. Después
             * `BoletasController::cambiarMonto()` resuelve la columna con un
             * `match($metodo)` que con `''` cae al default y mueve el dinero a
             * `monto_efectivo`: un adelanto con tarjeta acabaría contado como
             * billetes que deberían estar en el cajón.
             *
             * Nadie lo ha disparado todavía —las 1.665 boletas se reparten en
             * EFECTIVO, YAPE y MIXTO, ninguna vacía—, así que esto cierra una
             * puerta, no repara un daño.
             *
             * Se rechaza RUIDOSAMENTE, igual que en el cobro: mejor un 422 que
             * aceptar la petición y corromper el dato en silencio.
             */
            $noUsados = ['monto_plin' => 'Plin', 'monto_transferencia' => 'transferencia', 'monto_tarjeta' => 'tarjeta'];
            foreach ($noUsados as $campo => $nombre) {
                if ((float) ($input[$campo] ?? 0) != 0.0) {
                    throw ApiException::make("El pago por $nombre no está habilitado en este sistema", 422);
                }
            }

            $montoEfectivoInput = (float) ($input['monto_efectivo'] ?? 0);
            $montoYape = (float) ($input['monto_yape'] ?? 0);
            $montoPlin = 0.0;
            $montoTransferencia = 0.0;
            $montoTarjeta = 0.0;

            $totalDigital = $montoYape;
            $montoInputTotal = $montoEfectivoInput + $totalDigital;

            $vuelto = $montoInputTotal > $totalGeneral ? $montoInputTotal - $totalGeneral : 0;
            $montoEfectivo = max(0, $montoEfectivoInput - $vuelto);
        } else {
            $montoEfectivo = 0;
            $montoYape = 0;
            $montoPlin = 0;
            $montoTransferencia = 0;
            $montoTarjeta = 0;
            $totalDigital = 0;
        }

        $montoPagadoInicio = $montoEfectivo + ($pagoAnticipado ? $totalDigital : 0);

        // El adelanto de la reserva cuenta como ya pagado, y por sí solo marca la
        // cuenta como pagada por anticipado aunque no se haya cobrado nada más.
        if (!empty($input['reserva_id'])) {
            $adelantoReserva = (float) Db::col('SELECT adelanto FROM reservas WHERE id = ?', [$input['reserva_id']]);
            if ($adelantoReserva > 0) {
                $montoPagadoInicio += $adelantoReserva;
                $pagoAnticipado = true;
            }
        }

        // 4. INSERT con la lista de columnas `cantidad_*` construida al vuelo a
        // partir de las tarifas activas.
        $cantidadCols = array_keys($tarifaColMap);
        $cantidadValues = array_map(
            static fn (string $col): int => (int) ($input[$col] ?? 0),
            $cantidadCols
        );

        $colSql = implode(', ', array_map(static fn (string $c): string => "`$c`", $cantidadCols));
        $placeholders = implode(', ', array_fill(0, count($cantidadCols), '?'));

        $codigo = $this->siguienteCodigoIngreso();

        $sql = "
            INSERT INTO ingresos (
                codigo, cliente_id, reserva_id,
                $colSql,
                llaves_entregadas, subtotal_acceso, subtotal_consumos,
                usuario_id, estado,
                pagado_inicio, monto_pagado_inicio,
                monto_efectivo, monto_yape, monto_plin, monto_transferencia, monto_tarjeta,
                created_at, fecha_ingreso
            ) VALUES (?, ?, ?, $placeholders, ?, ?, ?, ?, 'ACTIVO', ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
        ";

        /*
         * [D-0] Reintento ante colisión del correlativo. Dos cajas abriendo
         * cuenta a la vez pueden calcular el mismo número: el UNIQUE lo rechaza
         * con 1062 y aquí se recalcula en vez de abortar la operación.
         *
         * Es seguro reintentar DENTRO de la transacción porque un 1062 cancela
         * solo la sentencia, no la transacción.
         */
        $ingresoId = null;
        $intentos = 0;
        while (true) {
            try {
                $ingresoId = Db::insert($sql, array_merge(
                    [$codigo, $clienteId, $input['reserva_id'] ?? null],
                    $cantidadValues,
                    [
                        $input['llaves_entregadas'] ?? 1, $subtotalAcceso, $subtotalConsumos,
                        $input['usuario_id'] ?? 1,
                        $pagoAnticipado ? 1 : 0, $montoPagadoInicio,
                        $montoEfectivo, $montoYape, $montoPlin, $montoTransferencia, $montoTarjeta,
                    ]
                ));
                break;
            } catch (Throwable $e) {
                if (Db::codigoDriver($e) !== 1062 || ++$intentos >= 5) {
                    throw $e;
                }
                $codigo = $this->siguienteCodigoIngreso();
            }
        }

        // 5. Consumos iniciales, ahora de verdad.
        foreach ($items as $item) {
            // `FOR UPDATE` bloquea la fila del producto: es el ÚNICO sitio del
            // sistema que serializa la lectura de stock.
            $prod = Db::one(
                'SELECT id, tipo, stock, controla_stock, nombre, precio_venta, precio_alquiler FROM productos WHERE id = ? FOR UPDATE',
                [$item['producto_id']]
            );

            if (!$prod) {
                continue;
            }

            if ((bool) $prod['controla_stock'] && (int) $prod['stock'] < (int) $item['cantidad']) {
                throw ApiException::make(
                    "Stock insuficiente para '{$prod['nombre']}'. Disponibles: {$prod['stock']}",
                    422
                );
            }

            $precio = ($prod['tipo'] === 'ALQUILER') ? (float) $prod['precio_alquiler'] : (float) $prod['precio_venta'];

            Db::insert('
                INSERT INTO consumos (ingreso_id, producto_id, cantidad, precio_unitario, tipo, estado_alquiler, created_at)
                VALUES (?, ?, ?, ?, ?, ?, NOW())
            ', [
                $ingresoId,
                $item['producto_id'],
                $item['cantidad'],
                $precio,
                $prod['tipo'],
                ($prod['tipo'] === 'ALQUILER') ? 'EN_USO' : null,
            ]);

            // Aquí el descuento de stock NO mira ni ubicación ni categoría: es la
            // cuarta variante de las reglas de D-4, distinta de las tres de
            // ConsumosController.
            if ((bool) $prod['controla_stock']) {
                Db::run('UPDATE productos SET stock = stock - ? WHERE id = ?',
                    [(int) $item['cantidad'], $item['producto_id']]);
            }
        }

        // 6. Vínculo con la reserva: la pone EN_USO, crea el consumo de servicio
        // y deja el temporizador listo para arrancar.
        if (!empty($input['reserva_id'])) {
            $this->vincularReserva($input['reserva_id'], $ingresoId);
        }

        // 7. Boleta, si hubo pago anticipado.
        if ($pagoAnticipado && $montoPagadoInicio > 0) {
            [$boletaId, $numeroBoleta] = $this->emitirBoletaDeAnticipo(
                $ingresoId, $clienteId, $montoPagadoInicio, $sesionCajaId,
                $montoEfectivo, $montoYape, $montoPlin, $montoTransferencia, $montoTarjeta
            );
        }

        return [
            'id'              => (int) $ingresoId,
            'codigo'          => $codigo,
            'total_acceso'    => $subtotalAcceso,
            'pagado_inicio'   => $pagoAnticipado,
            'boleta_generada' => $numeroBoleta,
            'boleta_id'       => $boletaId,
        ];
    }

    /** Enlaza una reserva con la cuenta recién abierta. */
    private function vincularReserva(mixed $reservaId, mixed $ingresoId): void
    {
        $reserva = Db::one('SELECT * FROM reservas WHERE id = ?', [$reservaId]);
        if (!$reserva) {
            return;
        }

        // Aforo del recurso. Ojo: cuenta servicios activos SIN filtrar por fecha,
        // así que un servicio no finalizado de otro día también ocupa plaza.
        $recursoData = Db::one('SELECT capacidad_maxima, nombre FROM recursos WHERE id = ?', [$reserva['recurso_id']]);
        $capacidad = (int) ($recursoData['capacidad_maxima'] ?? 1);
        $nombreRecurso = $recursoData['nombre'] ?? 'Recurso';

        $ocupado = (int) Db::col("
            SELECT COUNT(*) FROM servicios_activos
            WHERE recurso_id = ? AND estado != 'FINALIZADO'
        ", [$reserva['recurso_id']]);

        if ($ocupado >= $capacidad) {
            throw new \Exception("El servicio '$nombreRecurso' ya alcanzó su CAPACIDAD MÁXIMA ($capacidad). No puede iniciar otra estadía hasta que se libere un espacio.");
        }

        Db::run("UPDATE reservas SET estado = 'EN_USO', ingreso_id = ? WHERE id = ?", [$ingresoId, $reservaId]);

        // Producto de servicio cableado por id: 26 para jacuzzi, 25 para todo lo
        // demás. Si alguien borra o renumera esos productos, el consumo apunta a
        // un producto inexistente y la FK lo rechaza.
        $tipoRecurso = Db::col('SELECT tipo FROM recursos WHERE id = ?', [$reserva['recurso_id']]);
        $productoId = (strpos(strtoupper((string) $tipoRecurso), 'JACUZZI') !== false) ? 26 : 25;

        $consumoId = Db::insert("
            INSERT INTO consumos (ingreso_id, producto_id, tipo, cantidad, precio_unitario)
            VALUES (?, ?, 'SERVICIO', 1, ?)
        ", [$ingresoId, $productoId, $reserva['precio_total']]);

        Db::insert("
            INSERT INTO servicios_activos (consumo_id, recurso_id, ingreso_id, hora_inicio, hora_fin_estimada, duracion_original, estado)
            VALUES (?, ?, ?, NULL, NULL, ?, 'PENDIENTE')
        ", [$consumoId, $reserva['recurso_id'], $ingresoId, $reserva['duracion_minutos']]);

        Db::run('UPDATE ingresos SET subtotal_servicios = ? WHERE id = ?',
            [(float) $reserva['precio_total'], $ingresoId]);

        // Arrastra los consumos que ya colgaban de la reserva. En la práctica
        // nunca hay ninguno: `consumos.reserva_id` no se rellena en ningún sitio
        // (ver HALLAZGOS §5f).
        Db::run('UPDATE consumos SET ingreso_id = ? WHERE reserva_id = ?', [$ingresoId, $reservaId]);
        Db::run('UPDATE servicios_activos SET ingreso_id = ? WHERE consumo_id IN (SELECT id FROM consumos WHERE ingreso_id = ?)',
            [$ingresoId, $ingresoId]);

        (new ConsumosController())->updateIngresoTotals((int) $ingresoId);
    }

    /**
     * Boleta del anticipo.
     *
     * [D-3] El correlativo es `MAX(numero)+1` sin `FOR UPDATE`: dos cobros
     * simultáneos pueden calcular el mismo número.
     *
     * @return array{0: string, 1: string} id y número de boleta
     */
    private function emitirBoletaDeAnticipo(
        mixed $ingresoId,
        mixed $clienteId,
        float $montoPagadoInicio,
        mixed $sesionCajaId,
        float $montoEfectivo,
        float $montoYape,
        float $montoPlin,
        float $montoTransferencia,
        float $montoTarjeta
    ): array {
        $serie = 'B001';
        $maxNumero = Db::col("SELECT MAX(numero) FROM boletas WHERE serie = '$serie'");
        $numero = $maxNumero ? ((int) $maxNumero + 1) : 1;
        $numeroBoleta = "$serie-" . str_pad((string) $numero, 8, '0', STR_PAD_LEFT);

        $clienteNombre = 'Cliente General';
        $clienteDni = '';
        $clienteDireccion = '';
        if ($clienteId) {
            $cli = Db::one('SELECT * FROM clientes WHERE id = ?', [$clienteId]);
            if ($cli) {
                $clienteNombre = $cli['nombre_completo'];
                $clienteDni = $cli['dni'];
                $clienteDireccion = $cli['direccion'];
            }
        }

        /*
         * El orden de las ramas importa: si algo se pagó fuera del efectivo se
         * marca MIXTO, aunque solo haya un método digital.
         *
         * La rama de PLIN se retiró con el resto de medios no usados [D-12]:
         * era la única que podía producir un valor que el enum no admite.
         * Ahora solo salen los tres que la columna acepta.
         */
        $metodoPago = 'EFECTIVO';
        if ($montoPagadoInicio > $montoEfectivo) {
            $metodoPago = 'MIXTO';
        } elseif ($montoYape > 0) {
            $metodoPago = 'YAPE';
        }

        // IGV desglosado hacia atrás sobre el total. Sin redondear: la columna
        // es DECIMAL(10,2) y MySQL trunca al guardar.
        $subtotalBase = $montoPagadoInicio / 1.18;

        $boletaId = Db::insert('
            INSERT INTO boletas (
                serie, numero, ingreso_id,
                cliente_nombre, cliente_dni, cliente_direccion,
                subtotal, total,
                metodo_pago, monto_efectivo, monto_yape, monto_plin, monto_transferencia, monto_tarjeta,
                sesion_caja_id, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
        ', [
            $serie, $numero, $ingresoId,
            $clienteNombre, $clienteDni, $clienteDireccion,
            $subtotalBase, $montoPagadoInicio,
            $metodoPago, $montoEfectivo, $montoYape, $montoPlin, $montoTransferencia, $montoTarjeta,
            $sesionCajaId,
        ]);

        return [$boletaId, $numeroBoleta];
    }

    /**
     * POST /ingresos/agregar-personas
     *
     * Suma o resta personas de una cuenta abierta y recalcula el acceso. Los
     * valores negativos están permitidos y se recortan a cero con `max(0, …)`,
     * pero el coste se resta igual: quitar personas ABARATA la cuenta.
     */
    public function addPersonas(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);
        $ingresoId = $input['ingreso_id'] ?? null;

        if (!$ingresoId) {
            throw ApiException::make('ID de ingreso requerido', 422);
        }

        try {
            $resultado = \Illuminate\Support\Facades\DB::transaction(function () use ($input, $ingresoId) {
                $ingreso = Db::one('SELECT * FROM ingresos WHERE id = ? FOR UPDATE', [$ingresoId]);
                if (!$ingreso) {
                    throw ApiException::make('Ingreso no encontrado', 404);
                }

                $tarifaColMap = TarifaColumnas::mapaDePrecios();

                $costoAdicional = 0;
                $updateParts = [];
                $updateValues = [];

                foreach ($tarifaColMap as $col => $precio) {
                    $cantAdd = (int) ($input[$col] ?? 0);
                    if ($cantAdd !== 0) {
                        $updateParts[] = "`$col` = ?";
                        $updateValues[] = max(0, ($ingreso[$col] ?? 0) + $cantAdd);
                        $costoAdicional += $cantAdd * $precio;
                    }
                }

                // Las llaves no son una tarifa de persona: campo fijo aparte.
                $addCandados = (int) ($input['cantidad_candados'] ?? 0);
                if ($addCandados !== 0) {
                    $updateParts[] = 'llaves_entregadas = ?';
                    $updateValues[] = max(0, $ingreso['llaves_entregadas'] + $addCandados);
                }

                if ($updateParts === []) {
                    /*
                     * El legacy responde aquí «No hay cambios» y llama a
                     * `rollBack()` DESPUÉS del `Response::success()`, que hace
                     * `exit`: el rollback nunca se ejecuta y la transacción muere
                     * al cerrarse la conexión. Da igual, porque hasta aquí solo
                     * ha habido lecturas. Se señaliza con un marcador y la
                     * respuesta se emite fuera de la transacción, que es la única
                     * forma correcta de hacerlo en Laravel.
                     */
                    return ['sin_cambios' => true];
                }

                $updateParts[] = 'subtotal_acceso = ?';
                $updateValues[] = max(0, $ingreso['subtotal_acceso'] + $costoAdicional);

                $updateValues[] = $ingresoId;
                Db::run('UPDATE ingresos SET ' . implode(', ', $updateParts) . ' WHERE id = ?', $updateValues);

                (new ConsumosController())->updateIngresoTotals((int) $ingresoId);

                return ['id' => $ingresoId, 'costo_adicional' => $costoAdicional];
            }, 1);
        } catch (ApiException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al actualizar ingreso: ' . Db::mensajeDriver($e), 500);
        }

        if (isset($resultado['sin_cambios'])) {
            return Legacy::success(['message' => 'No hay cambios']);
        }

        return Legacy::success($resultado);
    }

    /**
     * GET /ingresos/activos
     *
     * Ventana de 24 horas móvil. Una cuenta que se quede abierta más de un día
     * desaparece de la pantalla de recepción sin cerrarse.
     *
     * Orden: la cuenta recién abierta encabeza la lista. Antes el ORDER BY
     * empezaba por `CASE WHEN estado = 'PENDIENTE_DEVOLUCION' THEN 0 ELSE 1`,
     * que empujaba al final TODO lo demás —incluido el ingreso que la
     * recepcionista acaba de registrar— cuando había una cuenta en ese estado.
     * Ese estado ya no se produce (el camino que lo creaba se cerró en
     * `BoletasController::processCheckout`; no queda ni un registro en la base),
     * así que la excepción solo podía romper el orden cronológico. El desempate
     * por `id` cubre dos cajas abriendo cuenta en el mismo segundo.
     */
    public function getActivos(): JsonResponse
    {
        return Legacy::success(Db::all("
            SELECT
                i.*,
                COALESCE(c.nombre_completo, r.nombre_temporal, 'Cliente General') as cliente_nombre,
                (SELECT COUNT(*) FROM servicios_activos sa WHERE sa.ingreso_id = i.id AND sa.estado != 'FINALIZADO') as servicios_con_timer,
                (SELECT COUNT(*) FROM consumos co WHERE co.ingreso_id = i.id AND co.tipo = 'ALQUILER' AND co.estado_alquiler = 'EN_USO') as items_pendientes_alquiler,
                COALESCE(i.monto_pagado_inicio, 0) as total_pagado_calculado,
                CASE
                    WHEN (COALESCE(i.subtotal_acceso,0) + COALESCE(i.subtotal_consumos,0) + COALESCE(i.subtotal_servicios,0)) <= (COALESCE(i.monto_pagado_inicio,0) + 1.0)
                    THEN 'PAGADO'
                    ELSE 'PENDIENTE'
                END as estado_pago_label
            FROM ingresos i
            LEFT JOIN clientes c ON i.cliente_id = c.id
            LEFT JOIN reservas r ON i.reserva_id = r.id
            WHERE i.fecha_ingreso >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
            AND i.estado IN ('ACTIVO', 'PENDIENTE_PAGO', 'PENDIENTE_DEVOLUCION')
            ORDER BY i.fecha_ingreso DESC, i.id DESC
        "));
    }

    /** POST /ingresos/devolver-llaves */
    public function devolverLlaves(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);

        if (empty($input['ingreso_id']) || !isset($input['cantidad'])) {
            throw ApiException::make('Datos incompletos', 422);
        }

        $cantidad = (int) $input['cantidad'];
        if ($cantidad <= 0) {
            throw ApiException::make('La cantidad debe ser mayor a 0', 400);
        }

        try {
            $devueltas = \Illuminate\Support\Facades\DB::transaction(function () use ($input, $cantidad) {
                $ingreso = Db::one('SELECT * FROM ingresos WHERE id = ?', [$input['ingreso_id']]);
                if (!$ingreso) {
                    throw ApiException::make('Ingreso no encontrado', 404);
                }

                $currentDevueltas = (int) $ingreso['llaves_devueltas'];
                $totalEntregadas = (int) $ingreso['llaves_entregadas'];

                if (($currentDevueltas + $cantidad) > $totalEntregadas) {
                    throw ApiException::make("No se pueden devolver más llaves de las entregadas ($totalEntregadas)", 400);
                }

                $newDevueltas = $currentDevueltas + $cantidad;
                Db::run('UPDATE ingresos SET llaves_devueltas = ? WHERE id = ?', [$newDevueltas, $ingreso['id']]);

                return $newDevueltas;
            }, 1);
        } catch (ApiException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);
            // Aquí el mensaje va en `details`, no concatenado: es el único de la
            // clase que lo hace así.
            throw ApiException::make('Error al devolver llaves', 500, Db::mensajeDriver($e));
        }

        return Legacy::success(['llaves_devueltas' => $devueltas]);
    }

    /**
     * POST /ingresos/anular
     *
     * DESVIACIÓN DELIBERADA: no se portan los dos `file_put_contents` a
     * `backend/anular_errors.log` que el legacy escribe en cada anulación y en
     * cada fallo. Misma decisión que con los volcados de depuración de A4, A5
     * y A7.
     */
    public function anular(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true);
        $id = $input['id'] ?? null;

        if (!$id) {
            throw ApiException::make('ID de ingreso requerido', 422);
        }

        // El motivo y el responsable de la anulacion.
        //
        // `boletas` ya tenia las tres columnas -`motivo_anulacion`,
        // `anulada_por` y `anulada_at`- y solo se rellenaba la ultima: el
        // motivo era el literal 'Anulacion de ingreso' para todas, y quien
        // anulaba no se guardaba en ninguna parte. Anular restaura stock,
        // descuadra caja y marca una boleta ya entregada; que no quedara
        // rastro de quien y por que era la peor laguna del registro.
        //
        // El parametro es OPCIONAL a proposito: exigirlo cambiaria la respuesta
        // de los casos `ingresos.anular.*` del manifiesto de contrato, y la
        // obligatoriedad ya la impone la interfaz, que es quien tiene delante a
        // la persona a la que preguntarle. Sin motivo se conserva el literal
        // anterior, que es lo que hay en las filas historicas.
        $motivo = trim((string) ($input['motivo'] ?? ''));
        $motivo = $motivo !== '' ? mb_substr($motivo, 0, 255) : 'Anulación de ingreso';
        $responsable = Actor::autenticado();

        try {
            \Illuminate\Support\Facades\DB::transaction(function () use ($id, $motivo, $responsable): void {
                $ingreso = Db::one('SELECT * FROM ingresos WHERE id = ?', [$id]);

                // Excepciones normales, no ApiException: el legacy las envuelve
                // en el 500 «Error al anular: …», no en un 404.
                if (!$ingreso) {
                    throw new \Exception('Ingreso no encontrado');
                }
                if ($ingreso['estado'] === 'ANULADO') {
                    throw new \Exception('El ingreso ya está anulado');
                }

                Db::run(
                    'UPDATE boletas SET anulada = 1, motivo_anulacion = ?, anulada_por = ?, anulada_at = NOW() WHERE ingreso_id = ?',
                    [$motivo, $responsable, $id]
                );

                // Reposición de stock: aquí las categorías exentas son {3, 13, 4},
                // otra combinación distinta de las de ConsumosController. Y esta
                // sí consulta `productos.categoria_id`, que existe, así que a
                // diferencia de `destroy()` no emite ningún aviso.
                foreach (Db::all('SELECT producto_id, cantidad, tipo FROM consumos WHERE ingreso_id = ?', [$id]) as $con) {
                    $prod = Db::one('SELECT controla_stock FROM productos WHERE id = ?', [$con['producto_id']]);

                    if ($prod && (bool) $prod['controla_stock']) {
                        Db::run('UPDATE productos SET stock = stock + ? WHERE id = ?',
                            [(int) $con['cantidad'], $con['producto_id']]);
                    }
                }

                Db::run("UPDATE servicios_activos SET estado = 'FINALIZADO' WHERE ingreso_id = ?", [$id]);

                if ($ingreso['reserva_id']) {
                    Db::run("UPDATE reservas SET estado = 'CANCELADA' WHERE id = ?", [$ingreso['reserva_id']]);
                }

                Db::run("UPDATE ingresos SET estado = 'ANULADO', fecha_salida = NOW() WHERE id = ?", [$id]);
            }, 1);
        } catch (ApiException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al anular: ' . Db::mensajeDriver($e), 500);
        }

        return Legacy::success(['message' => 'Ingreso anulado correctamente. Stock restaurado y caja sincronizada.']);
    }

    /**
     * POST /ingresos/actualizar-cliente
     * Actualiza o asocia el nombre y/o DNI del cliente en una cuenta activa.
     */
    public function actualizarCliente(Request $request): JsonResponse
    {
        $input = json_decode($request->getContent(), true) ?: [];

        $ingresoId = $input['ingreso_id'] ?? null;
        $nombre = trim((string) ($input['cliente_nombre'] ?? $input['nombre'] ?? ''));
        $dni = !empty($input['cliente_dni']) ? trim((string) $input['cliente_dni']) : (!empty($input['dni']) ? trim((string) $input['dni']) : null);

        if (!$ingresoId) {
            throw ApiException::make('ID de ingreso requerido', 422);
        }

        if ($nombre === '') {
            throw ApiException::make('El nombre del cliente no puede estar vacío', 422);
        }

        $ingreso = Db::one('SELECT id, cliente_id, reserva_id, estado FROM ingresos WHERE id = ?', [$ingresoId]);
        if (!$ingreso) {
            throw ApiException::make('Ingreso no encontrado', 404);
        }

        if (!in_array($ingreso['estado'], ['ACTIVO', 'PENDIENTE_PAGO', 'PENDIENTE_DEVOLUCION'], true)) {
            throw ApiException::make('Solo se puede editar el cliente de cuentas activas', 400);
        }

        $clienteId = $ingreso['cliente_id'];

        try {
            \Illuminate\Support\Facades\DB::transaction(function () use ($ingresoId, $ingreso, $clienteId, $nombre, $dni) {
                $targetClienteId = $clienteId;

                if ($dni !== null && $dni !== '') {
                    $clienteConDni = Db::one('SELECT id FROM clientes WHERE dni = ?', [$dni]);
                    if ($clienteConDni) {
                        $targetClienteId = (int) $clienteConDni['id'];
                        Db::run('UPDATE clientes SET nombre_completo = ? WHERE id = ?', [$nombre, $targetClienteId]);
                    } elseif ($targetClienteId) {
                        Db::run('UPDATE clientes SET nombre_completo = ?, dni = ? WHERE id = ?', [$nombre, $dni, $targetClienteId]);
                    } else {
                        $targetClienteId = (int) Db::insert(
                            'INSERT INTO clientes (dni, nombre_completo) VALUES (?, ?)',
                            [$dni, $nombre]
                        );
                    }
                } else {
                    if ($targetClienteId) {
                        Db::run('UPDATE clientes SET nombre_completo = ? WHERE id = ?', [$nombre, $targetClienteId]);
                    } else {
                        $existente = Db::one('SELECT id FROM clientes WHERE nombre_completo = ? LIMIT 1', [$nombre]);
                        if ($existente) {
                            $targetClienteId = (int) $existente['id'];
                        } else {
                            $targetClienteId = (int) Db::insert(
                                'INSERT INTO clientes (dni, nombre_completo) VALUES (NULL, ?)',
                                [$nombre]
                            );
                        }
                    }
                }

                if ($targetClienteId && (int) ($ingreso['cliente_id'] ?? 0) !== $targetClienteId) {
                    Db::run('UPDATE ingresos SET cliente_id = ? WHERE id = ?', [$targetClienteId, $ingresoId]);
                }

                if (!empty($ingreso['reserva_id'])) {
                    Db::run('UPDATE reservas SET nombre_temporal = ? WHERE id = ?', [$nombre, $ingreso['reserva_id']]);
                }
            }, 1);
        } catch (ApiException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);
            throw ApiException::make('Error al actualizar cliente: ' . Db::mensajeDriver($e), 500);
        }

        return Legacy::success([
            'ingreso_id'     => $ingresoId,
            'cliente_nombre' => $nombre,
            'cliente_dni'    => $dni,
            'message'        => 'Nombre del cliente actualizado correctamente',
        ]);
    }

    /** GET /ingresos/check-status?cliente_id=N */
    public function checkStatus(Request $request): JsonResponse
    {
        $clienteId = $request->query('cliente_id');
        if (!$clienteId) {
            throw ApiException::make('ID de cliente requerido', 422);
        }

        $ingreso = Db::one("SELECT id, codigo, fecha_ingreso FROM ingresos WHERE cliente_id = ? AND estado = 'ACTIVO' LIMIT 1",
            [$clienteId]);

        return Legacy::success([
            'has_active' => (bool) $ingreso,
            // `false`, NO `null`. El legacy emite lo que devuelve `PDO::fetch()`,
            // que sin filas es `false`, y así sale en el JSON. `Db::one()`
            // devuelve null, de modo que hay que traducirlo a mano o el cuerpo
            // cambia de `"ingreso":false` a `"ingreso":null`.
            'ingreso'    => $ingreso ?? false,
        ]);
    }

    /**
     * Siguiente código correlativo de ingreso (ING-AAAA-NNNNN).
     *
     * [D-0] Sustituye a `COUNT(*)+1`, que era una bomba de relojería: la columna
     * `codigo` es UNIQUE, así que en cuanto se borraba un ingreso que no fuera el
     * último, el siguiente COUNT+1 apuntaba a un código ya existente y TODA
     * apertura de cuenta fallaba con «1062 Duplicate entry». Recepción quedaba
     * bloqueada sin poder registrar a nadie.
     *
     * SOBRE EL AÑO: el MAX se toma sobre TODOS los ingresos, no por año, para
     * conservar exactamente la semántica actual. El código original contaba
     * globalmente y solo estampaba `date('Y')` como prefijo, de modo que el 1 de
     * enero la numeración continúa (…-01710 pasa a ING-2027-01711) en vez de
     * reiniciarse. Filtrar por año cambiaría ese comportamiento sin que nadie lo
     * haya pedido.
     *
     * El REGEXP descarta códigos con formato inesperado: uno solo malformado
     * podría disparar el MAX y saltarse miles de números.
     *
     * Idéntico byte a byte al parche ya aplicado en el legacy, que es lo que
     * permite al harness comparar los dos lados.
     */
    private function siguienteCodigoIngreso(): string
    {
        $siguiente = (int) Db::col(
            "SELECT COALESCE(MAX(CAST(SUBSTRING_INDEX(codigo, '-', -1) AS UNSIGNED)), 0) + 1
             FROM ingresos
             WHERE codigo REGEXP '^ING-[0-9]{4}-[0-9]+$'"
        );

        return 'ING-' . date('Y') . '-' . str_pad((string) $siguiente, 5, '0', STR_PAD_LEFT);
    }
}
