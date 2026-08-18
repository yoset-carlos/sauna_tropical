<?php
/**
 * Utilidades de base de datos del harness: crear el snapshot anonimizado,
 * restaurarlo y volcar tablas concretas para comparar efectos.
 */

declare(strict_types=1);

final class HarnessDb
{
    public function __construct(private array $cfg) {}

    /** Argumentos de conexión comunes a mysql/mysqldump. */
    private function args(): string
    {
        $d = $this->cfg['db'];
        $args = sprintf('--host=%s --port=%d --user=%s', $d['host'], $d['port'], escapeshellarg($d['user']));
        if ($d['pass'] !== '') {
            $args .= ' --password=' . escapeshellarg($d['pass']);
        }
        return $args;
    }

    private function run(string $cmd, ?string &$salida = null): int
    {
        $salida = '';
        $descriptores = [1 => ['pipe', 'w'], 2 => ['pipe', 'w']];
        $p = proc_open($cmd, $descriptores, $pipes);
        if (!is_resource($p)) {
            throw new RuntimeException("No se pudo ejecutar: $cmd");
        }
        $salida = stream_get_contents($pipes[1]) . stream_get_contents($pipes[2]);
        fclose($pipes[1]);
        fclose($pipes[2]);
        return proc_close($p);
    }

    /** Ejecuta SQL suelto contra una base. */
    public function sql(string $base, string $sql): void
    {
        $tmp = $this->cfg['rutas']['tmp'] . '/stmt.sql';
        @mkdir(dirname($tmp), 0777, true);
        file_put_contents($tmp, $sql);
        $cmd = sprintf('"%s" %s --default-character-set=utf8mb4 %s < "%s"',
            $this->cfg['mysql'], $this->args(), escapeshellarg($base), $tmp);
        $code = $this->run($cmd, $out);
        @unlink($tmp);
        if ($code !== 0) {
            throw new RuntimeException("SQL falló en `$base`: $out");
        }
    }

    /** Devuelve la primera columna de la primera fila. */
    public function scalar(string $base, string $sql): ?string
    {
        $cmd = sprintf('"%s" %s --default-character-set=utf8mb4 --skip-column-names --batch %s -e %s',
            $this->cfg['mysql'], $this->args(), escapeshellarg($base), escapeshellarg($sql));
        $this->run($cmd, $out);
        $out = trim($out);
        return $out === '' ? null : explode("\n", $out)[0];
    }

    /**
     * Genera el snapshot: copia la base de origen a la de QA, la anonimiza y
     * la vuelca a disco. Solo hace falta ejecutarlo cuando cambian los datos base.
     */
    public function crearSnapshot(): array
    {
        $d = $this->cfg['db'];
        $tmpDir = $this->cfg['rutas']['tmp'];
        @mkdir($tmpDir, 0777, true);
        $crudo = $tmpDir . '/crudo.sql';

        // 1. Volcado íntegro del origen (estructura + datos + vistas).
        $cmd = sprintf(
            '"%s" %s --databases %s --single-transaction --routines --events '
            . '--skip-dump-date --default-character-set=utf8mb4 --result-file="%s"',
            $this->cfg['mysqldump'], $this->args(), escapeshellarg($d['origen']), $crudo
        );
        if ($this->run($cmd, $out) !== 0) {
            throw new RuntimeException("mysqldump del origen falló: $out");
        }

        // 2. Reapuntar el volcado a la base de QA y neutralizar el DEFINER de la
        //    vista, que rompe la importación si el usuario no existe.
        $sqlTexto = file_get_contents($crudo);
        $sqlTexto = str_replace(
            ['`' . $d['origen'] . '`', "USE `{$d['origen']}`"],
            ['`' . $d['qa'] . '`', "USE `{$d['qa']}`"],
            $sqlTexto
        );
        $sqlTexto = preg_replace('/DEFINER=`[^`]*`@`[^`]*`\s*/', '', $sqlTexto);
        $sqlTexto = str_replace('SQL SECURITY DEFINER', 'SQL SECURITY INVOKER', $sqlTexto);
        file_put_contents($crudo, $sqlTexto);

        // 3. Importar en QA.
        $this->sql('', "DROP DATABASE IF EXISTS `{$d['qa']}`;");
        $cmd = sprintf('"%s" %s --default-character-set=utf8mb4 < "%s"',
            $this->cfg['mysql'], $this->args(), $crudo);
        if ($this->run($cmd, $out) !== 0) {
            throw new RuntimeException("Importación a QA falló: $out");
        }

        // 4. Anonimizar. El snapshot se versiona y se comparte: no puede llevar
        //    datos personales reales ni hashes de contraseñas de producción.
        $this->sql($d['qa'], $this->sqlAnonimizacion());

        // 5. Volcar el snapshot definitivo.
        $destino = $this->cfg['rutas']['snapshot'];
        $cmd = sprintf(
            '"%s" %s --databases %s --single-transaction --routines --events '
            . '--skip-dump-date --default-character-set=utf8mb4 --result-file="%s"',
            $this->cfg['mysqldump'], $this->args(), escapeshellarg($d['qa']), $destino
        );
        if ($this->run($cmd, $out) !== 0) {
            throw new RuntimeException("mysqldump del snapshot falló: $out");
        }
        @unlink($crudo);

        return [
            'archivo' => $destino,
            'bytes'   => filesize($destino),
            'clientes' => (int) $this->scalar($d['qa'], 'SELECT COUNT(*) FROM clientes'),
            'boletas'  => (int) $this->scalar($d['qa'], 'SELECT COUNT(*) FROM boletas'),
            'ingresos' => (int) $this->scalar($d['qa'], 'SELECT COUNT(*) FROM ingresos'),
        ];
    }

