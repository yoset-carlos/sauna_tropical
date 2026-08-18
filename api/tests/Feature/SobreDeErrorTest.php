<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Exceptions\ApiException;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Contracts\Debug\ExceptionHandler;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use RuntimeException;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Tests\TestCase;
use Throwable;

/**
 * El sobre de respuesta es contrato duro: el frontend lee `res.data.data` en unos
 * ochenta sitios. Estas pruebas fijan la forma exacta que produce la capa de
 * compatibilidad, incluidas las rarezas heredadas del legacy.
 *
 * Se ejercita el manejador de excepciones DIRECTAMENTE, sin pasar por el router.
 * Nació así porque las rutas declaradas dentro de un test caían en el catch-all
 * del puente, que no funciona bajo PHPUnit. El puente ya no existe (fase 12),
 * pero probar el manejador en aislamiento sigue siendo lo correcto: lo que se
 * fija aquí es la FORMA del sobre, no el enrutado.
 *
 * Ahí está además el mapeo de `MethodNotAllowedHttpException` a 404, que es lo
 * que mantiene la paridad con el router legacy tras retirar el puente. El
 * comportamiento extremo a extremo lo cubre el harness A/B sobre HTTP real.
 */
final class SobreDeErrorTest extends TestCase
{
    /** Renderiza una excepción tal y como lo haría una petición real. */
    private function render(Throwable $e): array
    {
        $respuesta = app(ExceptionHandler::class)->render(
            Request::create('/lo-que-sea', 'GET'),
            $e
        );

        return [
            'estado'   => $respuesta->getStatusCode(),
            'cuerpo'   => json_decode($respuesta->getContent(), true),
            'cabeceras' => $respuesta->headers,
        ];
    }

    /** @return array<string, array{int, string}> */
    public static function codigosDeError(): array
    {
        return [
            'no autenticado'   => [401, 'UNAUTHORIZED'],
            'sin permisos'     => [403, 'FORBIDDEN'],
            'no encontrado'    => [404, 'NOT_FOUND'],
            'validación'       => [422, 'VALIDATION_ERROR'],
            'error del server' => [500, 'SERVER_ERROR'],
            'genérico 400'     => [400, 'ERROR'],
            'genérico 409'     => [409, 'ERROR'],
        ];
    }

    #[Test]
    #[DataProvider('codigosDeError')]
    public function traduce_cada_estado_a_su_codigo_legacy(int $estado, string $codigoEsperado): void
    {
        ['estado' => $recibido, 'cuerpo' => $cuerpo] = $this->render(
            ApiException::make('Mensaje de prueba', $estado)
        );

        $this->assertSame($estado, $recibido);
        $this->assertFalse($cuerpo['success']);
        $this->assertSame(['success', 'meta', 'error'], array_keys($cuerpo));
        $this->assertSame(['timestamp', 'requestId'], array_keys($cuerpo['meta']));
        $this->assertSame($codigoEsperado, $cuerpo['error']['code']);
        $this->assertSame('Mensaje de prueba', $cuerpo['error']['message']);
    }

    #[Test]
    public function incluye_details_solo_cuando_tiene_contenido(): void
    {
        $con = $this->render(ApiException::make('X', 422, ['campo' => 'obligatorio']));
        $this->assertSame('obligatorio', $con['cuerpo']['error']['details']['campo']);

        // El legacy usa `if ($data)`, así que null y array vacío NO añaden la clave.
        $sin = $this->render(ApiException::make('X', 422));
        $this->assertArrayNotHasKey('details', $sin['cuerpo']['error']);

        $vacio = $this->render(ApiException::make('X', 422, []));
        $this->assertArrayNotHasKey('details', $vacio['cuerpo']['error']);
    }

    #[Test]
    public function el_estado_por_defecto_de_error_es_400_y_no_500(): void
    {
        $r = $this->render(ApiException::make('Sin estado explícito'));

        $this->assertSame(400, $r['estado']);
        $this->assertSame('ERROR', $r['cuerpo']['error']['code']);
    }

