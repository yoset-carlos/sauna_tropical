<?php
/**
 * Cliente HTTP del harness. Devuelve estado, cabeceras y cuerpo sin interpretar,
 * porque el contrato incluye el JSON literal, no solo su estructura.
 */

declare(strict_types=1);

final class HarnessHttp
{
    public function __construct(private int $timeout = 30) {}

    /**
     * @return array{status:int, headers:array<string,string>, body:string, json:?array, error:?string}
     */
    public function pedir(string $url, string $metodo, ?array $cuerpo = null, array $cabeceras = []): array
    {
        $ch = curl_init();
        $opts = [
            CURLOPT_URL            => $url,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HEADER         => true,
            CURLOPT_CUSTOMREQUEST  => strtoupper($metodo),
            CURLOPT_TIMEOUT        => $this->timeout,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_FOLLOWLOCATION => false,
        ];

        $hdrs = array_merge(['Accept: application/json'], $cabeceras);
        if ($cuerpo !== null) {
            $opts[CURLOPT_POSTFIELDS] = json_encode($cuerpo, JSON_UNESCAPED_UNICODE);
            $hdrs[] = 'Content-Type: application/json';
        }
        $opts[CURLOPT_HTTPHEADER] = $hdrs;

        curl_setopt_array($ch, $opts);
        $bruto = curl_exec($ch);

        if ($bruto === false) {
            $err = curl_error($ch);
            curl_close($ch);
            return ['status' => 0, 'headers' => [], 'body' => '', 'json' => null, 'error' => $err];
        }

        $status  = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $tamCab  = (int) curl_getinfo($ch, CURLINFO_HEADER_SIZE);
        curl_close($ch);

        $textoCab = substr($bruto, 0, $tamCab);
        $body     = substr($bruto, $tamCab);

        $headers = [];
        foreach (explode("\r\n", $textoCab) as $linea) {
            if (!str_contains($linea, ':')) {
                continue;
            }
            [$k, $v] = explode(':', $linea, 2);
            $k = strtolower(trim($k));
            // Cache-Control se emite dos veces en el legacy: se concatenan.
            $headers[$k] = isset($headers[$k]) ? $headers[$k] . ', ' . trim($v) : trim($v);
        }

        [$ruido, $json] = $this->separarRuido($body);

        return [
            'status'  => $status,
            'headers' => $headers,
            'body'    => $body,
            'ruido'   => $ruido,
            'json'    => $json,
            'error'   => null,
        ];
    }

    /**
     * El legacy corre con `display_errors=1`, así que varios endpoints emiten
     * avisos de PHP en HTML ANTES del JSON. Eso invalida el `json_decode` del
     * cuerpo completo. Se separa el ruido del JSON para poder comparar cada
     * parte por separado: el JSON con las reglas normales y el ruido tras
     * neutralizar las rutas absolutas, que difieren entre legacy y Laravel.
     *
     * @return array{0: ?string, 1: ?array}
     */
    private function separarRuido(string $body): array
    {
        $directo = json_decode($body, true);
        if (is_array($directo)) {
            return [null, $directo];
        }

        $inicio = strpos($body, '{');
        if ($inicio === false || $inicio === 0) {
            return [$body === '' ? null : $body, null];
        }

        $posible = json_decode(substr($body, $inicio), true);
        if (!is_array($posible)) {
            return [$body, null];
        }

        return [substr($body, 0, $inicio), $posible];
    }
}
