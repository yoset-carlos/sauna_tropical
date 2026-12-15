<?php

namespace App\Console\Commands;

use App\Models\Tenant;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class PrepararLocales extends Command
{
    protected $signature = 'central:preparar {local?}';

    protected $description = 'Procesa altas pendientes o reanuda un alta interrumpida por identificador';

    public function handle(): int
    {
        if (! config('tenancy.enabled') || ! app()->environment('local', 'testing') || tenancy()->initialized) {
            return self::FAILURE;
        }
        $central = DB::connection('central');
        $id = $this->argument('local');
        $ids = $id ? [$id] : $central->table('altas')->where('estado', 'Pendiente')->pluck('local');
        $failed = false;
        foreach ($ids as $key) {
            // El bloqueo se libera también si muere el proceso de consola.
            $lock = hash('sha256', $central->getDatabaseName().':'.strtolower($key));
            if (! $central->selectOne('SELECT GET_LOCK(?, 0) AS ok', [$lock])->ok) {
                continue;
            }
            $query = $central->table('altas')->where('local', $key);
            try {
                $a = $query->first();
                if (! $a || ! in_array($a->estado, ['Pendiente', 'Error', 'Preparando'], true)) {
                    continue;
                }
                $query->update(['estado' => 'Preparando', 'paso' => 'Estructura', 'updated_at' => now()]);
                if ($this->call('locales:crear', ['local' => $a->local, '--solicitud' => $a->solicitud]) !== 0) {
                    throw new \RuntimeException('No se pudo preparar la estructura.');
                }
                $query->update(['paso' => 'Configuración']);
                $tenant = Tenant::findOrFail($a->local);
                try {
                    tenancy()->initialize($tenant);
                    $files = app('migrator')->getMigrationFiles(database_path('migrations'));
                    if (! $files || array_diff(array_keys($files), DB::table('migrations')->pluck('migration')->all())
                        || ! Schema::hasColumns('usuarios', ['alta', 'version_acceso', 'temporal_emitida'])) {
                        throw new \RuntimeException('Estructura incompleta.');
                    }
                    foreach (['productos', 'roles', 'configuracion', 'configuracion_sistema', 'categorias_producto', 'usuario_roles',
                        'clientes', 'ingresos', 'boletas', 'sesiones_caja', 'historial_stock', 'tarifas', 'consumos', 'auditoria', 'recursos', 'servicios_activos'] as $table) {
                        if (! Schema::hasTable($table)) {
                            throw new \RuntimeException("Falta $table.");
                        }
                    }
                    DB::transaction(fn () => $this->inicializar($a));
                } finally {
                    tenancy()->end();
                }
                $central->transaction(function () use ($tenant, $a, $query) {
                    $tenant->domains()->firstOrCreate(['domain' => $a->dominio]);
                    $query->update(['estado' => 'Listo', 'paso' => null, 'updated_at' => now()]);
                });
                $this->info("Listo: $a->dominio");
            } catch (\Throwable $e) {
                $query->update(['estado' => 'Error', 'updated_at' => now()]);
                $this->error($a->local.' — '.get_class($e).' en '.basename($e->getFile()).':'.$e->getLine());
                $failed = true;
            } finally {
                $central->selectOne('SELECT RELEASE_LOCK(?)', [$lock]);
            }
        }

        return $failed ? self::FAILURE : self::SUCCESS;
    }

    private function inicializar(object $a): void
    {
        $owner = DB::table('usuarios')->where('alta', $a->solicitud)->first();
        $defaults = ['moneda' => 'PEN', 'zona_horaria' => 'America/Lima', 'auditoria' => 'true',
            'metodos_pago' => '{"EFECTIVO":true,"YAPE":true,"PLIN":false,"TRANSFERENCIA":false}'];
        if (! $owner) {
            if (DB::table('usuarios')->exists() || DB::table('productos')->exists()) {
                throw new \RuntimeException('Se requiere revisión de datos existentes.');
            }
            foreach (['ADMINISTRADOR', 'RECEPCIONISTA', 'COCINA'] as $rol) {
                DB::table('roles')->insert(['nombre' => $rol, 'permisos' => '[]', 'es_admin' => $rol === 'ADMINISTRADOR']);
            }
            $uid = DB::table('usuarios')->insertGetId([
                'alta' => $a->solicitud, 'username' => $a->usuario, 'nombre_completo' => $a->propietario,
                'activo' => 0, 'password_hash' => password_hash(bin2hex(random_bytes(32)), PASSWORD_DEFAULT),
            ]);
            DB::table('usuario_roles')->insert(['usuario_id' => $uid, 'rol_id' => DB::table('roles')->where('nombre', 'ADMINISTRADOR')->value('id')]);
            foreach ([
                ['EMPRESA_NOMBRE', $a->nombre, 'EMPRESA', 'Nombre o razón social del establecimiento'],
                ['EMPRESA_RUC', $a->ruc, 'EMPRESA', 'RUC comercial para comprobantes'],
                ['EMPRESA_DIRECCION', '', 'EMPRESA', 'Dirección física del local'],
                ['EMPRESA_TELEFONO', '', 'EMPRESA', 'Teléfono o WhatsApp de contacto'],
                ['MONEDA_PRINCIPAL', 'SOL', 'SISTEMA', 'Símbolo o código de moneda principal'],
                ['IMPRESORA_TICKET', 'TICKET-80MM', 'IMPRESION', 'Formato o impresora térmica de tickets'],
            ] as [$codigo, $valor, $categoria, $descripcion]) {
                DB::table('configuracion')->insert(compact('codigo', 'valor', 'categoria', 'descripcion'));
            }
            foreach ($defaults as $clave => $valor) {
                $tipo = match ($clave) {
                    'auditoria' => 'BOOLEAN','metodos_pago' => 'JSON',default => 'STRING'
                };
                DB::table('configuracion_sistema')->insert(compact('clave', 'valor', 'tipo'));
            }
            if ($a->catalogo) {
                foreach (['Entradas', 'Bebidas', 'Alquileres', 'Servicios'] as $orden => $nombre) {
                    DB::table('categorias_producto')->insert(compact('nombre', 'orden'));
                }
            }
        }
        if (! DB::table('usuarios as u')->join('usuario_roles as ur', 'ur.usuario_id', '=', 'u.id')->join('roles as r', 'r.id', '=', 'ur.rol_id')
            ->where('u.alta', $a->solicitud)->where('u.username', $a->usuario)->where('r.nombre', 'ADMINISTRADOR')->where('r.activo', 1)->exists()
            || DB::table('configuracion_sistema')->whereIn('clave', array_keys($defaults))->count() !== count($defaults)
            || ! DB::table('configuracion')->where('codigo', 'EMPRESA_NOMBRE')->value('valor')) {
            throw new \RuntimeException('Configuración incompleta.');
        }
    }
}
