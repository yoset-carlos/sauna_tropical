<?php

namespace App\Console\Commands;

use App\Support\ArchivoLocal;
use App\Support\CicloLocal;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

final class ArchivoComercial extends Command
{
    protected $signature = 'central:archivo {local} {accion : respaldo o eliminar}';

    protected $description = 'Respaldo técnico cifrado o ejecución manual de una baja autorizada en Laragon';

    public function handle(): int
    {
        $id = $this->argument('local');
        $accion = $this->argument('accion');
        $cfg = config('database.connections.central');
        if (! app()->environment('local', 'testing') || ! config('tenancy.enabled') || tenancy()->initialized
            || ! in_array($cfg['host'], ['127.0.0.1', 'localhost'], true) || ! preg_match('/^[a-z][a-z0-9]{0,39}$/D', $id)
            || ! in_array($accion, ['respaldo', 'eliminar'], true)) {
            return self::FAILURE;
        }
        $row = DB::table('altas')->where('local', $id)->first();
        if (! $row || ! $row->archivado || $row->eliminado) {
            return self::FAILURE;
        }
        $key = null;
        if ($accion === 'respaldo') {
            // La consola oculta de Windows no lee claves canalizadas desde el contrato de QA.
            $testingPipe = app()->environment('testing') && ! stream_isatty(STDIN);
            $key = $testingPipe ? rtrim((string) fgets(STDIN), "\r\n") : (string) $this->secret('Clave de cifrado de al menos 14 caracteres');
            $repeat = $testingPipe ? rtrim((string) fgets(STDIN), "\r\n") : (string) $this->secret('Repita la clave');
            if (strlen($key) < 14 || strlen($key) > 96 || ! hash_equals($key, $repeat)) {
                return self::FAILURE;
            }
        } else {
            if (! $row->revision_baja || $row->revision_baja > time() || $row->baja_hasta <= time()) {
                return self::FAILURE;
            }
            $this->warn("Baja irreversible de $row->dominio. Se borrará la base operativa.");
            if ($this->ask('Escriba ELIMINAR seguido de un espacio y el dominio exacto') !== 'ELIMINAR '.$row->dominio) {
                return self::FAILURE;
            }
        }

        return DB::transaction(function () use ($id, $row, $accion, $key, $cfg) {
            $a = DB::table('altas')->where('local', $id)->lockForUpdate()->first();
            if (! $a || $a->estado !== 'Listo' || $row->revision !== $a->revision || $a->eliminado || ! $a->archivado) {
                return self::FAILURE;
            }
            if ($accion === 'respaldo') {
                if ($a->baja_hasta) {
                    return self::FAILURE;
                }
                $file = ArchivoLocal::generar($a, $key, true);
                CicloLocal::guardar($a, [], 'consola', 'Respaldo', 'Copia SQL cifrada');
                $this->line($file);

                return self::SUCCESS;
            }
            if (! $a->revision_baja || $a->revision_baja > time() || $a->baja_hasta <= time()) {
                return self::FAILURE;
            }
            $permit = DB::table('historial_local')->where('local', $id)->latest('id')->first();
            if (! $permit || $permit->accion !== 'Autorizar baja' || $permit->fecha + 900 < time()) {
                return self::FAILURE;
            }
            // El SELECT de identidad en la transacción central bloquearía el DROP de la otra conexión.
            config(['database.connections.retiro' => $cfg]);
            $db = ArchivoLocal::verificar($a, 'retiro');
            DB::connection('retiro')->statement('SET SESSION lock_wait_timeout = 8');
            foreach (DB::table('domains')->where('tenant_id', $id)->pluck('domain') as $domain) {
                DB::table('dominios_retirados')->insert(['dominio' => $domain, 'local' => $id]);
            }
            // Las reservas y la auditoría se confirman al terminar el DDL.
            CicloLocal::guardar($a, ['eliminado' => time(), 'baja_hasta' => null], $permit->operador, 'Baja definitiva', 'Confirmación manual en consola');
            DB::table('altas')->where('local', $id)->update([
                'nombre' => 'Local retirado', 'propietario' => '', 'usuario' => '', 'whatsapp' => '', 'logo' => null, 'ciudad' => null, 'ruc' => null,
            ]);
            DB::table('tenants')->where('id', $id)->delete();
            // MariaDB hace commit implícito del DDL. Evitarlo en la conexión de la central.
            DB::connection('retiro')->statement('DROP DATABASE '.chr(96).$db.chr(96));
            $this->info('Base operativa eliminada. Dominios reservados.');

            return self::SUCCESS;
        });
    }
}