    #[Test]
    public function una_ruta_inexistente_devuelve_el_404_del_legacy(): void
    {
        $r = $this->render(new NotFoundHttpException());

        $this->assertSame(404, $r['estado']);
        $this->assertSame('NOT_FOUND', $r['cuerpo']['error']['code']);
        $this->assertSame('Recurso no encontrado', $r['cuerpo']['error']['message']);
    }

    #[Test]
    public function un_verbo_no_permitido_devuelve_404_y_no_405(): void
    {
        // El router legacy es una cadena de if/elseif que exige URI **y** método,
        // así que nunca produce 405. Laravel sí lo haría si no se mapeara.
        $r = $this->render(new MethodNotAllowedHttpException(['GET']));

        $this->assertSame(404, $r['estado']);
        $this->assertSame('Recurso no encontrado', $r['cuerpo']['error']['message']);
    }

    #[Test]
    public function traduce_las_excepciones_propias_de_laravel(): void
    {
        $noAutenticado = $this->render(new AuthenticationException());
        $this->assertSame(401, $noAutenticado['estado']);
        $this->assertSame('No autenticado', $noAutenticado['cuerpo']['error']['message']);

        $sinPermisos = $this->render(new AuthorizationException());
        $this->assertSame(403, $sinPermisos['estado']);

        $noEncontrado = $this->render(new ModelNotFoundException());
        $this->assertSame(404, $noEncontrado['estado']);
        $this->assertSame('Recurso no encontrado', $noEncontrado['cuerpo']['error']['message']);
    }

    #[Test]
    public function la_validacion_devuelve_422_con_el_primer_mensaje(): void
    {
        $validador = validator(['nombre' => ''], ['nombre' => 'required']);

        $r = $this->render(new ValidationException($validador));

        $this->assertSame(422, $r['estado']);
        $this->assertSame('VALIDATION_ERROR', $r['cuerpo']['error']['code']);
        $this->assertNotEmpty($r['cuerpo']['error']['message']);
        $this->assertArrayHasKey('nombre', $r['cuerpo']['error']['details']);
    }

    #[Test]
    public function una_excepcion_inesperada_no_filtra_el_mensaje_fuera_de_depuracion(): void
    {
        config(['app.debug' => false]);

        $r = $this->render(new RuntimeException('detalle interno que no debe salir'));

        $this->assertSame(500, $r['estado']);
        $this->assertSame('SERVER_ERROR', $r['cuerpo']['error']['code']);
        $this->assertSame('Error interno del servidor', $r['cuerpo']['error']['message']);
    }

    #[Test]
    public function las_respuestas_de_error_no_se_cachean(): void
    {
        $r = $this->render(ApiException::make('X', 400));

        $this->assertSame('no-cache', $r['cabeceras']->get('Pragma'));
        $this->assertStringContainsString('no-store', (string) $r['cabeceras']->get('Cache-Control'));
    }

    #[Test]
    public function el_sobre_de_exito_respeta_el_orden_y_las_cabeceras(): void
    {
        // /health sí está declarada ANTES del catch-all, así que se puede probar
        // por HTTP sin caer en el puente.
        $res = $this->getJson('/health');

        $res->assertStatus(200);
        $this->assertSame(
            ['success', 'meta', 'data'],
            array_keys($res->json()),
            'El orden de las claves forma parte del contrato comparado por el harness.'
        );
        $this->assertSame(['timestamp', 'requestId'], array_keys($res->json('meta')));
        $res->assertHeader('Pragma', 'no-cache');
        $this->assertStringContainsString('no-store', (string) $res->headers->get('Cache-Control'));
        $this->assertIsInt($res->json('data.timestamp'), 'timestamp es un entero Unix, no una fecha ISO.');
    }
}
