<?php

declare(strict_types=1);

namespace App\Support;

/*
 * VIVE EN App\Support, NO en App\Services, y es deliberado.
 *
 * El autoload mapea `App\` a DOS raíces: `app/` y `legacy/src/`. El legacy ya
 * tiene un `App\Services\FactilizaService`, así que crear otro con ese mismo
 * nombre no da error: Composer resuelve UNO de los dos y el otro queda muerto.
 * En la práctica ganaba el del legacy, de modo que este archivo no se ejecutaba
 * y las llamadas seguían saliendo por curl a la red real —también en las pruebas,
 * donde `Http::fake()` parecía no funcionar—.
 *
 * Regla: ningún archivo nuevo en app/Controllers, app/Services ni app/Utils.
 */

use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Consulta de DNI contra la API de Factiliza.
 *
 * Port de `App\Services\FactilizaService` del legacy, con tres cambios deliberados:
 *
 *   1. Usa el cliente HTTP de Laravel en vez de curl a pelo, para poder falsearlo
 *      en las pruebas. El harness A/B no puede cubrir el camino feliz: llamaría a
 *      una API externa dos veces por caso, con resultados no deterministas y
 *      gastando cuota. Esa parte se prueba con `Http::fake()`.
 *   2. NO se replica la clave de API incrustada como valor por defecto. El legacy
 *      la lleva escrita en el código (`FactilizaService:13`), donde lleva tiempo
 *      expuesta en el repositorio. Aquí sale de `config/legacy.php`, y si falta se
 *      falla de forma explícita en vez de intentar la llamada con una clave nula.
 *      Es el landmine D-13; la clave debe rotarse con Factiliza.
 *
 * El contrato observable no cambia: ante cualquier problema —red, HTTP distinto
 * de 200, respuesta sin `success`— devuelve `null`, igual que el legacy.
 */
final class FactilizaService
{
    public function consultarDni(string $dni): ?array
    {
        if ($dni === '' || strlen($dni) !== 8) {
            return null;
        }

        $apiKey = config('legacy.factiliza.api_key');
        if (empty($apiKey)) {
            // El legacy caía a una clave incrustada. Aquí se registra y se
            // devuelve null: el endpoint responderá su 404 habitual en lugar de
            // hacer una llamada condenada al fracaso.
            report(new \RuntimeException('FACTILIZA_API_KEY no está configurada.'));

            return null;
        }

        $url = rtrim((string) config('legacy.factiliza.url'), '/') . "/dni/info/{$dni}";

        try {
            $respuesta = Http::withHeaders([
                'Authorization' => 'Bearer ' . $apiKey,
                'Content-Type'  => 'application/json',
                'Accept'        => 'application/json',
            ])->connectTimeout(5)->timeout(30)->get($url);
        } catch (Throwable $e) {
            logger()->warning('Factiliza: conexión fallida', ['tipo' => $e::class]);

            return null;
        }

        if ($respuesta->status() !== 200) {
            logger()->warning('Factiliza: error HTTP', ['estado' => $respuesta->status()]);

            return null;
        }

        $datos = $respuesta->json();

        if (!$datos || !isset($datos['success']) || !$datos['success']) {
            logger()->warning('Factiliza: respuesta sin éxito');

            return null;
        }

        return $datos['data'] ?? null;
    }
}
