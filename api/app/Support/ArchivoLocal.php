<?php

namespace App\Support;

use App\Models\Tenant;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Symfony\Component\Process\Process;
use ZipArchive;

final class ArchivoLocal
{
    // Lista positiva para excluir sesiones, hashes, PIN y secretos fiscales.
    private const TABLAS = [
        'clientes' => 'id,dni,nombre_completo,telefono,email,direccion',
        'productos' => 'id,nombre,tipo,precio_venta,precio_alquiler,controla_stock,stock',
        'ingresos' => 'id,codigo,cliente_id,fecha_ingreso,fecha_salida,estado,total',
        'boletas' => 'id,serie,numero,ingreso_id,subtotal,total,metodo_pago,created_at',
        'consumos' => 'id,ingreso_id,producto_id,tipo,cantidad,precio_unitario,total,estado_alquiler',
        'servicios_activos' => 'id,ingreso_id,consumo_id,estado,hora_inicio,hora_fin_estimada',
        'sesiones_caja' => 'id,fecha_apertura,fecha_cierre,monto_inicial,monto_final,estado,diferencia',
        'inventario_movimientos' => 'id,producto_id,consumo_id,ingreso_id,tipo,cantidad,saldo_anterior,saldo_posterior',
    ];

    public static function verificar(object $a, string $connection = 'central'): string
    {
        $tenant = Tenant::findOrFail($a->local);
        $db = config('tenancy.database.prefix').$a->local;
        abort_unless($tenant->solicitud === $a->solicitud && $a->archivado && ! $a->eliminado
            && $tenant->database()->getName() === $db && preg_match('/^[a-z][a-z0-9_]{0,63}$/D', $db)
            && ! in_array($db, [config('database.connections.mysql.database'), config('database.connections.central.database')], true)
            && $tenant->domains()->where('domain', $a->dominio)->exists(), 409, 'Archivo no disponible.');
        abort_unless(DB::connection($connection)->table($db.'.usuarios')->where('alta', $a->solicitud)->count() === 1, 409, 'Base incorrecta.');

        return $db;
    }

    public static function generar(object $a, string $clave, bool $tecnico = false): string
    {
        $db = self::verificar($a);
        $dir = storage_path('app/private');
        if (! is_dir($dir) && ! mkdir($dir, 0700, true) && ! is_dir($dir)) {
            throw new RuntimeException('Falta almacenamiento privado.');
        }
        $file = $dir.DIRECTORY_SEPARATOR.'myn-'.bin2hex(random_bytes(16)).'.zip';
        $handle = fopen($file, 'xb');
        if (! $handle) {
            throw new RuntimeException('No se pudo reservar el archivo privado.');
        }
        fclose($handle);
        $zip = new ZipArchive;
        try {
            if ($zip->open($file, ZipArchive::OVERWRITE) !== true || ! $zip->setPassword($clave)) {
                throw new RuntimeException('No se pudo crear el ZIP.');
            }
            $add = static function (string $entry, string $bytes) use ($zip) {
                if (! $zip->addFromString($entry, $bytes) || ! $zip->setEncryptionName($entry, ZipArchive::EM_AES_256)) {
                    throw new RuntimeException('Cifrado ZIP AES no disponible.');
                }
            };
            if ($tecnico) {
                if (PHP_SAPI !== 'cli') {
                    throw new RuntimeException('Solo consola.');
                }
                $cfg = config('database.connections.central');
                $process = new Process([
                    getenv('MYSQL_DUMP') ?: 'mariadb-dump', '--no-defaults', '--host='.$cfg['host'], '--port='.$cfg['port'],
                    '--user='.$cfg['username'], '--single-transaction', '--quick', '--skip-lock-tables', '--hex-blob', $db,
                ], null, ['MYSQL_PWD' => (string) $cfg['password']]);
                $process->setTimeout(180);
                if ($process->run() !== 0 || ! str_contains($process->getOutput(), 'CREATE TABLE '.chr(96).'usuarios')) {
                    throw new RuntimeException('No se pudo completar el respaldo SQL.');
                }
                $add('respaldo.sql', $process->getOutput());
            } else {
                foreach (self::TABLAS as $tabla => $campos) {
                    $parte = 0;
                    $query = DB::connection('central')->table($db.'.'.$tabla)->select(explode(',', $campos));
                    $query->chunkById(1000, function ($rows) use ($add, $tabla, &$parte) {
                        $add($tabla.'-'.(++$parte).'.json', json_encode($rows, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE));
                    });
                    if (! $parte) {
                        $add($tabla.'-1.json', '[]');
                    }
                }
            }
            $add('identidad.json', json_encode(['nombre' => $a->nombre, 'dominio' => $a->dominio, 'tipo' => $tecnico ? 'respaldo' : 'titular', 'fecha' => now()->timestamp], JSON_THROW_ON_ERROR));
            if (! $zip->close()) {
                throw new RuntimeException('No se pudo cerrar el respaldo.');
            }

            return $file;
        } catch (\Throwable $e) {
            unset($zip);
            if (is_file($file)) {
                unlink($file);
            }
            throw $e;
        }
    }
}
