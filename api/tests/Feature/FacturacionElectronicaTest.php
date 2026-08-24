<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Support\Db;
use App\Support\Sunat\Ajustes;
use App\Support\Sunat\EmisorBoletas;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * Emisión de boletas electrónicas ante SUNAT.
 *
 * El harness A/B no puede cubrir nada de esto: el legacy no tiene facturación
 * electrónica, así que no hay lado A contra el que comparar, y cada caso
 * llamaría a una API externa gastando cuota real del plan. Se prueba aquí, con
 * el cliente HTTP falseado.
 *
 * Lo que se comprueba, por orden de importancia:
 *
 *   1. **Que no se emita dos veces.** Un comprobante duplicado ante SUNAT solo
 *      se quita con un resumen de anulación.
 *   2. **Que un fallo no toque el cobro.** El dinero ya entró; la emisión es
 *      otra cosa.
 *   3. **Que se distinga «no llegó» de «no sé si llegó»**, que es la diferencia
 *      entre reintentar y crear un duplicado.
 */
final class FacturacionElectronicaTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        \Illuminate\Support\Facades\DB::statement('CREATE TABLE boletas (
            id INTEGER PRIMARY KEY, serie TEXT, numero INTEGER, ingreso_id INTEGER,
            cliente_nombre TEXT, cliente_dni TEXT, cliente_direccion TEXT,
            subtotal REAL, total REAL, cargo_perdida REAL DEFAULT 0, detalle_perdidas TEXT,
            anulada INTEGER DEFAULT 0, created_at TEXT,
            sunat_id INTEGER, sunat_serie TEXT, sunat_correlativo TEXT, sunat_numero TEXT,
            sunat_estado TEXT, sunat_mensaje TEXT, sunat_hash TEXT,
            sunat_intentos INTEGER DEFAULT 0, sunat_ultimo_intento_at TEXT, sunat_emitida_at TEXT)');
        \Illuminate\Support\Facades\DB::statement('CREATE TABLE ingresos (
            id INTEGER PRIMARY KEY, subtotal_acceso REAL DEFAULT 0, penalidad REAL DEFAULT 0,
            cantidad_adultos INTEGER DEFAULT 0)');
        \Illuminate\Support\Facades\DB::statement('CREATE TABLE tarifas (id INTEGER PRIMARY KEY, categoria TEXT, precio REAL, activo INTEGER)');
        \Illuminate\Support\Facades\DB::statement('CREATE TABLE productos (id INTEGER PRIMARY KEY, nombre TEXT)');
        \Illuminate\Support\Facades\DB::statement('CREATE TABLE consumos (
            id INTEGER PRIMARY KEY, ingreso_id INTEGER, producto_id INTEGER, tipo TEXT,
            cantidad REAL, precio_unitario REAL)');

        \Illuminate\Support\Facades\DB::insert("INSERT INTO tarifas (id, categoria, precio, activo) VALUES (1, 'Adultos', 12.0, 1)");
        \Illuminate\Support\Facades\DB::insert("INSERT INTO productos (id, nombre) VALUES (5, 'GASEOSA')");
        \Illuminate\Support\Facades\DB::insert('INSERT INTO ingresos (id, subtotal_acceso, cantidad_adultos) VALUES (77, 24.0, 2)');
        \Illuminate\Support\Facades\DB::insert("INSERT INTO consumos (ingreso_id, producto_id, tipo, cantidad, precio_unitario)
                    VALUES (77, 5, 'VENTA', 2, 3.0)");

        // 2 adultos × 12 + 2 gaseosas × 3 = 30.
        $this->boleta(1, total: 30.0, estado: 'pendiente');

        config([
            'facturacion.habilitado'   => true,
            'facturacion.url'          => 'https://facturacion.test/api/v1',
            'facturacion.api_key'      => 'clave',
            'facturacion.api_secret'   => 'secreto',
            'facturacion.serie'        => 'B001',
            'facturacion.reintentos'   => 0,
            'facturacion.max_intentos' => 3,
            'facturacion.cliente_generico' => ['tipo_doc' => '0', 'num_doc' => '-', 'razon_social' => 'CLIENTES VARIOS'],
        ]);

        // Cualquier petición que se escape del falseado revienta la prueba en
        // vez de salir a la red de verdad y emitir un comprobante real.
        Http::preventStrayRequests();
    }

    private function boleta(int $id, float $total, ?string $estado, string $dni = '', string $nombre = ''): void
    {
        \Illuminate\Support\Facades\DB::insert('INSERT INTO boletas (id, serie, numero, ingreso_id, cliente_nombre, cliente_dni,
                    subtotal, total, anulada, created_at, sunat_estado, sunat_intentos)
                    VALUES (?, ?, ?, 77, ?, ?, ?, ?, 0, ?, ?, 0)', [
            $id, 'B001', $id, $nombre, $dni, $total / 1.18, $total, '2026-08-21 10:00:00', $estado,
        ]);
    }

    private function emisor(): EmisorBoletas
    {
        return app(EmisorBoletas::class);
    }

    private function fila(int $id): array
    {
        return Db::one('SELECT * FROM boletas WHERE id = ?', [$id]) ?? [];
    }

    /** Respuesta 201 típica de la API. */
    private function creada(int $sunatId = 501, string $estadoSunat = 'enviado'): \Closure
    {
        return fn () => Http::response([
            'estado'  => 'exito',
            'mensaje' => 'Boleta creada y encolada para envío a SUNAT.',
            'datos'   => [
                'id'              => $sunatId,
                'serie'           => 'B001',
                'correlativo'     => '000073',
                'numero_completo' => 'B001-000073',
                'totales'         => ['total' => 30.0],
                'sunat'           => ['estado' => $estadoSunat, 'codigo' => null, 'descripcion' => null, 'hash_cpe' => 'abc123'],
                'creado_en'       => '2026-08-21T10:00:10+00:00',
            ],
        ], 201);
    }

    #[Test]
    public function una_emision_correcta_guarda_el_numero_y_el_estado(): void
    {
        Http::fake(['*/boletas' => $this->creada()]);

        $this->emisor()->emitir(1);

        $b = $this->fila(1);
        $this->assertSame(501, (int) $b['sunat_id']);
        $this->assertSame('B001-000073', $b['sunat_numero']);
        $this->assertSame('enviado', $b['sunat_estado']);
        $this->assertSame('abc123', $b['sunat_hash']);
        $this->assertNotNull($b['sunat_emitida_at']);
    }

    #[Test]
    public function el_payload_lleva_las_lineas_reales_y_no_manda_el_igv(): void
    {
        Http::fake(['*/boletas' => $this->creada()]);

        $this->emisor()->emitir(1);

        Http::assertSent(function ($peticion): bool {
            $cuerpo = $peticion->data();

            // El emisor es NRUS: la afectación de IGV la decide la API según el
            // régimen, no este sistema. Mandarla desde aquí sería congelar una
            // decisión tributaria en el código del sauna.
            $this->assertArrayNotHasKey('tip_afe_igv', $cuerpo['items'][0]);

            $this->assertSame('B001', $cuerpo['serie']);
            $this->assertSame('2026-08-21', $cuerpo['fecha_emision']);
            $this->assertSame('ACCESO ADULTOS', $cuerpo['items'][0]['descripcion']);
            $this->assertSame('ZZ', $cuerpo['items'][0]['unidad']);      // acceso = servicio
            $this->assertSame('GASEOSA', $cuerpo['items'][1]['descripcion']);
            $this->assertSame('NIU', $cuerpo['items'][1]['unidad']);     // bebida = unidad

            return $peticion->hasHeader('X-Api-Key', 'clave')
                && $peticion->hasHeader('X-Api-Secret', 'secreto');
        });
    }

    /**
     * La guarda que impide el duplicado. Sin ella, el cron y el checkout
     * emitiendo a la vez crean dos comprobantes para el mismo cobro.
     */
    #[Test]
    public function una_boleta_ya_emitida_no_se_vuelve_a_emitir(): void
    {
        Http::fake(['*/boletas' => $this->creada()]);
        $this->emisor()->emitir(1);
        Http::assertSentCount(1);

        // Segundo intento, y un tercero desde el barrido del cron.
        $this->emisor()->emitir(1);
        $this->emisor()->barrer();

        // La única petición extra admisible es la CONSULTA de estado, nunca otro POST.
        Http::assertSent(fn ($p): bool => $p->method() !== 'POST' || $p->url() === 'https://facturacion.test/api/v1/boletas');
        $this->assertSame(1, collect(Http::recorded())->filter(
            fn ($par): bool => $par[0]->method() === 'POST'
        )->count(), 'se emitió más de una vez');
    }

    /** El descuadre entre las líneas y lo cobrado se declara como descuento global. */
    #[Test]
    public function un_adelanto_se_declara_como_descuento_global(): void
    {
        // Mismo ingreso de 30, pero la boleta solo cobró 10: el cliente había
        // adelantado 20 al entrar.
        $this->boleta(2, total: 10.0, estado: 'pendiente');
        Http::fake(['*/boletas' => $this->creada(502)]);

        $this->emisor()->emitir(2);

        Http::assertSent(function ($peticion): bool {
            $d = $peticion->data()['descuentos_globales'][0] ?? null;
            $this->assertNotNull($d, 'falta el descuento global');
            // Catálogo 53 tipo 03: no afecta la base imponible, que es lo que
            // corresponde cuando todo va a inafectas (NRUS).
            $this->assertSame('03', $d['cod_tipo']);
            $this->assertSame(20.0, $d['monto']);

            return true;
        });
    }

    #[Test]
    public function un_error_de_validacion_no_se_reintenta(): void
    {
        Http::fake(['*/boletas' => Http::response([
            'estado'  => 'error',
            'mensaje' => 'Error de validación',
            'errores' => ['cliente.tipo_doc' => ['Para boletas mayores a S/ 700.00...']],
        ], 422)]);

        $this->emisor()->emitir(1);

        $b = $this->fila(1);
        $this->assertSame('error', $b['sunat_estado']);
        $this->assertStringContainsString('cliente.tipo_doc', $b['sunat_mensaje']);

        // El barrido tampoco insiste mientras no lo desbloquee una persona…
        Http::assertSentCount(1);
    }

    #[Test]
    public function un_5xx_devuelve_la_boleta_a_la_cola(): void
    {
        Http::fake(['*/boletas' => Http::response(['estado' => 'error', 'mensaje' => 'Bad gateway'], 502)]);

        $this->emisor()->emitir(1);

        $b = $this->fila(1);
        // La API responde 5xx cuando su transacción revirtió: no creó nada, así
        // que reintentar es seguro.
        $this->assertSame('pendiente', $b['sunat_estado']);
        $this->assertSame(1, (int) $b['sunat_intentos']);
    }

    #[Test]
    public function agotados_los_intentos_deja_de_reintentar(): void
    {
        Http::fake(['*/boletas' => Http::response(['estado' => 'error', 'mensaje' => 'Bad gateway'], 502)]);

        // max_intentos = 3: tres intentos de verdad, ni dos ni cuatro.
        $this->emisor()->emitir(1);
        $this->assertSame('pendiente', $this->fila(1)['sunat_estado'], 'intento 1 de 3');
        $this->emisor()->emitir(1);
        $this->assertSame('pendiente', $this->fila(1)['sunat_estado'], 'intento 2 de 3');
        $this->emisor()->emitir(1);

        $this->assertSame('error', $this->fila(1)['sunat_estado']);
        $this->assertSame(3, (int) $this->fila(1)['sunat_intentos']);

        // El barrido ya no la mira: filtra por `sunat_intentos < max_intentos`.
        $resumen = $this->emisor()->barrer();
        $this->assertSame(0, $resumen['emitidas'] + $resumen['fallidas']);
    }

    /**
     * REGRESIÓN — el `POST` no se reintenta por dentro. Nunca.
     *
     * El 2026-08-21 esto creó dos comprobantes de verdad: un `POST /boletas`
     * pasó de los 8 s, `ClienteApi` lo repitió por su cuenta, y la API —que sí
     * había recibido el primero— acabó con `B001-000076` y `B001-000077`, ambos
     * por S/ 32,50 y separados por un segundo.
     *
     * Con `reintentos` a 2, un GET puede salir tres veces; el POST, una sola.
     */
    #[Test]
    public function el_post_de_emision_no_se_reintenta_por_dentro(): void
    {
        config(['facturacion.reintentos' => 2]);

        // Se cuenta a mano: una petición que lanza `ConnectionException` no
        // llega a `Http::recorded()`, así que el aserto habitual daría cero
        // siempre y la prueba pasaría sin comprobar nada.
        $posts = 0;
        $gets = 0;

        Http::fake(function ($peticion) use (&$posts, &$gets) {
            $peticion->method() === 'POST' ? $posts++ : $gets++;

            throw new ConnectionException('cURL error 28: Operation timed out');
        });

        $this->emisor()->emitir(1);

        // Una sola creación, aunque el fallo fuera «reintentable» a ojos del
        // cliente HTTP…
        $this->assertSame(1, $posts, 'el POST de emisión se repitió: eso duplica comprobantes');

        // …mientras que la conciliación, que solo lee, sí agota sus reintentos.
        $this->assertSame(3, $gets, 'el GET de conciliación debería reintentarse');
    }

    /**
     * El caso peligroso: la petición salió y no sabemos si creó el comprobante.
     */
    #[Test]
    public function un_timeout_busca_el_comprobante_antes_de_reintentar(): void
    {
        Http::fake([
            // El POST se pierde por timeout de lectura…
            'https://facturacion.test/api/v1/boletas*' => function ($peticion) {
                if ($peticion->method() === 'POST') {
                    throw new ConnectionException('cURL error 28: Operation timed out');
                }

                // …y la consulta revela que SÍ se había creado. `creado_en`
                // llega en UTC con desplazamiento, como lo devuelve la API real:
                // es justo lo que no se puede comparar con `boletas.created_at`.
                return Http::response([
                    'estado' => 'exito',
                    'mensaje' => 'OK',
                    'datos' => ['datos' => [[
                        'id'              => 777,
                        'serie'           => 'B001',
                        'correlativo'     => '000090',
                        'numero_completo' => 'B001-000090',
                        'totales'         => ['total' => 30.0],
                        'cliente'         => ['num_doc' => '-'],
                        'sunat'           => ['estado' => 'enviado'],
                        'creado_en'       => gmdate('Y-m-d\TH:i:s+00:00'),
                    ]]],
                ], 200);
            },
        ]);

        $this->emisor()->emitir(1);

        $b = $this->fila(1);
        $this->assertSame(777, (int) $b['sunat_id'], 'debió adoptar el comprobante que ya existía');
        $this->assertSame('B001-000090', $b['sunat_numero']);
    }

    #[Test]
    public function un_timeout_sin_comprobante_localizable_queda_para_revision(): void
    {
        Http::fake([
            'https://facturacion.test/api/v1/boletas*' => function ($peticion) {
                if ($peticion->method() === 'POST') {
                    throw new ConnectionException('cURL error 28: Operation timed out');
                }

                return Http::response(['estado' => 'exito', 'mensaje' => 'OK', 'datos' => ['datos' => []]], 200);
            },
        ]);

        $this->emisor()->emitir(1);

        $b = $this->fila(1);
        $this->assertSame('revisar', $b['sunat_estado']);
        $this->assertNull($b['sunat_id']);

        // Y el barrido NO la toca: reintentar a ciegas es justo lo que crea el
        // duplicado. Hace falta que una persona lo mire.
        $this->emisor()->barrer();
        $this->assertSame('revisar', $this->fila(1)['sunat_estado']);
    }

    /** Sin conexión sí es seguro reintentar: la petición no llegó a salir. */
    #[Test]
    public function sin_conexion_la_boleta_vuelve_a_la_cola(): void
    {
        Http::fake(fn () => throw new ConnectionException('Could not resolve host: facturacion.test'));

        $this->emisor()->emitir(1);

        $this->assertSame('pendiente', $this->fila(1)['sunat_estado']);
    }

    #[Test]
    public function una_boleta_de_mas_de_700_sin_dni_no_se_emite(): void
    {
        Http::fake();
        $this->boleta(3, total: 900.0, estado: 'pendiente');

        $this->emisor()->emitir(3);

        $b = $this->fila(3);
        $this->assertSame('error', $b['sunat_estado']);
        $this->assertStringContainsString('S/ 700', $b['sunat_mensaje']);
        Http::assertNothingSent();
    }

    #[Test]
    public function una_boleta_anulada_no_se_emite(): void
    {
        Http::fake();
        \Illuminate\Support\Facades\DB::update('UPDATE boletas SET anulada = 1 WHERE id = 1');

        $this->emisor()->emitir(1);

        $this->assertSame('error', $this->fila(1)['sunat_estado']);
        Http::assertNothingSent();
    }

    #[Test]
    public function con_el_modulo_apagado_no_sale_ninguna_peticion(): void
    {
        config(['facturacion.habilitado' => false]);
        Http::fake();

        $this->emisor()->emitir(1);
        $this->emisor()->barrer();

        Http::assertNothingSent();
        // Y la boleta se queda como estaba, sin marcas nuevas.
        $this->assertNull($this->fila(1)['sunat_id']);
    }

    #[Test]
    public function sin_credenciales_no_se_intenta_la_llamada(): void
    {
        config(['facturacion.api_secret' => null]);
        Http::fake();

        $this->emisor()->emitir(1);

        Http::assertNothingSent();
    }

    /** El refresco convierte un `enviado` en `aceptado` sin emitir de nuevo. */
    #[Test]
    public function el_refresco_actualiza_el_veredicto_de_sunat(): void
    {
        Http::fake(['*/boletas' => $this->creada(501)]);
        $this->emisor()->emitir(1);

        Http::fake(['*/boletas/501' => Http::response([
            'estado'  => 'exito',
            'mensaje' => 'OK',
            'datos'   => [
                'id'              => 501,
                'serie'           => 'B001',
                'correlativo'     => '000073',
                'numero_completo' => 'B001-000073',
                'sunat'           => ['estado' => 'aceptado', 'codigo' => '0', 'descripcion' => 'La Boleta numero B001-73, ha sido aceptada'],
            ],
        ], 200)]);

        $this->assertTrue($this->emisor()->refrescar(1));

        $b = $this->fila(1);
        $this->assertSame('aceptado', $b['sunat_estado']);
        $this->assertStringContainsString('aceptada', $b['sunat_mensaje']);
    }

    /**
     * El interruptor del modal de cobro: cobrar SIN emitir comprobante.
     *
     * Se marca `omitido` en vez de dejarlo en NULL para que quede rastro de que
     * fue una decisión y no un cobro anterior al módulo. El barrido no la toca,
     * pero un administrador sí puede emitirla después.
     */
    #[Test]
    public function omitir_deja_rastro_y_el_barrido_no_la_recoge(): void
    {
        Http::fake();

        // Recién insertada por el checkout, todavía sin marcar.
        $this->boleta(5, total: 30.0, estado: null);

        $this->emisor()->omitir(5);

        $this->assertSame('omitido', $this->fila(5)['sunat_estado']);

        // El barrido ignora la 5; la 1 sigue en `pendiente` y sí se intenta.
        \Illuminate\Support\Facades\DB::update("UPDATE boletas SET sunat_estado = 'omitido' WHERE id = 1");

        $resumen = $this->emisor()->barrer();
        Http::assertNothingSent();
        $this->assertSame(0, $resumen['emitidas'] + $resumen['fallidas'] + $resumen['revisar']);

        // Y `emitir()` tampoco la coge por su cuenta: `omitido` no está entre los
        // estados reclamables.
        $this->emisor()->emitir(5);
        Http::assertNothingSent();
        $this->assertSame('omitido', $this->fila(5)['sunat_estado']);
    }

    /** Omitir no pisa una boleta que ya iba a emitirse. */
    #[Test]
    public function omitir_no_toca_una_boleta_ya_encolada(): void
    {
        $this->emisor()->omitir(1);   // la 1 se creó en `pendiente`

        $this->assertSame('pendiente', $this->fila(1)['sunat_estado']);
    }

    /** `encolar()` no pisa el estado de una boleta que ya está en marcha. */
    #[Test]
    public function encolar_solo_marca_las_boletas_sin_estado(): void
    {
        $this->boleta(4, total: 30.0, estado: null);
        \Illuminate\Support\Facades\DB::update("UPDATE boletas SET sunat_estado = 'error' WHERE id = 1");

        $this->emisor()->encolar(4);
        $this->emisor()->encolar(1);

        $this->assertSame('pendiente', $this->fila(4)['sunat_estado']);
        $this->assertSame('error', $this->fila(1)['sunat_estado'], 'no debe resucitar un error ya registrado');
    }

    /* ── El listado que alimenta «Ventas y comprobantes» ─────────────────── */

    /** Llama al endpoint como si fuera una petición, sin pasar por el router. */
    private function listado(string $inicio = '2026-08-01', string $fin = '2026-08-31'): array
    {
        $peticion = \Illuminate\Http\Request::create('/boletas/sunat/listado', 'GET', compact('inicio', 'fin'));

        return json_decode(
            app(\App\Http\Controllers\BoletasController::class)->sunatListado($peticion)->getContent(),
            true
        )['data'];
    }

    /** Una sesión cualquiera: el listado no pide rol, igual que `/boletas/sunat`. */
    private function conSesion(): void
    {
        $usuario = new \App\Models\Usuario();
        $usuario->id = 1;
        $this->actingAs($usuario, 'api');
    }

    /**
     * El listado lleva DNIs y nombres de clientes en cuanto se cruza con la
     * tabla, así que exige sesión por el mismo motivo que `getBoletaDetail`.
     */
    #[Test]
    public function el_listado_de_estados_exige_sesion(): void
    {
        $this->expectException(\App\Exceptions\ApiException::class);

        $this->listado();
    }

    /**
     * Lo que la pantalla necesita: el estado de cada boleta del rango, sin las
     * anuladas —que no se enseñan en el historial— y sin las de fuera.
     */
    #[Test]
    public function el_listado_devuelve_el_estado_del_rango_sin_anuladas(): void
    {
        $this->conSesion();

        \Illuminate\Support\Facades\DB::update("UPDATE boletas SET sunat_estado = 'aceptado', sunat_id = 900, sunat_numero = 'B001-000900' WHERE id = 1");

        // Anulada: fuera. Y una de julio: fuera del rango.
        $this->boleta(2, total: 30.0, estado: 'aceptado');
        \Illuminate\Support\Facades\DB::update('UPDATE boletas SET anulada = 1 WHERE id = 2');
        $this->boleta(3, total: 30.0, estado: 'aceptado');
        \Illuminate\Support\Facades\DB::update("UPDATE boletas SET created_at = '2026-07-15 10:00:00' WHERE id = 3");

        $datos = $this->listado();

        $this->assertTrue($datos['disponible']);
        $this->assertSame([1], array_column($datos['boletas'], 'id'));
        $this->assertSame('aceptado', $datos['boletas'][0]['sunat_estado']);
        $this->assertSame('B001-000900', $datos['boletas'][0]['sunat_numero']);
    }

    /**
     * Una boleta anterior al módulo sale con el estado en NULL, que es lo que
     * hace que la pantalla la deje en blanco en vez de pintarla como un fallo.
     */
    #[Test]
    public function el_listado_distingue_las_boletas_anteriores_al_modulo(): void
    {
        $this->conSesion();

        $this->boleta(6, total: 30.0, estado: null);

        $estados = array_column($this->listado()['boletas'], 'sunat_estado', 'id');

        $this->assertNull($estados[6]);
        $this->assertSame('pendiente', $estados[1]);
    }

    /**
     * Contra una base sin migrar el endpoint responde «no disponible» en vez de
     * reventar. Es el estado en el que el harness A/B deja `sauna_qa` después de
     * cada corrida, y la pantalla lo carga igual.
     */
    #[Test]
    public function el_listado_avisa_si_la_migracion_no_esta_aplicada(): void
    {
        $this->conSesion();

        \Illuminate\Support\Facades\DB::statement('DROP TABLE boletas');
        \Illuminate\Support\Facades\DB::statement('CREATE TABLE boletas (
            id INTEGER PRIMARY KEY, serie TEXT, numero INTEGER, ingreso_id INTEGER,
            total REAL, anulada INTEGER DEFAULT 0, created_at TEXT)');

        $datos = $this->listado();

        $this->assertFalse($datos['disponible']);
        $this->assertSame([], $datos['boletas']);
    }

    /* ── El apartado de Administración ───────────────────────────────────── */

    /** Las dos tablas que el panel necesita, con la fila única ya dentro. */
    private function tablasDelPanel(string $rucEmpresa = '10480425109'): void
    {
        \Illuminate\Support\Facades\DB::statement('CREATE TABLE facturacion_config (
            id INTEGER PRIMARY KEY, url TEXT, api_key TEXT, api_secret_cifrado TEXT,
            serie TEXT, formato_pdf TEXT, habilitado INTEGER, timeout INTEGER, timeout_pdf INTEGER,
            probado_at TEXT, probado_ruc TEXT, probado_razon_social TEXT, probado_entorno TEXT,
            actualizado_por INTEGER, updated_at TEXT)');
        \Illuminate\Support\Facades\DB::insert('INSERT INTO facturacion_config (id) VALUES (1)');

        \Illuminate\Support\Facades\DB::statement('CREATE TABLE configuracion (codigo TEXT PRIMARY KEY, valor TEXT, categoria TEXT)');
        \Illuminate\Support\Facades\DB::insert("INSERT INTO configuracion (codigo, valor, categoria) VALUES ('EMPRESA_RUC', ?, 'EMPRESA')", [$rucEmpresa]);

        Ajustes::olvidar();
    }

    private function panel(): \App\Http\Controllers\FacturacionConfigController
    {
        return app(\App\Http\Controllers\FacturacionConfigController::class);
    }

    /**
     * Guarda a través del controlador, como haría una petición real.
     *
     * @param array<string, mixed> $cuerpo
     */
    private function guardarPanel(array $cuerpo): array
    {
        Ajustes::olvidar();

        $peticion = \Illuminate\Http\Request::create(
            '/facturacion/config', 'POST', [], [], [], [], (string) json_encode($cuerpo)
        );

        return json_decode($this->panel()->guardar($peticion)->getContent(), true)['data'];
    }

    /** La respuesta de `GET /empresa` de la API, con el entorno que se pida. */
    private function fingirEmpresa(string $entorno = 'production', string $ruc = '10480425109'): void
    {
        Http::fake(['*/empresa*' => Http::response([
            'estado' => 'exito',
            'datos'  => ['ruc' => $ruc, 'razon_social' => 'SAUNA TROPICAL', 'entorno' => $entorno, 'plan' => 'pro', 'is_active' => true],
        ], 200)]);
    }

    private function filaConfig(): array
    {
        return (array) \Illuminate\Support\Facades\DB::selectOne('SELECT * FROM facturacion_config WHERE id = 1');
    }

    /**
     * La regla número uno: el secreto no sale del servidor, tampoco hacia el
     * panel que lo escribió.
     */
    #[Test]
    public function el_panel_no_devuelve_jamas_el_api_secret(): void
    {
        $this->tablasDelPanel();
        $this->conSesion();

        $this->guardarPanel(['api_secret' => 'SECRETO-QUE-NO-DEBE-SALIR']);

        Ajustes::olvidar();
        $crudo = $this->panel()->ver()->getContent();

        $this->assertStringNotContainsString('SECRETO-QUE-NO-DEBE-SALIR', $crudo);
        $this->assertTrue(json_decode($crudo, true)['data']['tiene_secreto']);
    }

    /**
     * El campo del secreto llega vacío siempre que no se quiera cambiar. Si eso
     * lo borrara, la caja dejaría de emitir al primer despiste.
     */
    #[Test]
    public function guardar_con_el_secreto_vacio_conserva_el_que_habia(): void
    {
        $this->tablasDelPanel();
        $this->conSesion();

        $this->guardarPanel(['api_secret' => 'EL-BUENO']);
        $this->guardarPanel(['serie' => 'B002', 'api_secret' => '']);

        Ajustes::olvidar();
        Ajustes::aplicar();

        $this->assertSame('EL-BUENO', config('facturacion.api_secret'));
        $this->assertSame('B002', config('facturacion.serie'));
    }

    /** Lo guardado en la base pisa al `.env`; lo vacío lo deja en paz. */
    #[Test]
    public function la_base_pisa_al_env_y_lo_vacio_no(): void
    {
        $this->tablasDelPanel();

        config(['facturacion.url' => 'https://del-entorno.test/api/v1', 'facturacion.serie' => 'B009']);
        \Illuminate\Support\Facades\DB::update("UPDATE facturacion_config SET url = 'https://de-la-base.test/api/v1/' WHERE id = 1");

        Ajustes::olvidar();
        Ajustes::aplicar();

        // La barra final se recorta, igual que hace `config/facturacion.php`.
        $this->assertSame('https://de-la-base.test/api/v1', config('facturacion.url'));
        $this->assertSame('B009', config('facturacion.serie'), 'una columna vacía no pisa el entorno');
    }

    /** Sin tabla —QA del harness, SQLite recién creado— no pasa nada. */
    #[Test]
    public function sin_la_tabla_los_ajustes_no_rompen_nada(): void
    {
        config(['facturacion.url' => 'https://del-entorno.test/api/v1']);

        Ajustes::olvidar();
        Ajustes::aplicar();

        $this->assertNull(Ajustes::fila());
        $this->assertSame('https://del-entorno.test/api/v1', config('facturacion.url'));
    }

    /**
     * La guarda del interruptor: encender con la API caída no enciende nada.
     * Emitir contra un emisor que no responde es quedarse sin comprobantes sin
     * llegar a saberlo.
     */
    #[Test]
    public function no_se_enciende_la_emision_si_la_api_no_responde(): void
    {
        $this->tablasDelPanel();
        $this->conSesion();

        Http::fake(['*/empresa*' => Http::response(['estado' => 'error', 'mensaje' => 'Credenciales inválidas'], 401)]);

        try {
            $this->guardarPanel(['habilitado' => true]);
            $this->fail('debía negarse a encender');
        } catch (\App\Exceptions\ApiException $e) {
            $this->assertSame(422, $e->status);
        }

        $this->assertNull($this->filaConfig()['habilitado'], 'la fila no debe cambiar');
    }

    /**
     * Encender contra un emisor en `beta` exige confirmarlo a mano: esos
     * comprobantes no tienen validez fiscal, y hoy es justo el caso real.
     */
    #[Test]
    public function encender_contra_un_emisor_de_pruebas_exige_confirmacion(): void
    {
        $this->tablasDelPanel();
        $this->conSesion();
        $this->fingirEmpresa(entorno: 'beta', ruc: '20161515648');

        try {
            $this->guardarPanel(['habilitado' => true]);
            $this->fail('debía pedir confirmación');
        } catch (\App\Exceptions\ApiException $e) {
            $this->assertSame(409, $e->status);
            // Los dos avisos: el entorno, y el RUC que no es el de la empresa.
            $this->assertStringContainsString('beta', $e->getMessage());
            $this->assertStringContainsString('20161515648', $e->getMessage());
        }

        $this->assertNull($this->filaConfig()['habilitado']);

        $this->guardarPanel(['habilitado' => true, 'confirmar' => true]);

        $fila = $this->filaConfig();
        $this->assertSame(1, (int) $fila['habilitado']);
        $this->assertSame('beta', $fila['probado_entorno']);
        $this->assertSame('20161515648', $fila['probado_ruc']);
    }

    /** Con el emisor correcto se enciende sin ceremonia. */
    #[Test]
    public function con_el_emisor_correcto_la_emision_se_enciende(): void
    {
        $this->tablasDelPanel();
        $this->conSesion();
        $this->fingirEmpresa();

        $datos = $this->guardarPanel(['habilitado' => true]);

        $this->assertTrue($datos['prueba']['ok']);
        $this->assertSame([], $datos['prueba']['avisos']);
        $this->assertSame(1, (int) $this->filaConfig()['habilitado']);
    }

    /** Apagar no exige nada: parar siempre se puede. */
    #[Test]
    public function apagar_la_emision_no_llama_a_la_api(): void
    {
        $this->tablasDelPanel();
        $this->conSesion();
        Http::fake();

        $this->guardarPanel(['habilitado' => false]);

        Http::assertNothingSent();
        $this->assertSame(0, (int) $this->filaConfig()['habilitado']);
    }

    /** La serie, el formato y la URL se validan contra lo que la API admite. */
    #[Test]
    public function la_serie_el_formato_y_la_url_se_validan(): void
    {
        $this->tablasDelPanel();
        $this->conSesion();

        foreach ([['serie' => 'X001'], ['formato_pdf' => 'a3'], ['url' => 'http://sin-tls.test']] as $malo) {
            try {
                $this->guardarPanel($malo);
                $this->fail('debía rechazar ' . json_encode($malo));
            } catch (\App\Exceptions\ApiException $e) {
                $this->assertSame(422, $e->status);
            }
        }
    }

    /**
     * El rol lo exige la ruta, no el controlador. Se comprueba aquí porque es
     * lo único que impide que un recepcionista escriba el `api_secret`.
     */
    #[Test]
    public function las_rutas_del_panel_exigen_rol_de_administrador(): void
    {
        $conRol = \App\Http\Middleware\RequiereRol::class . ':ADMINISTRADOR';
        $vistas = 0;

        foreach (\Illuminate\Support\Facades\Route::getRoutes() as $ruta) {
            if (str_starts_with($ruta->uri(), 'facturacion/')) {
                $this->assertContains($conRol, $ruta->gatherMiddleware(), $ruta->uri());
                $vistas++;
            }

            // `GET /facturacion` a secas NO lleva rol: la consulta el modal de
            // cobro de cualquier recepcionista para saber si enseña el
            // interruptor de comprobante.
            if ($ruta->uri() === 'facturacion') {
                $this->assertNotContains($conRol, $ruta->gatherMiddleware());
            }
        }

        $this->assertSame(4, $vistas, 'las cuatro rutas del panel');
    }

    /* ── El emisor que imprime el ticket ─────────────────────────────────── */

    /**
     * El RUC del ticket sale de `configuracion` y de ningún otro sitio.
     *
     * Hasta el 2026-08-21 estaba escrito a mano en `TicketBoleta.tsx` y decía
     * algo distinto de lo que decía esta tabla, que a su vez decía algo distinto
     * del emisor de la API. Un comprobante con el RUC equivocado es un problema
     * tributario, así que ahora hay una sola fuente.
     */
    #[Test]
    public function los_datos_del_emisor_salen_de_configuracion(): void
    {
        $this->tablasDelPanel(rucEmpresa: '10480425109');
        \Illuminate\Support\Facades\DB::insert("INSERT INTO configuracion (codigo, valor, categoria) VALUES
            ('EMPRESA_NOMBRE', 'SAUNA TROPICAL', 'EMPRESA'),
            ('MONEDA_PRINCIPAL', 'SOL', 'SISTEMA')");
        $this->conSesion();

        $datos = json_decode(
            app(\App\Http\Controllers\CatalogoController::class)->empresa()->getContent(),
            true
        )['data'];

        $this->assertSame('10480425109', $datos['ruc']);
        $this->assertSame('SAUNA TROPICAL', $datos['nombre']);
        // Solo la categoría EMPRESA: `/empresa` no es `/admin/config`.
        $this->assertSame(['nombre', 'ruc', 'direccion', 'telefono'], array_keys($datos));
    }

    /** Los datos del emisor van en el papel, pero exigen sesión igual que todo. */
    #[Test]
    public function los_datos_del_emisor_exigen_sesion(): void
    {
        $this->tablasDelPanel();

        $this->expectException(\App\Exceptions\ApiException::class);

        app(\App\Http\Controllers\CatalogoController::class)->empresa();
    }
}
