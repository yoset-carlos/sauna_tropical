<?php
declare(strict_types=1);
namespace Tests\Feature;
use App\Models\Usuario;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;
final class Modulo04PermisosTest extends TestCase {
 protected function setUp():void {parent::setUp();DB::statement('CREATE TABLE usuarios(id INTEGER PRIMARY KEY,activo INTEGER)');DB::statement('CREATE TABLE roles(id INTEGER PRIMARY KEY,nombre TEXT,activo INTEGER)');DB::statement('CREATE TABLE usuario_roles(usuario_id INTEGER,rol_id INTEGER)');DB::insert("INSERT INTO usuarios VALUES (1,1),(2,1),(3,0),(4,1)");DB::insert("INSERT INTO roles VALUES (1,'ADMINISTRADOR',1),(2,'RECEPCIONISTA',1),(3,'COCINA',1)");DB::insert('INSERT INTO usuario_roles VALUES (1,1),(2,2),(3,1),(4,3)');}
 private function asUser(int $id):void {$u=new Usuario;$u->id=$id;$this->actingAs($u,'api');}
 public function test_sin_sesion():void {$this->getJson('/perdidas')->assertStatus(401);$this->postJson('/productos/ajuste-stock',[])->assertStatus(401);}
 public function test_recepcion_y_cocina():void {$this->asUser(2);$this->postJson('/productos/ajuste-stock',[])->assertStatus(403);$this->asUser(4);$this->getJson('/perdidas')->assertStatus(403);}
 public function test_administrador_inactivo():void {$this->asUser(3);$this->postJson('/ingresos/anular',[])->assertStatus(403);$this->postJson('/productos/update?id=1',[])->assertStatus(403);}
 public function test_administrador_activo():void {$this->asUser(1);$this->postJson('/productos/ajuste-stock',[])->assertStatus(400);}

 public function test_permisos_de_escritura_por_operacion(): void
 {
     $operaciones = ['/consumos', '/consumos/iniciar-servicio', '/consumos/extender', '/consumos/delete'];
     $devoluciones = ['/consumos/devolver', '/consumos/devolver-todos'];
     $catalogo = ['/productos', '/productos/update', '/productos/delete', '/productos/ajuste-stock'];
     foreach (array_merge($operaciones, $devoluciones, $catalogo) as $ruta) {
         $this->postJson($ruta, [])->assertUnauthorized();
     }
     foreach ([1, 2, 3, 4] as $id) {
         $this->asUser($id);
         foreach (array_merge($operaciones, $devoluciones, $catalogo) as $ruta) {
             $permitido = $id === 1 || ($id === 2 && !in_array($ruta, $catalogo, true))
                 || ($id === 4 && in_array($ruta, $operaciones, true));
             $respuesta = $this->postJson($ruta, []);
             if ($permitido) {
                 $this->assertContains($respuesta->status(), [400, 422], "$id $ruta");
             } else {
                 $respuesta->assertForbidden();
             }
         }
     }
 }
}
