<?php
/**
 * Verifica que ningún camino de error salga con `return` dentro de una transacción.
 *
 * EL PROBLEMA
 *
 * En el legacy, `Response::error()` termina con `exit`, incluso con una
 * transacción abierta: PHP cierra la conexión y MySQL hace ROLLBACK implícito.
 * Al portar a Laravel, esto:
 *
 *     DB::transaction(function () {
 *         ...
 *         if ($algoVaMal) {
 *             return Legacy::error('No se puede', 400);   // ← el closure RETORNA
 *         }
 *         ...
 *     });
 *
 * hace que el closure retorne con normalidad y `DB::transaction()` llame a
 * `commit()`. Las escrituras parciales SE GUARDAN, y el cliente recibe
 * exactamente el mismo JSON de error que antes. Es un fallo invisible desde
 * fuera, en el checkout, con dinero de por medio. Solo el diff de base de datos
 * del harness lo detecta, y solo si existe un caso que lo ejercite.
 *
 * La regla es: dentro de un closure de transacción, todo error sale por `throw`.
 *
 *   php lint_tx.php            revisa app/
 *   php lint_tx.php ruta/      revisa otra ruta
 */

declare(strict_types=1);

$raiz = $argv[1] ?? __DIR__ . '/../../app';
$raiz = realpath($raiz);

if ($raiz === false || !is_dir($raiz)) {
    fwrite(STDERR, "No existe el directorio a revisar.\n");
    exit(2);
}

/** Devuelve los offsets [inicio, fin] del cuerpo de cada closure de transacción. */
function bloquesDeTransaccion(array $tokens): array
{
    $bloques = [];
    $n = count($tokens);

    for ($i = 0; $i < $n; $i++) {
        // Busca `DB::transaction(` o `->transaction(`
        if (!is_array($tokens[$i]) || $tokens[$i][0] !== T_STRING || $tokens[$i][1] !== 'transaction') {
            continue;
        }

        // Avanza hasta la primera llave de apertura del closure.
        $profundidadParen = 0;
        $j = $i + 1;
        $abre = null;

        for (; $j < $n; $j++) {
            $t = $tokens[$j];
            $texto = is_array($t) ? $t[1] : $t;

            if ($texto === '(') { $profundidadParen++; }
            elseif ($texto === ')') {
                $profundidadParen--;
                if ($profundidadParen <= 0) { break; }
            } elseif ($texto === '{' && $profundidadParen >= 1) {
                $abre = $j;
                break;
            }
        }

        if ($abre === null) {
            continue;
        }

        // Recorre hasta la llave de cierre correspondiente.
        $profundidadLlave = 0;
        for ($k = $abre; $k < $n; $k++) {
            $texto = is_array($tokens[$k]) ? $tokens[$k][1] : $tokens[$k];
            if ($texto === '{') { $profundidadLlave++; }
            elseif ($texto === '}') {
                $profundidadLlave--;
                if ($profundidadLlave === 0) {
                    $bloques[] = [$abre, $k];
                    break;
                }
            }
        }
    }

    return $bloques;
}

$infracciones = [];
$archivosRevisados = 0;

$it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($raiz, FilesystemIterator::SKIP_DOTS));
foreach ($it as $archivo) {
    if ($archivo->getExtension() !== 'php') {
        continue;
    }
    $archivosRevisados++;

    $codigo = file_get_contents($archivo->getPathname());
    $tokens = token_get_all($codigo);

    foreach (bloquesDeTransaccion($tokens) as [$desde, $hasta]) {
        for ($i = $desde; $i <= $hasta; $i++) {
            if (!is_array($tokens[$i]) || $tokens[$i][0] !== T_RETURN) {
                continue;
            }

            // Mira los siguientes tokens significativos del `return`.
            $siguiente = '';
            for ($j = $i + 1; $j <= $hasta && strlen($siguiente) < 40; $j++) {
                if (is_array($tokens[$j]) && in_array($tokens[$j][0], [T_WHITESPACE, T_COMMENT, T_DOC_COMMENT], true)) {
                    continue;
                }
                $siguiente .= is_array($tokens[$j]) ? $tokens[$j][1] : $tokens[$j];
            }

            if (preg_match('/^(Legacy::|response\(|\\\\?App\\\\Support\\\\Legacy::)/', $siguiente)) {
                $infracciones[] = [
                    'archivo' => str_replace(realpath(__DIR__ . '/../..') . DIRECTORY_SEPARATOR, '', $archivo->getPathname()),
                    'linea'   => $tokens[$i][2],
                    'codigo'  => 'return ' . substr($siguiente, 0, 40),
                ];
            }
        }
    }
}

printf("Revisados %d archivos PHP en %s\n", $archivosRevisados, $raiz);

if ($infracciones === []) {
    echo "OK  ningún `return` de respuesta dentro de una transacción.\n";
    exit(0);
}

echo "\nFALLO  respuestas devueltas dentro de una transacción:\n\n";
foreach ($infracciones as $x) {
    printf("  %s:%d\n      %s…\n", $x['archivo'], $x['linea'], $x['codigo']);
}
echo "\nDentro de DB::transaction() el error debe salir con `throw ApiException::make(...)`.\n";
echo "Con `return`, el closure retorna con normalidad y la transacción HACE COMMIT.\n";
exit(1);
