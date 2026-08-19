<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Exceptions\ApiException;
use App\Http\Middleware\RequiereRol;
use App\Models\Usuario;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * `/setup/fix-schema` cerrado con rol de administrador.
 *
 * Su verificación vive aquí y no en el harness de contrato: el harness mide
 * paridad con el sistema viejo, y aquí la paridad se rompió a propósito. Los dos
 * casos `setup.*` del manifiesto declaran la divergencia como desviación
 * aprobada y apuntan a este fichero.
 *
 * (Este fichero decía ser «la ÚNICA divergencia deliberada del proyecto». Dejó
 * de serlo hace tiempo: el arqueo de caja, el rol de administración, el borrado
 * de personal y la anulación de ingresos son todas deliberadas. Las declara el
 * manifiesto como `desviaciones`, no este comentario.)
 *
 * Lo que se prueba es el MIDDLEWARE en aislamiento, no la ruta completa. Motivo
 * concreto: los tests corren sobre sqlite en memoria y `SetupController` ejecuta
 * DDL de MySQL (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`), que sqlite no
 * entiende. Los caminos de 401 y 403 ni siquiera llegan al controlador, y el de
 * éxito se comprueba viendo que el middleware deja pasar. Que el endpoint
 * responda 200 a un administrador de verdad se verificó sobre HTTP real contra
 * MySQL al aplicar el cambio.
 */
final class SetupProtegidoTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Esquema mínimo: solo lo que consulta el middleware. `roles.activo`
        // importa porque únicamente cuentan los roles activos.
        DB::statement('CREATE TABLE roles (id INTEGER PRIMARY KEY, nombre TEXT, activo INTEGER)');
        DB::statement('CREATE TABLE usuario_roles (id INTEGER PRIMARY KEY, usuario_id INTEGER, rol_id INTEGER)');

        DB::insert("INSERT INTO roles (id, nombre, activo) VALUES (1, 'ADMINISTRADOR', 1), (2, 'GERENTE', 0), (3, 'RECEPCIONISTA', 1)");
        DB::insert('INSERT INTO usuario_roles (usuario_id, rol_id) VALUES (9701, 1), (9703, 3), (9704, 2)');
    }

    /** Ejecuta el middleware y devuelve lo que pasa: la respuesta o la excepción. */
    private function ejecutar(?int $usuarioId): ApiException|Response
    {
        if ($usuarioId !== null) {
            $usuario = new Usuario();
            $usuario->id = $usuarioId;
            $this->actingAs($usuario, 'api');
        }

        try {
            return (new RequiereRol())->handle(
                Request::create('/setup/fix-schema', 'GET'),
                static fn (): Response => new Response('paso', 200),
                'ADMINISTRADOR'
            );
        } catch (ApiException $e) {
            return $e;
        }
    }

    public function test_sin_token_responde_401(): void
    {
        $r = $this->ejecutar(null);

        $this->assertInstanceOf(ApiException::class, $r);
        $this->assertSame(401, $r->status);
        $this->assertSame('No autenticado', $r->getMessage());
    }

    public function test_un_recepcionista_no_pasa(): void
    {
        $r = $this->ejecutar(9703);

        $this->assertInstanceOf(ApiException::class, $r);
        $this->assertSame(403, $r->status);
        $this->assertSame('No autorizado', $r->getMessage());
    }

    public function test_un_administrador_pasa(): void
    {
        $r = $this->ejecutar(9701);

        $this->assertInstanceOf(Response::class, $r);
        $this->assertSame('paso', $r->getContent());
    }

    /**
     * El rol GERENTE está con `activo = 0` en los datos reales.
     *
     * Si el middleware se limitara a mirar el nombre del rol, un gerente pasaría
     * por un rol que la organización ya dio de baja.
     */
    public function test_un_rol_desactivado_no_cuenta(): void
    {
        // El 9704 solo tiene GERENTE, y GERENTE está inactivo.
        $r = $this->ejecutar(9704);

        $this->assertInstanceOf(ApiException::class, $r);
        $this->assertSame(403, $r->status);
    }

    /** Un usuario sin ninguna fila en `usuario_roles` tampoco pasa. */
    public function test_un_usuario_sin_roles_no_pasa(): void
    {
        $r = $this->ejecutar(999999);

        $this->assertInstanceOf(ApiException::class, $r);
        $this->assertSame(403, $r->status);
    }
}
