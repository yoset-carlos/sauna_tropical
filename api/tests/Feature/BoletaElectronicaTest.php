<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Support\Db;
use App\Support\Facturacion\ConstructorPayload;
use App\Support\Facturacion\EmisorBoleta;
use Illuminate\Support\Facades\Http;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * Emisión de boletas electrónicas a SUNAT.
 *
 * El harness A/B no puede cubrir nada de esto: el legacy no sabe de facturación
 * electrónica, así que no hay lado A contra el que comparar, y una corrida
 * dispararía decenas de boletas reales contra SUNAT. Aquí se prueba con el
 * cliente HTTP falseado y el esquema mínimo sobre sqlite en memoria.
 *
 * Lo que se comprueba, por orden de lo que más caro sale si falla:
 *
 *   1. Una venta cobrada NUNCA se queda sin apuntar, aunque la API esté caída.
 *   2. Un timeout no acaba en dos boletas ante SUNAT por el mismo cobro.
 *   3. El payload va en NRUS: sin IGV, sin `tip_afe_igv`, sin `tipo_operacion`.
 *   4. Los importes declarados cuadran con lo cobrado.
 */
final class BoletaElectronicaTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config([
            'facturacion.enabled'         => true,
            'facturacion.url'             => 'https://facturacion.test/api/v1',
            'facturacion.api_key'         => 'clave',
            'facturacion.api_secret'      => 'secreto',
            'facturacion.serie'           => 'B001',
            'facturacion.sucursal_id'     => 1,
            'facturacion.max_intentos'    => 20,
            'facturacion.backoff_minutos' => [1, 2, 5],
        ]);

        // Una petición que se escape del falseado revienta la prueba en vez de
        // salir a la red real. Sin esto, un fake que no casa deja pasar la
        // llamada, la prueba tarda el timeout y «pasa» por el camino de error.
        Http::preventStrayRequests();

        $this->montarEsquema();
    }

    // ── El cobro es sagrado ───────────────────────────────────────────────

    #[Test]
    public function la_venta_queda_apuntada_aunque_la_api_este_caida(): void
    {
        Http::fake(fn () => throw new \Illuminate\Http\Client\ConnectionException('sin ruta al host'));

        (new EmisorBoleta())->registrar(1);
        (new EmisorBoleta())->intentar(1);

        $fila = Db::one('SELECT * FROM boletas_sunat WHERE boleta_id = 1');

        $this->assertSame('PENDIENTE', $fila['estado']);
        $this->assertSame(1, (int) $fila['intentos']);
        $this->assertStringContainsString('Sin conexión', (string) $fila['ultimo_error']);
        $this->assertNotNull($fila['proximo_intento'], 'debe quedar programada para reintentar');
    }

    #[Test]
    public function una_caida_no_impide_emitir_despues(): void
    {
        /*
         * Un solo fake con interruptor, y no dos `Http::fake()` seguidos: los
         * stubs de Laravel se ACUMULAN, así que el primero —el que lanza— se
         * seguiría aplicando a todo lo que viniera después y la API nunca
         * «volvería».
         */
        $caida = true;

        Http::fake(function ($peticion) use (&$caida) {
            if ($caida) {
                throw new \Illuminate\Http\Client\ConnectionException('caída');
            }

            $documento = [
                'id' => 987, 'serie' => 'B001', 'correlativo' => '64',
                'numero_completo' => 'B001-64', 'sunat_status' => 'enviado',
            ];

            // Detalle de un documento concreto: es el sondeo posterior.
            if (str_contains($peticion->url(), '/boletas/987')) {
                return Http::response(['estado' => 'exito', 'datos' => $documento], 200);
            }

            // Listado de la reconciliación: no hay nada con esa marca.
            if ($peticion->method() === 'GET') {
                return Http::response(['estado' => 'exito', 'datos' => ['datos' => []]], 200);
            }

            return Http::response(['estado' => 'exito', 'datos' => $documento], 201);
        });

        (new EmisorBoleta())->registrar(1);
        (new EmisorBoleta())->intentar(1);

        $caida = false;
        Db::run('UPDATE boletas_sunat SET proximo_intento = ? WHERE boleta_id = 1', ['2000-01-01 00:00:00']);

        $resumen = (new EmisorBoleta())->procesarCola();

        $fila = Db::one('SELECT * FROM boletas_sunat WHERE boleta_id = 1');

        $this->assertSame(1, $resumen['emitidas']);
        $this->assertSame('EMITIDA', $fila['estado']);
        $this->assertSame('B001-64', $fila['numero_completo']);
        $this->assertSame(987, (int) $fila['documento_id']);
    }

    // ── Nada de boletas duplicadas ante SUNAT ─────────────────────────────

    #[Test]
    public function tras_un_timeout_adopta_la_boleta_que_ya_existia_en_vez_de_crear_otra(): void
    {
        /*
         * La boleta SÍ se creó al otro lado: lo que se perdió fue la respuesta.
         * El reintento tiene que reconocerla por la marca `SAUNA-1` y
         * adoptarla. Si en vez de eso volviera a hacer POST, el sauna acabaría
         * con dos boletas ante SUNAT por un mismo cobro.
         */
        $caida = true;

        Http::fake(function ($peticion) use (&$caida) {
            if ($caida) {
                throw new \Illuminate\Http\Client\ConnectionException('timeout');
            }

            if ($peticion->method() === 'GET') {
                return Http::response([
                    'estado' => 'exito',
                    'datos'  => ['datos' => [[
                        'id' => 555, 'serie' => 'B001', 'correlativo' => '64',
                        'numero_completo' => 'B001-64', 'observacion' => 'SAUNA-1',
                        'sunat_status' => 'aceptado',
                    ]]],
                ], 200);
            }

            // Un POST aquí sería exactamente el fallo que esta prueba busca.
            return Http::response(['estado' => 'exito', 'datos' => ['id' => 999]], 201);
        });

        (new EmisorBoleta())->registrar(1);
        (new EmisorBoleta())->intentar(1);

        $this->assertSame(1, (int) Db::col('SELECT ambiguo FROM boletas_sunat WHERE boleta_id = 1'));

        $caida = false;
        Db::run('UPDATE boletas_sunat SET proximo_intento = ? WHERE boleta_id = 1', ['2000-01-01 00:00:00']);
        (new EmisorBoleta())->procesarCola();

        $fila = Db::one('SELECT * FROM boletas_sunat WHERE boleta_id = 1');

        $this->assertSame('ACEPTADA', $fila['estado']);
        $this->assertSame(555, (int) $fila['documento_id']);

        // Lo que confirma que no se creó una segunda: ni un solo POST.
        Http::assertNotSent(fn ($peticion) => $peticion->method() === 'POST');
    }

    #[Test]
    public function no_apunta_dos_veces_la_misma_venta(): void
    {
        Http::fake(fn () => throw new \Illuminate\Http\Client\ConnectionException('caída'));

        (new EmisorBoleta())->registrar(1);
        (new EmisorBoleta())->registrar(1);

        $this->assertSame(1, (int) Db::col('SELECT COUNT(*) FROM boletas_sunat WHERE boleta_id = 1'));
    }

    // ── El payload ────────────────────────────────────────────────────────

    #[Test]
    public function el_payload_nrus_no_lleva_igv_ni_tipo_de_afectacion(): void
    {
        $payload = ConstructorPayload::paraBoleta(1)['payload'];

        $this->assertArrayNotHasKey('tipo_operacion', $payload);

        foreach ($payload['items'] as $item) {
            $this->assertArrayNotHasKey('tip_afe_igv', $item);
            $this->assertArrayNotHasKey('porcentaje_igv', $item);
        }
    }

    #[Test]
    public function declara_accesos_consumos_servicios_y_penalidad(): void
    {
        $construido = ConstructorPayload::paraBoleta(1);
        $items = $construido['payload']['items'];

        $descripciones = array_column($items, 'descripcion');

        $this->assertContains('ACCESO ADULTO', $descripciones);
        $this->assertContains('CERVEZA PILSEN 650ML', $descripciones);
        $this->assertContains('DUCHA (SERVICIO)', $descripciones);
        // La penalidad no tiene línea en el ticket, pero sin ella las líneas no
        // sumarían lo cobrado y SUNAT rechaza.
        $this->assertContains('RECARGO POR PENALIDAD', $descripciones);

        // 2 accesos × 12 + 1 cerveza × 9 + 1 ducha × 5 + 3 de penalidad.
        $this->assertSame(41.0, $construido['total']);

        // Servicios y accesos como servicio, productos como unidad.
        $unidades = array_combine($descripciones, array_column($items, 'unidad'));
        $this->assertSame('ZZ', $unidades['ACCESO ADULTO']);
        $this->assertSame('NIU', $unidades['CERVEZA PILSEN 650ML']);
        $this->assertSame('ZZ', $unidades['DUCHA (SERVICIO)']);
    }

    #[Test]
    public function el_descuento_del_cobro_baja_el_total_declarado(): void
    {
        $construido = ConstructorPayload::paraBoleta(1, 5.0);

        $this->assertSame(36.0, $construido['total']);
        $this->assertSame(
            [['cod_tipo' => '02', 'monto' => 5.0]],
            $construido['payload']['descuentos_globales']
        );
    }

    #[Test]
    public function sin_dni_el_cliente_va_como_clientes_varios(): void
    {
        $payload = ConstructorPayload::paraBoleta(2)['payload'];

        $this->assertSame(
            ['tipo_doc' => '0', 'num_doc' => '-', 'razon_social' => 'CLIENTES VARIOS'],
            $payload['cliente']
        );
    }

    #[Test]
    public function con_dni_el_cliente_va_identificado(): void
    {
        $payload = ConstructorPayload::paraBoleta(1)['payload'];

        $this->assertSame('1', $payload['cliente']['tipo_doc']);
        $this->assertSame('46583291', $payload['cliente']['num_doc']);
        $this->assertSame('MARIA LOPEZ QUISPE', $payload['cliente']['razon_social']);
    }

    #[Test]
    public function las_perdidas_pierden_el_emoji_antes_de_llegar_al_xml(): void
    {
        $payload = ConstructorPayload::paraBoleta(2)['payload'];

        $descripciones = array_column($payload['items'], 'descripcion');

        $this->assertContains('PÉRDIDA: TOALLA', $descripciones,
            'el ⚠️ del ticket no pinta nada en un comprobante fiscal');
    }

    #[Test]
    public function la_fecha_declarada_es_la_del_cobro_y_no_la_de_hoy(): void
    {
        $payload = ConstructorPayload::paraBoleta(1)['payload'];

        $this->assertSame('2026-08-18', $payload['fecha_emision']);
    }

    // ── Respuestas de la API ──────────────────────────────────────────────

    #[Test]
    public function un_rechazo_de_sunat_queda_registrado_con_su_motivo(): void
    {
        Http::fake([
            'facturacion.test/api/v1/boletas' => Http::response([
                'estado' => 'exito',
                'datos'  => [
                    'id' => 42, 'serie' => 'B001', 'correlativo' => '64',
                    'sunat_status' => 'rechazado', 'sunat_code' => '2020',
                    'sunat_description' => 'Tipo de afectación no corresponde',
                ],
            ], 201),
        ]);

        (new EmisorBoleta())->registrar(1);
        (new EmisorBoleta())->intentar(1);

        $fila = Db::one('SELECT * FROM boletas_sunat WHERE boleta_id = 1');

        $this->assertSame('RECHAZADA', $fila['estado']);
        $this->assertSame('2020', $fila['sunat_code']);
    }

    #[Test]
    public function un_422_de_validacion_no_se_considera_ambiguo(): void
    {
        Http::fake([
            'facturacion.test/api/v1/boletas' => Http::response([
                'estado'  => 'error',
                'mensaje' => 'Error de validación',
                'errores' => ['items.0.unidad' => ['El campo unidad no es válido.']],
            ], 422),
        ]);

        (new EmisorBoleta())->registrar(1);
        (new EmisorBoleta())->intentar(1);

        $fila = Db::one('SELECT * FROM boletas_sunat WHERE boleta_id = 1');

        // La API validó y no creó nada: reintentar es seguro, reconciliar sobra.
        $this->assertSame(0, (int) $fila['ambiguo']);
        $this->assertStringContainsString('unidad', (string) $fila['ultimo_error']);
    }

    #[Test]
    public function con_la_facturacion_apagada_no_sale_ni_una_peticion(): void
    {
        config(['facturacion.enabled' => false]);
        Http::fake();

        (new EmisorBoleta())->registrar(1);
        (new EmisorBoleta())->intentar(1);

        $this->assertNull(Db::one('SELECT * FROM boletas_sunat WHERE boleta_id = 1'));
        Http::assertNothingSent();
    }

    #[Test]
    public function tras_agotar_los_intentos_queda_para_revision_manual(): void
    {
        Http::fake(fn () => throw new \Illuminate\Http\Client\ConnectionException('caída'));

        (new EmisorBoleta())->registrar(1);
        Db::run('UPDATE boletas_sunat SET intentos = 20 WHERE boleta_id = 1');

        (new EmisorBoleta())->procesarCola();

        $this->assertSame('AGOTADA', Db::col('SELECT estado FROM boletas_sunat WHERE boleta_id = 1'));
    }

    // ── Anulación ─────────────────────────────────────────────────────────

    #[Test]
    public function anular_una_boleta_aceptada_dentro_de_plazo_manda_resumen_de_anulacion(): void
    {
        $this->emitirYAceptar(1, documentoId: 500, emitidaHace: '-2 days');

        Http::fake([
            'facturacion.test/api/v1/resumenes' => Http::response([
                'estado' => 'exito',
                'datos'  => ['id_resumen' => 77, 'identifier' => 'RC-20260819-001'],
            ], 201),
        ]);

        (new \App\Support\Facturacion\AnuladorBoleta())->paraIngreso(10, 'Cliente devolvió el producto');

        $fila = Db::one('SELECT * FROM boletas_sunat WHERE boleta_id = 1');

        $this->assertSame('ANULACION_EN_PROCESO', $fila['estado']);
        $this->assertSame(77, (int) $fila['anulacion_resumen_id']);

        Http::assertSent(fn ($peticion) => str_contains($peticion->url(), '/resumenes')
            && $peticion['anular'][0]['id'] === 500
            && $peticion['anular'][0]['tipo_documento'] === '03');
    }

    #[Test]
    public function pasados_los_siete_dias_la_anulacion_exige_nota_de_credito(): void
    {
        $this->emitirYAceptar(1, documentoId: 500, emitidaHace: '-9 days');

        Http::fake();

        (new \App\Support\Facturacion\AnuladorBoleta())->paraIngreso(10, 'Error de digitación');

        $fila = Db::one('SELECT * FROM boletas_sunat WHERE boleta_id = 1');

        // El plazo de SUNAT es duro: pasado el día 7 el resumen ya no vale, y
        // mandarlo igualmente solo produce un rechazo que nadie mira.
        $this->assertSame('REQUIERE_NOTA_CREDITO', $fila['estado']);
        $this->assertStringContainsString('nota de crédito', (string) $fila['ultimo_error']);
        Http::assertNothingSent();
    }

    #[Test]
    public function una_boleta_que_nunca_salio_se_anula_sin_molestar_a_sunat(): void
    {
        Http::fake(fn () => throw new \Illuminate\Http\Client\ConnectionException('caída'));
        (new EmisorBoleta())->registrar(1);

        (new \App\Support\Facturacion\AnuladorBoleta())->paraIngreso(10, 'Cobro por error');

        $this->assertSame('ANULADA', Db::col('SELECT estado FROM boletas_sunat WHERE boleta_id = 1'));
    }

    /** Deja la boleta como si SUNAT ya la hubiera aceptado hace N días. */
    private function emitirYAceptar(int $boletaId, int $documentoId, string $emitidaHace): void
    {
        // Sin falsear nada: `registrar()` solo escribe en la base, no llama a
        // la API. Poner aquí un fake dejaría un stub que se acumularía con el
        // que instale cada prueba después.
        (new EmisorBoleta())->registrar($boletaId);

        Db::run('UPDATE boletas_sunat SET estado = ?, documento_id = ? WHERE boleta_id = ?',
            ['ACEPTADA', $documentoId, $boletaId]);

        // El plazo lo cuenta SUNAT desde la emisión de la boleta.
        Db::run('UPDATE boletas SET created_at = ? WHERE id = ?',
            [date('Y-m-d H:i:s', strtotime($emitidaHace)), $boletaId]);
    }

    // ── Esquema mínimo ────────────────────────────────────────────────────

    /**
     * Solo las tablas que toca el desglose de una venta, con los tipos justos.
     *
     * La boleta 1 es una cuenta completa: dos adultos, una cerveza, una ducha,
     * penalidad de 3 y cliente con DNI. La 2 es la venta de mostrador: sin
     * identificar, con una toalla perdida.
     */
    private function montarEsquema(): void
    {
        \Illuminate\Support\Facades\DB::statement('CREATE TABLE boletas (
            id INTEGER PRIMARY KEY, serie TEXT, numero INTEGER, ingreso_id INTEGER,
            cliente_nombre TEXT, cliente_dni TEXT, cliente_direccion TEXT,
            subtotal REAL, total REAL, cargo_perdida REAL DEFAULT 0, detalle_perdidas TEXT,
            created_at TEXT)');
        \Illuminate\Support\Facades\DB::statement('CREATE TABLE ingresos (
            id INTEGER PRIMARY KEY, subtotal_acceso REAL DEFAULT 0, subtotal_consumos REAL DEFAULT 0,
            subtotal_servicios REAL DEFAULT 0, penalidad REAL DEFAULT 0, descuento REAL DEFAULT 0,
            monto_pagado_inicio REAL DEFAULT 0, pagado_inicio INTEGER DEFAULT 0,
            cantidad_adultos INTEGER DEFAULT 0, cantidad_ninos INTEGER DEFAULT 0,
            cantidad_adolescentes INTEGER DEFAULT 0, cantidad_adolecentes INTEGER DEFAULT 0,
            cantidad_academia INTEGER DEFAULT 0, cantidad_adultos_mayores INTEGER DEFAULT 0,
            cantidad_senores INTEGER DEFAULT 0, cantidad_se_ores INTEGER DEFAULT 0)');
        \Illuminate\Support\Facades\DB::statement('CREATE TABLE consumos (
            id INTEGER PRIMARY KEY, ingreso_id INTEGER, producto_id INTEGER, tipo TEXT,
            cantidad REAL, precio_unitario REAL)');
        \Illuminate\Support\Facades\DB::statement('CREATE TABLE productos (id INTEGER PRIMARY KEY, nombre TEXT, tipo TEXT)');
        \Illuminate\Support\Facades\DB::statement('CREATE TABLE tarifas (id INTEGER PRIMARY KEY, categoria TEXT, precio REAL, activo INTEGER)');
        \Illuminate\Support\Facades\DB::statement('CREATE TABLE boletas_sunat (
            id INTEGER PRIMARY KEY AUTOINCREMENT, boleta_id INTEGER UNIQUE, estado TEXT DEFAULT "PENDIENTE",
            documento_id INTEGER, serie TEXT, correlativo TEXT, numero_completo TEXT,
            total_enviado REAL, referencia TEXT, sunat_status TEXT, sunat_code TEXT,
            sunat_description TEXT, payload TEXT, intentos INTEGER DEFAULT 0,
            proximo_intento TEXT, ultimo_error TEXT, ambiguo INTEGER DEFAULT 0,
            emitida_at TEXT, anulacion_resumen_id INTEGER)');

        \Illuminate\Support\Facades\DB::table('tarifas')->insert([
            ['id' => 1, 'categoria' => 'Adulto', 'precio' => 12.00, 'activo' => 1],
            ['id' => 2, 'categoria' => 'Ninos',  'precio' => 6.00,  'activo' => 1],
        ]);
        \Illuminate\Support\Facades\DB::table('productos')->insert([
            ['id' => 118, 'nombre' => 'CERVEZA PILSEN 650ML', 'tipo' => 'PRODUCTO'],
            ['id' => 7,   'nombre' => 'DUCHA',                'tipo' => 'SERVICIO'],
        ]);

        \Illuminate\Support\Facades\DB::table('ingresos')->insert([
            ['id' => 10, 'subtotal_acceso' => 24.00, 'subtotal_consumos' => 9.00,
             'subtotal_servicios' => 5.00, 'penalidad' => 3.00, 'cantidad_adultos' => 2],
            ['id' => 11, 'subtotal_acceso' => 12.00, 'subtotal_consumos' => 0.00,
             'subtotal_servicios' => 0.00, 'penalidad' => 0.00, 'cantidad_adultos' => 1],
        ]);
        \Illuminate\Support\Facades\DB::table('consumos')->insert([
            ['ingreso_id' => 10, 'producto_id' => 118, 'tipo' => 'VENTA',    'cantidad' => 1, 'precio_unitario' => 9.00],
            ['ingreso_id' => 10, 'producto_id' => 7,   'tipo' => 'SERVICIO', 'cantidad' => 1, 'precio_unitario' => 5.00],
        ]);
        \Illuminate\Support\Facades\DB::table('boletas')->insert([
            ['id' => 1, 'serie' => 'B001', 'numero' => 2010, 'ingreso_id' => 10,
             'cliente_nombre' => 'MARIA LOPEZ QUISPE', 'cliente_dni' => '46583291',
             'subtotal' => 34.75, 'total' => 41.00, 'cargo_perdida' => 0.00,
             'detalle_perdidas' => null, 'created_at' => '2026-08-18 21:15:00'],
            ['id' => 2, 'serie' => 'B001', 'numero' => 2011, 'ingreso_id' => 11,
             'cliente_nombre' => 'Cliente General', 'cliente_dni' => '',
             'subtotal' => 15.25, 'total' => 18.00, 'cargo_perdida' => 6.00,
             'detalle_perdidas' => '[{"nombre":"TOALLA","cantidad":1,"precio_unitario":6.00}]',
             'created_at' => '2026-08-18 22:40:00'],
        ]);
    }
}
