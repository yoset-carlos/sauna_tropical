<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Models\Tenant;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Stancl\Tenancy\Database\Models\Domain;

final class CrearLocal extends Command
{
    protected $signature = 'locales:crear {local : Identificador del subdominio} {--solicitud=}';
    protected $description = 'Prepara la base de un local y publica su dominio tras migrarla';

    public function handle(): int
    {
        if (!config('tenancy.enabled') || !app()->environment('local', 'testing') || tenancy()->initialized) {
            $this->error('Se requiere el contexto central multitenant local o de pruebas.');
            return self::FAILURE;
        }

        $id = $this->argument('local');
        $domain = $id.'.'.config('tenancy.central_domains.0');
        $name = config('tenancy.database.prefix').$id;
        if (!preg_match('/^[a-z][a-z0-9]{0,39}$/D', $id)
            || !preg_match('/^[a-z][a-z0-9_]{0,63}$/D', $name)
            || !filter_var($domain, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME)
            || in_array($name, [config('database.connections.central.database'), config('database.connections.mysql.database')], true)) {
            $this->error('Identificador, dominio o nombre de base inválido.');
            return self::FAILURE;
        }

        if (DB::table('dominios_retirados')->where('dominio',$domain)->exists()) {
            $this->error('Dominio reservado permanentemente.');
            return self::FAILURE;
        }
        $tenant = Tenant::find($id);
        $alta = DB::table('altas')->where('local', $id)->first();
        $ticket = $this->option('solicitud');
        if (($alta && (!$ticket || $alta->solicitud !== $ticket || $alta->estado !== 'Preparando' || $alta->dominio !== $domain))
            || ($ticket && (!$alta || ($tenant && $tenant->solicitud !== $ticket)))) {
            $this->error('Reserva incompatible.');
            return self::FAILURE;
        }
        $registered = Domain::where('domain', $domain)->first();
        if ($registered && $registered->tenant_id !== $id) {
            $this->error('Dominio ocupado.');
            return self::FAILURE;
        }

        if (!$tenant) {
            $tenant = new Tenant(['id' => $id]);
            $manager = $tenant->database()->manager();
            if ($manager->databaseExists($name)) {
                $this->error('La base ya existe y no está vinculada al local.');
                return self::FAILURE;
            }
            $tenant->database()->makeCredentials();
            if ($ticket) {
                $tenant->solicitud = $ticket;
            }
            $tenant->save();
            try {
                if (!$manager->createDatabase($tenant)) {
                    throw new \RuntimeException('No se pudo crear la base del local.');
                }
            } catch (\Throwable $e) {
                $tenant->delete();
                throw $e;
            }
        }

        if ($tenant->database()->getName() !== $name || !$tenant->database()->manager()->databaseExists($name)) {
            $this->error('La base registrada no corresponde al local o falta. Revise el alta antes de reintentar.');
            return self::FAILURE;
        }

        try {
            tenancy()->initialize($tenant);
            if (DB::selectOne('SELECT DATABASE() AS nombre')->nombre !== $name) {
                throw new \RuntimeException('Conexión incorrecta.');
            }
            $result = $this->call('migrate', ['--path' => ['database/migrations'], '--force' => true]);
            if ($result !== self::SUCCESS) {
                return $result;
            }
        } finally {
            tenancy()->end();
        }

        if (!$ticket && !$registered) {
            $tenant->createDomain($domain);
        }
        if ($ticket) return self::SUCCESS;
        $this->info("Local disponible en {$domain} ({$name}).");
        return self::SUCCESS;
    }
}
