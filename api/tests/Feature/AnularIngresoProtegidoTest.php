<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Http\Middleware\RequiereRol;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

/**
 * `POST /ingresos/anular` cerrado con rol de administrador.
 *
 * Anular es la operación con más consecuencias sobre el dinero que se puede
 * lanzar con una sola petición: marca la boleta como anulada, repone el stock de
 * los consumos, finaliza los temporizadores, cancela la reserva y descuadra el
 * arqueo del turno. El legacy la dejaba abierta a cualquiera, sin rol y sin
 * sesión.
 *
 * Lo que se prueba aquí es que la RUTA sigue llevando el middleware. Es lo único
 * que ninguna otra capa cubre: los tres casos `ingresos.anular.*` del manifiesto
 * lo detectarían, pero exigen Apache, MySQL y el legacy en pie; si alguien saca
 * el `Route::post` del grupo al reordenar el fichero, esto lo dice en un segundo.
 *
 * El middleware EN SÍ no se vuelve a probar: los caminos 401 / 403 / paso, y el
 * detalle de que un rol inactivo como GERENTE no cuenta, ya están cubiertos en
 * `SetupProtegidoTest`.
 */
final class AnularIngresoProtegidoTest extends TestCase
{
    /** Los middlewares declarados sobre una ruta, por método y URI. */
    private function middlewaresDe(string $metodo, string $uri): array
    {
        foreach (Route::getRoutes() as $ruta) {
            if ($ruta->uri() === $uri && in_array($metodo, $ruta->methods(), true)) {
                return $ruta->gatherMiddleware();
            }
        }

        $this->fail("no existe la ruta $metodo /$uri");
    }

    public function test_anular_ingreso_exige_administrador(): void
    {
        $this->assertContains(
            RequiereRol::class . ':ADMINISTRADOR',
            $this->middlewaresDe('POST', 'ingresos/anular'),
            'anular un ingreso descuadra el arqueo: no puede quedar abierto'
        );
    }

    /**
     * Las otras dos pantallas que anulan llaman al MISMO endpoint, así que basta
     * con proteger uno. Este test fija esa suposición: si algún día aparece un
     * segundo camino para anular, hay que protegerlo también.
     */
    public function test_no_hay_otra_ruta_de_anulacion_de_ingresos_sin_proteger(): void
    {
        $desprotegidas = [];

        foreach (Route::getRoutes() as $ruta) {
            if (!str_contains($ruta->uri(), 'ingreso') || !str_contains($ruta->uri(), 'anular')) {
                continue;
            }
            if (!in_array(RequiereRol::class . ':ADMINISTRADOR', $ruta->gatherMiddleware(), true)) {
                $desprotegidas[] = implode('|', $ruta->methods()) . ' ' . $ruta->uri();
            }
        }

        $this->assertSame([], $desprotegidas);
    }
}
