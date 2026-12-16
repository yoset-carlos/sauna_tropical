<?php

namespace Tests\Feature;

use App\Http\Controllers\CentralController;
use App\Http\Middleware\RequiereRol;
use App\Http\Middleware\UsuarioActivo;
use App\Models\Tenant;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

final class IdentidadNegocioTest extends TestCase
{
    public function test_identidad_independiente_persiste_y_conserva_el_logo(): void
    {
        config(['tenancy.enabled' => false]);
        (require database_path('migrations/2026_12_15_050000_identidad_negocio.php'))->up();
        $this->getJson('/auth/identidad')->assertExactJson(['nombre' => 'Sauna', 'logo' => null]);
        $this->postJson('/admin/identidad', ['nombre' => 'Sin permiso'])->assertUnauthorized();
        $this->withoutMiddleware([RequiereRol::class, UsuarioActivo::class]);
        $this->post('/admin/identidad', [
            'nombre' => 'Oasis', 'logo' => UploadedFile::fake()->image('logo.png', 40, 40)->size(4096),
        ])->assertOk();
        $this->post('/admin/identidad', [
            'nombre' => 'Oasis', 'logo' => UploadedFile::fake()->image('grande.png', 40, 40)->size(4097),
        ], ['Accept' => 'application/json'])->assertUnprocessable();
        $logo = $this->getJson('/auth/identidad')->json('logo');
        self::assertStringStartsWith('data:image/png;base64,', $logo);
        $this->postJson('/admin/identidad', ['nombre' => 'Sauna Oasis'])->assertOk();
        $this->getJson('/auth/identidad')->assertExactJson(['nombre' => 'Sauna Oasis', 'logo' => $logo]);
    }

    public function test_editar_un_local_no_modifica_otro(): void
    {
        config(['tenancy.enabled' => true, 'database.connections.central' => [
            'driver' => 'sqlite', 'database' => ':memory:',
        ]]);
        $db = DB::connection('central');
        $db->statement('CREATE TABLE altas (local TEXT, solicitud TEXT, estado TEXT, archivado TEXT, suspendido TEXT, nombre TEXT, logo TEXT)');
        foreach (['a', 'b'] as $id) {
            $db->table('altas')->insert(['local' => $id, 'solicitud' => $id, 'nombre' => $id, 'estado' => 'Listo', 'logo' => 'original']);
        }
        tenancy()->tenant = new Tenant(['id' => 'a']);
        tenancy()->initialized = true;
        try {
            $request = Request::create('/admin/identidad', 'POST', ['nombre' => 'Oasis']);
            $request->attributes->set('alta', (object) ['local' => 'a', 'solicitud' => 'a']);
            $result = app(CentralController::class)->identidadLocal($request);
            self::assertSame('Oasis', $result->nombre);
            self::assertSame('original', $result->logo);
            self::assertSame('b', $db->table('altas')->where('local', 'b')->value('nombre'));
        } finally {
            tenancy()->initialized = false;
            tenancy()->tenant = null;
        }
    }
}
