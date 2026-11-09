<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Http\Middleware\RequiereRol;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

final class ActualizarClienteTest extends TestCase
{
    private function middlewaresDe(string $metodo, string $uri): array
    {
        foreach (Route::getRoutes() as $ruta) {
            if ($ruta->uri() === $uri && in_array($metodo, $ruta->methods(), true)) {
                return $ruta->gatherMiddleware();
            }
        }

        $this->fail("no existe la ruta $metodo /$uri");
    }

    public function test_actualizar_cliente_requiere_roles_de_operacion(): void
    {
        $this->assertContains(
            RequiereRol::class . ':ADMINISTRADOR,RECEPCIONISTA',
            $this->middlewaresDe('POST', 'ingresos/actualizar-cliente'),
            'actualizar cliente en cuentas activas debe estar protegido para administradores y recepcionistas'
        );
    }
}
