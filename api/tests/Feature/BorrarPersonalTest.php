<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Exceptions\ApiException;
use App\Http\Controllers\UserController;
use App\Models\Usuario;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * El borrado de personal no puede romper el rastro del dinero.
 *
 * `usuarios` no tiene ni una FOREIGN KEY apuntándola en el esquema real, así que
 * MySQL dejaría borrar sin rechistar al cajero que abrió cincuenta cajas y firmó
 * mil boletas: sus sesiones y sus comprobantes quedarían colgando de un id que ya
 * no existe. La comprobación de rastro es lo único que lo impide, y por eso se
 * prueba aquí y no solo en el harness A/B —que compara contra un legacy sin este
 * endpoint y por tanto no puede fijar nada de esto—.
 *
 * El esquema se monta a mano sobre sqlite en memoria, igual que en
 * `ConteoDeCajaTest`: solo las tablas que la comprobación consulta.
 */
final class BorrarPersonalTest extends TestCase
{
    private UserController $controlador;

    /** Los ocho sitios donde un empleado deja rastro, con su columna. */
    private const RASTRO = [
        'ingresos'            => 'usuario_id',
        'boletas'             => 'usuario_id',
        'sesiones_caja'       => 'usuario_id',
        'caja_movimientos'    => 'usuario_id',
        'historial_stock'     => 'usuario_id',
        'asistencias'         => 'usuario_id',
        'perdidas'            => 'responsable_id',
        'solicitudes_ajustes' => 'usuario_id',
    ];

    protected function setUp(): void
    {
        parent::setUp();

        DB::statement('CREATE TABLE usuarios (
            id INTEGER PRIMARY KEY, username TEXT, password_hash TEXT, nombre_completo TEXT,
            pin_code TEXT, foto_perfil TEXT, activo INTEGER DEFAULT 1, disponible INTEGER DEFAULT 1,
            created_at TEXT)');
        DB::statement('CREATE TABLE usuario_roles (id INTEGER PRIMARY KEY, usuario_id INTEGER, rol_id INTEGER)');

        foreach (self::RASTRO as $tabla => $columna) {
            DB::statement("CREATE TABLE $tabla (id INTEGER PRIMARY KEY, $columna INTEGER)");
        }

        // 9701 es quien llama (administrador). 9702 no ha hecho nada todavía.
        DB::insert("INSERT INTO usuarios (id, username, nombre_completo) VALUES
            (9701, 'jefa', 'LA JEFA'), (9702, 'nuevo', 'RECIÉN CONTRATADO')");
        DB::insert('INSERT INTO usuario_roles (usuario_id, rol_id) VALUES (9702, 3)');

        $this->controlador = new UserController();
        $this->autenticar(9701);
    }

    private function autenticar(int $usuarioId): void
    {
        $u = new Usuario();
        $u->id = $usuarioId;
        $this->actingAs($u, 'api');
    }

    private function borrar(?int $id): array
    {
        // El id viaja en la QUERY STRING, no en el cuerpo: el controlador lo lee
        // con `$request->query('id')`, igual que `update()` y `toggleActivo()`.
        $uri = '/admin/users/delete' . ($id === null ? '' : "?id=$id");
        $peticion = Request::create($uri, 'POST');

        return json_decode($this->controlador->destroy($peticion)->getContent(), true);
    }

    /** Ejecuta el borrado y devuelve la excepción que lanzó. */
    private function borrarEsperandoError(?int $id): ApiException
    {
        try {
            $this->borrar($id);
        } catch (ApiException $e) {
            return $e;
        }

        $this->fail('se esperaba un ApiException y no se lanzó ninguno');
    }

    public function test_borra_al_empleado_sin_rastro_y_sus_roles(): void
    {
        $r = $this->borrar(9702);

        $this->assertSame('Usuario eliminado', $r['data']['message']);
        $this->assertNull(DB::selectOne('SELECT id FROM usuarios WHERE id = 9702'));
        $this->assertNull(DB::selectOne('SELECT id FROM usuario_roles WHERE usuario_id = 9702'));
        // El que llama sigue ahí: el DELETE no barre de más.
        $this->assertNotNull(DB::selectOne('SELECT id FROM usuarios WHERE id = 9701'));
    }

    /**
     * El caso que justifica todo el endpoint: cada una de las ocho tablas debe
     * bloquear por sí sola. Si alguien añade una novena referencia y se olvida de
     * `rastroDe()`, este test no lo verá —pero al menos ninguna de las ocho puede
     * caerse sin que salte.
     */
    public function test_una_sola_fila_en_cualquier_tabla_bloquea_el_borrado(): void
    {
        foreach (self::RASTRO as $tabla => $columna) {
            DB::insert("INSERT INTO $tabla ($columna) VALUES (9702)");

            $e = $this->borrarEsperandoError(9702);

            $this->assertSame(409, $e->status, "$tabla debería bloquear el borrado");
            $this->assertSame([$tabla => 1], $e->details['historial']);
            $this->assertNotNull(DB::selectOne('SELECT id FROM usuarios WHERE id = 9702'), "$tabla: el usuario no debe borrarse");

            DB::delete("DELETE FROM $tabla");
        }
    }

    /** El detalle enumera TODAS las tablas con rastro, no solo la primera. */
    public function test_el_409_enumera_todo_el_historial(): void
    {
        DB::insert('INSERT INTO boletas (usuario_id) VALUES (9702), (9702), (9702)');
        DB::insert('INSERT INTO sesiones_caja (usuario_id) VALUES (9702)');

        $e = $this->borrarEsperandoError(9702);

        $this->assertSame(['boletas' => 3, 'sesiones_caja' => 1], $e->details['historial']);
    }

    /** Sin esto, el último administrador puede dejar el sistema sin acceso. */
    public function test_nadie_puede_borrarse_a_si_mismo(): void
    {
        $e = $this->borrarEsperandoError(9701);

        $this->assertSame(409, $e->status);
        $this->assertNotNull(DB::selectOne('SELECT id FROM usuarios WHERE id = 9701'));
    }

    /**
     * La autoprotección va ANTES que la comprobación de rastro: si no, quien
     * tuviera el historial vacío recibiría el mensaje equivocado.
     */
    public function test_borrarse_a_si_mismo_gana_al_mensaje_de_historial(): void
    {
        DB::insert('INSERT INTO boletas (usuario_id) VALUES (9701)');

        $e = $this->borrarEsperandoError(9701);

        $this->assertSame('No puedes eliminar tu propio usuario', $e->getMessage());
    }

    public function test_id_ausente_da_422(): void
    {
        $this->assertSame(422, $this->borrarEsperandoError(null)->status);
    }

    public function test_usuario_inexistente_da_404(): void
    {
        $this->assertSame(404, $this->borrarEsperandoError(999999)->status);
    }
}
