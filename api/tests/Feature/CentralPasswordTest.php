<?php

namespace Tests\Feature;

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

final class CentralPasswordTest extends TestCase
{
    public function test_el_operador_cambia_su_clave_y_la_sesion_anterior_se_revoca(): void
    {
        config(['tenancy.enabled' => true, 'tenancy.central_domains' => ['localhost']]);
        Schema::create('operadores', function (Blueprint $table) {
            $table->string('usuario')->primary();
            $table->string('hash');
            $table->string('sesion')->nullable();
            $table->unsignedBigInteger('vence')->default(0);
            $table->string('nombre', 100)->nullable();
            $table->mediumText('logo')->nullable();
        });
        $anterior = 'clave-anterior-de-prueba';
        $nueva = 'Clave-08';
        $token = bin2hex(random_bytes(32));
        $headers = ['Authorization' => 'Bearer '.$token];
        DB::table('operadores')->insert([
            'usuario' => 'operador',
            'hash' => password_hash($anterior, PASSWORD_DEFAULT),
            'sesion' => hash('sha256', $token),
            'vence' => time() + 600,
        ]);

        $datos = ['current_password' => $anterior, 'password' => $nueva, 'password_confirmation' => $nueva];

        DB::table('operadores')->insert(['usuario' => 'ocupado', 'hash' => password_hash($anterior, PASSWORD_DEFAULT)]);
        $this->postJson('/central/perfil', ['nombre' => 'Nombre del proveedor', 'usuario' => 'ocupado'], $headers)
            ->assertUnprocessable();
        $this->postJson('/central/perfil', ['nombre' => 'Nombre del proveedor', 'usuario' => 'proveedor.local'], $headers)
            ->assertOk()
            ->assertExactJson(['usuario' => 'proveedor.local', 'nombre' => 'Nombre del proveedor', 'logo' => null]);
        $this->assertDatabaseHas('operadores', ['usuario' => 'proveedor.local', 'nombre' => 'Nombre del proveedor']);
        $this->postJson('/central/login', ['usuario' => 'operador', 'password' => $anterior])->assertUnauthorized();
        $tokenNuevo = $this->postJson('/central/login', ['usuario' => 'proveedor.local', 'password' => $anterior])
            ->assertOk()->json('token');
        $headers = ['Authorization' => 'Bearer '.$tokenNuevo];

        $this->postJson('/central/password', $datos)->assertUnauthorized();
        $this->postJson('/central/password', array_replace($datos, ['current_password' => 'incorrecta']), $headers)
            ->assertUnprocessable();
        $this->postJson('/central/password', array_replace($datos, [
            'password' => 'Clave-7', 'password_confirmation' => 'Clave-7',
        ]), $headers)->assertUnprocessable();
        $this->postJson('/central/password', $datos, $headers)->assertNoContent();
        $this->postJson('/central/logout', [], $headers)->assertUnauthorized();
        $this->withServerVariables(['REMOTE_ADDR' => '192.0.2.10']);
        $this->postJson('/central/login', ['usuario' => 'proveedor.local', 'password' => $anterior])->assertUnauthorized();
        $this->postJson('/central/login', ['usuario' => 'proveedor.local', 'password' => $nueva])->assertOk();
    }
}
