<?php
/**
 * Normalización de respuestas y de volcados de base de datos.
 *
 * El harness compara dos ejecuciones separadas en el tiempo. Todo lo que varía
 * por el mero hecho de ejecutarse dos veces (marcas de tiempo, identificadores
 * de petición, cuentas atrás en vivo, autoincrementos) debe neutralizarse aquí,
 * o el diff nunca será cero ni siquiera comparando el legacy consigo mismo.
 */

declare(strict_types=1);

final class Normalizador
{
    /** Claves cuyo valor es volátil en CUALQUIER endpoint. */
    private const VOLATILES_GLOBALES = [
        'meta.timestamp',
        'meta.requestId',
    ];

    /** Cabeceras que cambian en cada respuesta y no forman parte del contrato. */
    private const CABECERAS_IGNORADAS = [
        'date', 'content-length', 'x-powered-by', 'server', 'keep-alive', 'connection', 'transfer-encoding',
        // El servidor propio de PHP (`php -S`) devuelve el Host de la petición.
        // Los dos lados escuchan en puertos distintos, así que siempre difiere;
        // además es un eco de la petición, nunca parte del contrato de la API.
        'host',
    ];

    /**
     * @param array $volatilesCaso rutas extra propias del caso, admiten `*`
     *                             como comodín de índice de array.
     */
    public function respuesta(?array $json, array $volatilesCaso = [], array $listasSinOrden = []): ?array
    {
        if ($json === null) {
            return null;
        }
        foreach (array_merge(self::VOLATILES_GLOBALES, $volatilesCaso) as $ruta) {
            $this->enmascarar($json, explode('.', $ruta), $ruta);
        }
        foreach ($listasSinOrden as $ruta) {
            $this->ordenarLista($json, explode('.', $ruta));
        }
        $this->enmascararFechasDeHoy($json);
        $this->enmascararAleatorios($json);
        return $json;
    }

    /**
     * Ordena alfabéticamente una cadena de valores separados por coma.
     *
     * Para campos que salen de un `GROUP_CONCAT` sin `ORDER BY`: MySQL no
     * garantiza el orden de concatenación, así que compararlo literalmente
     * produce falsos positivos intermitentes. Ordenando se conserva la
     * comprobación de QUÉ valores hay, que es lo que sí es contrato.
     */
    private function ordenarLista(array &$nodo, array $segmentos): void
    {
        $seg = array_shift($segmentos);

        if ($seg === '*') {
            foreach ($nodo as &$hijo) {
                if (is_array($hijo)) {
                    $this->ordenarLista($hijo, $segmentos);
                }
            }
            return;
        }

        if (!array_key_exists($seg, $nodo)) {
            return;
        }

        if ($segmentos === []) {
            if (is_string($nodo[$seg]) && $nodo[$seg] !== '') {
                $partes = array_map('trim', explode(',', $nodo[$seg]));
                sort($partes);
                $nodo[$seg] = implode(', ', $partes);
            }
            return;
        }

        if (is_array($nodo[$seg])) {
            $this->ordenarLista($nodo[$seg], $segmentos);
        }
    }

    /**
     * Enmascara los valores que el legacy genera al azar y que, por definición,
     * no pueden coincidir entre dos ejecuciones.
     *
     * Hoy solo el código de reserva: `ReservaController` lo construye con
     * `uniqid()`, así que se compara el FORMATO, no el valor. El correlativo
     * `ING-` NO se toca a propósito: se deriva de `COUNT(*)+1` sobre un snapshot
     * restaurado, es determinista, y enmascararlo ocultaría una regresión real.
     */
    private function enmascararAleatorios(array &$nodo): void
    {
        foreach ($nodo as &$valor) {
            if (is_array($valor)) {
                $this->enmascararAleatorios($valor);
                continue;
            }
            if (is_string($valor) && preg_match('/^RES-\d{8}-[A-Z0-9]{4}$/', $valor)) {
                $valor = '<COD-RES>';
            }
        }
    }

    /**
     * Enmascara cualquier fecha-hora cuyo día sea HOY.
     *
     * Una marca de tiempo de hoy solo puede haberse generado durante la
     * petición (created_at de una fila recién creada, fecha_cierre de una caja),
     * así que no es comparable entre dos ejecuciones. Las fechas históricas del
     * snapshot se conservan y se siguen comparando, que es donde está el valor.
     */
    private function enmascararFechasDeHoy(array &$nodo): void
    {
        $hoy = date('Y-m-d');
        foreach ($nodo as &$valor) {
            if (is_array($valor)) {
                $this->enmascararFechasDeHoy($valor);
                continue;
            }
            if (!is_string($valor)) {
                continue;
            }
            if (preg_match('/^' . preg_quote($hoy, '/') . '[ T]\d{2}:\d{2}:\d{2}/', $valor)) {
                $valor = '<AHORA>';
            }
        }
    }

    /** Sustituye el valor en `$ruta` por un marcador estable. */
    private function enmascarar(array &$nodo, array $segmentos, string $rutaOriginal): void
    {
        $seg = array_shift($segmentos);

        if ($seg === '*') {
            foreach ($nodo as &$hijo) {
                if (is_array($hijo)) {
                    if ($segmentos === []) {
                        $hijo = '<VOL>';
                    } else {
                        $this->enmascarar($hijo, $segmentos, $rutaOriginal);
                    }
                }
            }
            return;
        }

        if (!array_key_exists($seg, $nodo)) {
            return; // la clave puede no existir en respuestas de error: no es un fallo
        }

        if ($segmentos === []) {
            $nodo[$seg] = '<VOL:' . $rutaOriginal . '>';
            return;
        }

        if (is_array($nodo[$seg])) {
            $this->enmascarar($nodo[$seg], $segmentos, $rutaOriginal);
        }
    }

