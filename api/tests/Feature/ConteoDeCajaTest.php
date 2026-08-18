<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Exceptions\ApiException;
use App\Http\Controllers\SesionCajaController;
use App\Models\Usuario;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * El recuento de caja se graba una sola vez y no se puede revisar.
 *
 * Es la pieza que sostiene el cierre a ciegas. Sin ella, el cajero podía
 * cancelar tras ver el esperado y volver a empezar con otra cifra; con ella, el
 * primer recuento queda anclado en el servidor y `cerrar()` usa ese, ignore lo
 * que le manden en el cuerpo.
 *
 * Se prueba la SECUENCIA completa —contar, recontar, cerrar—, que es justo lo
 * que el harness A/B no puede cubrir: restaura la base entre casos, así que cada
 * petición arranca de cero y el estado compartido se pierde.
 *
 * El esquema se monta a mano sobre sqlite en memoria: solo las cuatro tablas que
 * toca la fórmula, con los tipos justos. Es más código que usar migraciones,
 * pero deja a la vista qué entra en el cálculo del efectivo esperado.
 */
final class ConteoDeCajaTest extends TestCase
{
    private SesionCajaController $controlador;

    protected function setUp(): void
    {
        parent::setUp();

        DB::statement('CREATE TABLE sesiones_caja (
            id INTEGER PRIMARY KEY, usuario_id INTEGER, monto_inicial REAL, monto_final REAL,
            total_ingresos_efectivo REAL DEFAULT 0, total_ingresos_yape REAL DEFAULT 0,
            total_egresos REAL DEFAULT 0, diferencia REAL, fecha_apertura TEXT, fecha_cierre TEXT,
            estado TEXT, notas_apertura TEXT, notas_cierre TEXT)');
        DB::statement('CREATE TABLE boletas (
            id INTEGER PRIMARY KEY, sesion_caja_id INTEGER, monto_efectivo REAL, monto_yape REAL,
            anulada INTEGER DEFAULT 0)');
        DB::statement('CREATE TABLE caja_movimientos (
            id INTEGER PRIMARY KEY, sesion_caja_id INTEGER, tipo TEXT, monto REAL)');
        DB::statement('CREATE TABLE roles (id INTEGER PRIMARY KEY, nombre TEXT, activo INTEGER)');
        DB::statement('CREATE TABLE usuario_roles (id INTEGER PRIMARY KEY, usuario_id INTEGER, rol_id INTEGER)');

        // Caja del usuario 1 (el que el legacy tiene cableado) con 100 de fondo.
        DB::insert("INSERT INTO sesiones_caja (id, usuario_id, monto_inicial, estado) VALUES (1, 1, 100.0, 'ABIERTA')");
        // Una venta de 50 en efectivo y otra de 30 por Yape: el Yape NO cuenta.
        DB::insert('INSERT INTO boletas (sesion_caja_id, monto_efectivo, monto_yape, anulada) VALUES (1, 50.0, 0.0, 0), (1, 0.0, 30.0, 0)');

        DB::insert("INSERT INTO roles (id, nombre, activo) VALUES (1, 'ADMINISTRADOR', 1), (3, 'RECEPCIONISTA', 1)");
        DB::insert('INSERT INTO usuario_roles (usuario_id, rol_id) VALUES (9701, 1), (9703, 3)');

        $this->controlador = new SesionCajaController();
    }

    /** El efectivo esperado de este montaje: 100 + 50 = 150. El Yape queda fuera. */
    private const ESPERADO = 150.0;

    private function contar(float $monto): array
    {
        $peticion = Request::create('/caja/contar', 'POST', [], [], [], [], json_encode(['monto_contado' => $monto]));

        return json_decode($this->controlador->contar($peticion)->getContent(), true)['data'];
    }

    private function autenticar(int $usuarioId): void
    {
        $u = new Usuario();
        $u->id = $usuarioId;
        $this->actingAs($u, 'api');
    }

