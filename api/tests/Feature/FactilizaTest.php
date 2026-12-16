<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Support\FactilizaService;
use Illuminate\Support\Facades\Http;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * Consulta de DNI contra la API externa de Factiliza.
 *
 * El harness A/B NO puede cubrir esto: llamaría a un servicio de terceros dos
 * veces por caso, con respuestas no deterministas, latencia real y consumo de
 * cuota. Solo cubre los caminos de validación, que se cortan antes de la llamada.
 * El resto se prueba aquí, con el cliente HTTP falseado.
 */
final class FactilizaTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config([
            'legacy.factiliza.url'     => 'https://api.factiliza.test/v1',
            'legacy.factiliza.api_key' => 'clave-de-prueba',
        ]);

        // Cualquier petición que se escape del falseado revienta la prueba en vez
        // de salir a la red de verdad. Sin esto, un fake que no casa deja pasar la
        // llamada real: la prueba tarda lo que el timeout y "pasa" por el camino
        // de error, dando una falsa sensación de cobertura.
        Http::preventStrayRequests();
    }

    #[Test]
    public function usa_la_url_global_si_el_entorno_la_deja_vacia(): void
    {
        $env = \Illuminate\Support\Env::getRepository();
        $anterior = $env->get('FACTILIZA_API_URL');
        try {
            $env->clear('FACTILIZA_API_URL');
            $env->set('FACTILIZA_API_URL', '');
            $config = require config_path('legacy.php');
            $this->assertSame('https://api.factiliza.com/v1', $config['factiliza']['url']);
        } finally {
            $env->clear('FACTILIZA_API_URL');
            if ($anterior !== null) {
                $env->set('FACTILIZA_API_URL', $anterior);
            }
        }
    }

    #[Test]
    public function dos_dominios_consultan_con_la_misma_clave_global(): void
    {
        Http::fake(['*' => Http::response(['success' => true, 'data' => ['nombre_completo' => 'ANA TORRES']])]);
        foreach (['norte.test', 'sur.test'] as $host) {
            $this->getJson("https://{$host}/clientes/consultar-dni?dni=12345678")
                ->assertOk()->assertJsonPath('data.nombre_completo', 'ANA TORRES');
        }
        Http::assertSentCount(2);
        $this->assertCount(2, Http::recorded(fn ($request) =>
            $request->hasHeader('Authorization', 'Bearer clave-de-prueba')
        ));
    }

    #[Test]
    public function devuelve_los_datos_cuando_la_api_responde_bien(): void
    {
        Http::fake([
            '*/dni/info/12345678' => Http::response([
                'success' => true,
                'data' => [
                    'numero' => '12345678',
                    'nombre_completo' => 'PEREZ GOMEZ, JUAN',
                    'nombres' => 'JUAN',
                    'apellido_paterno' => 'PEREZ',
                    'apellido_materno' => 'GOMEZ',
                    'direccion_completa' => 'AV SIEMPRE VIVA 742',
                    'departamento' => 'CUSCO',
                    'provincia' => 'CUSCO',
                    'distrito' => 'WANCHAQ',
                    'ubigeo' => '080101',
                ],
            ], 200),
        ]);

        $datos = app(FactilizaService::class)->consultarDni('12345678');

        $this->assertSame('PEREZ GOMEZ, JUAN', $datos['nombre_completo']);
        $this->assertSame('080101', $datos['ubigeo']);
    }

    #[Test]
    public function manda_la_clave_como_bearer(): void
    {
        Http::fake(['*' => Http::response(['success' => true, 'data' => []], 200)]);

        app(FactilizaService::class)->consultarDni('12345678');

        Http::assertSent(fn ($peticion): bool =>
            $peticion->hasHeader('Authorization', 'Bearer clave-de-prueba')
            && str_contains($peticion->url(), '/dni/info/12345678'));
    }

    /**
     * Todos los caminos de fallo devuelven null, que es lo que el controlador
     * traduce en su 404. El legacy se comporta igual ante cada uno de ellos.
     */
    #[Test]
    public function devuelve_null_ante_cualquier_fallo(): void
    {
        $servicio = app(FactilizaService::class);

        Http::fake(['*' => Http::response('', 500)]);
        $this->assertNull($servicio->consultarDni('12345678'), 'HTTP 500');

        Http::fake(['*' => Http::response(['success' => false, 'message' => 'no encontrado'], 200)]);
        $this->assertNull($servicio->consultarDni('12345678'), 'success=false');

        Http::fake(['*' => Http::response('no soy json', 200)]);
        $this->assertNull($servicio->consultarDni('12345678'), 'respuesta ilegible');

        Http::fake(fn () => throw new \Illuminate\Http\Client\ConnectionException('sin red'));
        $this->assertNull($servicio->consultarDni('12345678'), 'error de conexión');
    }

    #[Test]
    public function no_llama_a_la_api_si_el_dni_no_tiene_ocho_digitos(): void
    {
        Http::fake();

        $servicio = app(FactilizaService::class);
        $this->assertNull($servicio->consultarDni(''));
        $this->assertNull($servicio->consultarDni('123'));
        $this->assertNull($servicio->consultarDni('123456789'));

        Http::assertNothingSent();
    }

    #[Test]
    public function no_llama_a_la_api_si_falta_la_clave(): void
    {
        // El legacy caía a una clave incrustada en el código fuente (landmine
        // D-13). Aquí se prefiere no llamar antes que llamar con credenciales
        // inservibles; el endpoint responde su 404 de siempre.
        config(['legacy.factiliza.api_key' => null]);
        Http::fake();

        $this->assertNull(app(FactilizaService::class)->consultarDni('12345678'));

        Http::assertNothingSent();
    }

    #[Test]
    public function recompone_el_nombre_cuando_la_api_lo_devuelve_partido(): void
    {
        // Sin `nombre_completo`, el legacy lo arma en el orden
        // apellido paterno + materno + nombres. El controlador replica ese orden.
        Http::fake([
            '*' => Http::response([
                'success' => true,
                'data' => [
                    'numero' => '12345678',
                    'nombres' => 'ANA MARIA',
                    'apellido_paterno' => 'TORRES',
                    'apellido_materno' => 'VEGA',
                ],
            ], 200),
        ]);

        $res = $this->getJson('/clientes/consultar-dni?dni=12345678');

        $res->assertStatus(200);
        $this->assertSame('TORRES VEGA ANA MARIA', $res->json('data.nombre_completo'));
    }

    #[Test]
    public function el_endpoint_responde_404_cuando_la_api_falla(): void
    {
        Http::fake(['*' => Http::response('', 503)]);

        $this->getJson('/clientes/consultar-dni?dni=12345678')
            ->assertStatus(404)
            ->assertJsonPath('error.code', 'NOT_FOUND')
            ->assertJsonPath('error.message', 'No se pudo consultar el DNI. Verifique el número o intente más tarde.');
    }
}