    /**
     * Normaliza cabeceras: descarta las volátiles y convierte `Cache-Control`
     * en un conjunto ordenado de directivas.
     *
     * Symfony reserializa Cache-Control ordenado y descarta el segundo header
     * `post-check/pre-check` del legacy. Comparar como conjunto absorbe esa
     * diferencia, que es la única desviación aceptada del contrato.
     */
    public function cabeceras(array $crudas): array
    {
        $out = [];
        foreach ($crudas as $nombre => $valor) {
            $n = strtolower(trim($nombre));
            if ($n === '' || in_array($n, self::CABECERAS_IGNORADAS, true)) {
                continue;
            }
            if ($n === 'cache-control') {
                $dirs = array_filter(array_map('trim', explode(',', is_array($valor) ? implode(',', $valor) : $valor)));
                $dirs = array_values(array_unique(array_map('strtolower', $dirs)));
                sort($dirs);
                // Directivas que se ignoran en la comparación, ambas documentadas
                // como desviación aceptada en HALLAZGOS.md:
                //   post-check/pre-check → apaño de IE6 que Symfony no reproduce.
                //   private → Symfony lo añade cuando el valor no trae `public`,
                //     `private` ni `s-maxage`, y no hay manera de emitir la cadena
                //     exacta del legacy sin meter otra directiva. Es redundante:
                //     `no-store` ya impide cualquier almacenamiento.
                $dirs = array_values(array_diff($dirs, ['post-check=0', 'pre-check=0', 'private']));
                $out[$n] = $dirs;
                continue;
            }
            $out[$n] = is_array($valor) ? $valor : trim((string) $valor);
        }
        ksort($out);
        return $out;
    }

    /**
     * Normaliza el ruido que algunos endpoints emiten antes del JSON (avisos de
     * PHP con `display_errors=1`). Se conserva el mensaje, que forma parte del
     * comportamiento observable, pero se neutraliza la ruta absoluta del
     * archivo: en el legacy apunta a `backend_qa/src/...` y en Laravel apuntaría
     * a otro sitio, y esa diferencia no es del contrato.
     */
    public function ruido(?string $ruido): ?string
    {
        if ($ruido === null || trim($ruido) === '') {
            return null;
        }
        // <b>C:\ruta\larga\Controllers\XController.php</b> -> <b><ARCHIVO:XController.php></b>
        $ruido = preg_replace('#<b>[A-Za-z]:\\\\[^<]*[\\\\/]([A-Za-z0-9_]+\.php)</b>#', '<b><ARCHIVO:$1></b>', $ruido);
        // Número de línea: cambia con cualquier refactor y no es contrato.
        $ruido = preg_replace('#on line <b>\d+</b>#', 'on line <b><LINEA></b>', $ruido);
        return trim($ruido);
    }

    /**
     * Normaliza un volcado SQL de tablas: fechas, horas y autoincrementos
     * nuevos pasan a marcadores para que dos ejecuciones sean comparables.
     */
    public function volcado(string $sql): string
    {
        // Fechas y horas completas: '2026-08-10 19:57:54' -> '<DT>'
        $sql = preg_replace("/'\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}'/", "'<DT>'", $sql);
        // Fechas sueltas de HOY (las históricas del snapshot son estables y se conservan).
        $hoy = date('Y-m-d');
        $sql = str_replace("'$hoy'", "'<HOY>'", $sql);
        // Horas sueltas: '19:57:54' -> '<HORA>'
        $sql = preg_replace("/'\d{2}:\d{2}:\d{2}'/", "'<HORA>'", $sql);
        // Solo el código de reserva, que sale de `uniqid()`. El correlativo `ING-`
        // se compara literal: es determinista sobre un snapshot restaurado y
        // enmascararlo dejaría pasar una regresión en la numeración.
        $sql = preg_replace("/'RES-\d{8}-[A-Z0-9]{4}'/", "'<COD-RES>'", $sql);

        // Hashes bcrypt: la sal es aleatoria, así que el digest no es comparable.
        // Se conservan algoritmo y coste ($2y$10$) para que un cambio de esquema
        // de hashing —por ejemplo el coste 12 por defecto de Laravel— sí se detecte.
        $sql = preg_replace("/'(\\\$2[aby]\\\$\d{2}\\\$)[.\/A-Za-z0-9]{53}'/", "'$1<HASH>'", $sql);

        // Orden estable de líneas: mysqldump ya ordena por PK, pero el orden de
        // los INSERT entre tablas puede variar si cambian los tamaños.
        $lineas = array_values(array_filter(
            explode("\n", $sql),
            static fn(string $l): bool => str_starts_with(trim($l), 'INSERT INTO')
        ));
        sort($lineas);
        return implode("\n", $lineas);
    }

    /** Serialización estable para comparar y para guardar los golden. */
    public function aJson(mixed $valor): string
    {
        return json_encode($valor, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }
}