    public function test_el_yape_no_cuenta_como_efectivo_esperado(): void
    {
        $r = $this->contar(150);

        $this->assertSame(self::ESPERADO, (float) $r['monto_esperado']);
        // Si el Yape contara, el esperado sería 180 y esto daría 0.
        $this->assertSame(0.0, (float) $r['diferencia']);
        $this->assertSame(30.0, (float) $r['detalle']['ventas_yape']);
    }

    public function test_el_primer_conteo_queda_grabado(): void
    {
        $r = $this->contar(130);

        $this->assertSame(130.0, (float) $r['monto_contado']);
        $this->assertSame(-20.0, (float) $r['diferencia']);
        $this->assertFalse($r['ya_registrado']);
        $this->assertSame(130.0, (float) DB::selectOne('SELECT monto_final FROM sesiones_caja WHERE id = 1')->monto_final);
    }

    /** El caso que motivó todo esto: ver el descuadre y querer rehacer el conteo. */
    public function test_recontar_devuelve_el_primer_numero(): void
    {
        $this->contar(130);
        $segundo = $this->contar(150);

        $this->assertSame(130.0, (float) $segundo['monto_contado'], 'el recuento no debe poder revisarse');
        $this->assertSame(-20.0, (float) $segundo['diferencia']);
        $this->assertTrue($segundo['ya_registrado']);
    }

    public function test_cerrar_ignora_el_monto_del_cuerpo(): void
    {
        $this->contar(130);

        $peticion = Request::create('/caja/cerrar', 'POST', [], [], [], [],
            json_encode(['monto_final' => 150, 'notas_cierre' => 'intento de cuadrar']));
        $this->controlador->cerrar($peticion);

        $s = DB::selectOne('SELECT monto_final, diferencia, estado FROM sesiones_caja WHERE id = 1');
        $this->assertSame(130.0, (float) $s->monto_final, 'debe prevalecer el conteo grabado');
        $this->assertSame(-20.0, (float) $s->diferencia);
        $this->assertSame('CERRADA', $s->estado);
    }

    public function test_cerrar_congela_el_desglose(): void
    {
        $this->contar(150);
        $this->controlador->cerrar(Request::create('/caja/cerrar', 'POST', [], [], [], [], json_encode([])));

        $s = DB::selectOne('SELECT total_ingresos_efectivo, total_ingresos_yape, total_egresos FROM sesiones_caja WHERE id = 1');
        $this->assertSame(50.0, (float) $s->total_ingresos_efectivo);
        // Se guarda como dato informativo aunque no entre en el esperado.
        $this->assertSame(30.0, (float) $s->total_ingresos_yape);
        $this->assertSame(0.0, (float) $s->total_egresos);
    }

    public function test_reabrir_el_conteo_exige_administrador(): void
    {
        $this->contar(130);
        $this->autenticar(9703); // solo RECEPCIONISTA

        try {
            $this->controlador->reabrirConteo();
            $this->fail('un recepcionista no debería poder reabrir el conteo');
        } catch (ApiException $e) {
            $this->assertSame(403, $e->status);
        }

        $this->assertSame(130.0, (float) DB::selectOne('SELECT monto_final FROM sesiones_caja WHERE id = 1')->monto_final);
    }

    public function test_un_administrador_reabre_y_se_puede_recontar(): void
    {
        $this->contar(1500); // dedazo: 1500 en vez de 150
        $this->autenticar(9701);

        $this->controlador->reabrirConteo();
        $this->assertNull(DB::selectOne('SELECT monto_final FROM sesiones_caja WHERE id = 1')->monto_final);

        $r = $this->contar(150);
        $this->assertSame(150.0, (float) $r['monto_contado']);
        $this->assertFalse($r['ya_registrado']);
    }

    public function test_sin_token_no_se_puede_reabrir(): void
    {
        $this->contar(130);

        try {
            $this->controlador->reabrirConteo();
            $this->fail('sin autenticar no debería poder reabrirse');
        } catch (ApiException $e) {
            $this->assertSame(401, $e->status);
        }
    }
}