    /**
     * Anonimización. Nombres, DNIs y teléfonos se sustituyen por valores
     * derivados del id (deterministas, para que el diff sea estable).
     * Las contraseñas y PIN pasan a un hash conocido de pruebas.
     */
    private function sqlAnonimizacion(): string
    {
        // bcrypt de "test1234", coste 10.
        $hash = '$2y$10$e0NR9pBs0S/xLg2rBQGloe3vN3aB1n0Uu0nS0dJmS0y0y0y0y0y0y';
        return <<<SQL
SET SQL_SAFE_UPDATES = 0;

UPDATE clientes SET
    nombre_completo = CONCAT('CLIENTE PRUEBA ', LPAD(id, 5, '0')),
    dni             = IF(dni IS NULL, NULL, LPAD(10000000 + id, 8, '0')),
    telefono        = IF(telefono IS NULL, NULL, CONCAT('9', LPAD(10000000 + id, 8, '0'))),
    email           = IF(email IS NULL, NULL, CONCAT('cliente', id, '@ejemplo.test')),
    direccion       = IF(direccion IS NULL, NULL, CONCAT('DIRECCION PRUEBA ', id));

-- `boletas` guarda los datos del cliente desnormalizados en el comprobante.
UPDATE boletas SET
    cliente_nombre    = IF(cliente_nombre IS NULL, NULL, CONCAT('CLIENTE PRUEBA ', LPAD(COALESCE(ingreso_id, id), 5, '0'))),
    cliente_dni       = IF(cliente_dni IS NULL, NULL, LPAD(10000000 + id, 8, '0')),
    cliente_direccion = IF(cliente_direccion IS NULL, NULL, CONCAT('DIRECCION PRUEBA ', id));

UPDATE reservas SET
    nombre_temporal   = IF(nombre_temporal IS NULL, NULL, CONCAT('RESERVA PRUEBA ', id)),
    telefono_contacto = IF(telefono_contacto IS NULL, NULL, CONCAT('9', LPAD(20000000 + id, 8, '0')));

UPDATE usuarios SET
    nombre_completo = CONCAT('USUARIO PRUEBA ', LPAD(id, 3, '0')),
    email           = IF(email IS NULL, NULL, CONCAT('usuario', id, '@ejemplo.test')),
    telefono        = IF(telefono IS NULL, NULL, CONCAT('9', LPAD(30000000 + id, 8, '0'))),
    password_hash   = '$hash',
    pin_code        = IF(pin_code IS NULL, NULL, '$hash');

SET SQL_SAFE_UPDATES = 1;
SQL;
    }

    /** Restaura el snapshot en la base de QA. Se llama antes de cada caso. */
    public function restaurar(): void
    {
        $snap = $this->cfg['rutas']['snapshot'];
        if (!is_file($snap)) {
            throw new RuntimeException("No existe el snapshot: $snap. Ejecuta `php snapshot.php --crear`.");
        }
        $cmd = sprintf('"%s" %s --default-character-set=utf8mb4 < "%s"',
            $this->cfg['mysql'], $this->args(), $snap);
        if ($this->run($cmd, $out) !== 0) {
            throw new RuntimeException("Restauración falló: $out");
        }
    }

    /**
     * Vuelca los datos de unas tablas concretas, en orden estable, para poder
     * comparar los efectos de un endpoint en la base.
     */
    /**
     * `SHOW CREATE TABLE` de cada tabla indicada.
     *
     * `volcarTablas()` usa `--no-create-info`: compara DATOS, no estructura. Eso
     * basta hasta que aparece código que altera el esquema en caliente —
     * `IngresosController::syncIngresosColumns()` añade columnas y REESCRIBE la
     * expresión GENERATED de `ingresos.total_personas` cada vez que se toca una
     * tarifa—. Sin esto, dos expresiones distintas darían un diff vacío mientras
     * la tabla queda estructuralmente distinta en cada lado.
     */
    public function volcarEsquema(array $tablas): string
    {
        if ($tablas === []) {
            return '';
        }
        $consultas = implode(' ', array_map(
            static fn (string $t): string => "SHOW CREATE TABLE `$t`;",
            $tablas
        ));
        $tmp = $this->cfg['rutas']['tmp'] . '/schema.sql';
        @mkdir(dirname($tmp), 0777, true);
        file_put_contents($tmp, $consultas);
        $cmd = sprintf('"%s" %s --default-character-set=utf8mb4 --skip-column-names %s < "%s"',
            $this->cfg['mysql'], $this->args(), escapeshellarg($this->cfg['db']['qa']), $tmp);
        $code = $this->run($cmd, $out);
        @unlink($tmp);
        if ($code !== 0) {
            throw new RuntimeException("SHOW CREATE TABLE falló: $out");
        }

        // AUTO_INCREMENT sube con cada alta y no es lo que se está comparando.
        return (string) preg_replace('/ AUTO_INCREMENT=\d+/', '', $out);
    }

    public function volcarTablas(array $tablas): string
    {
        if ($tablas === []) {
            return '';
        }
        $d = $this->cfg['db'];
        $destino = $this->cfg['rutas']['tmp'] . '/tablas.sql';
        @mkdir(dirname($destino), 0777, true);
        $cmd = sprintf(
            '"%s" %s --no-create-info --skip-extended-insert --order-by-primary '
            . '--skip-dump-date --complete-insert --default-character-set=utf8mb4 %s %s --result-file="%s"',
            $this->cfg['mysqldump'], $this->args(), escapeshellarg($d['qa']),
            implode(' ', array_map('escapeshellarg', $tablas)), $destino
        );
        if ($this->run($cmd, $out) !== 0) {
            throw new RuntimeException("Volcado de tablas falló: $out");
        }
        $sql = file_get_contents($destino);
        @unlink($destino);
        return $sql;
    }
}
