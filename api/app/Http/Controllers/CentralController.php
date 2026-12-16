<?php

namespace App\Http\Controllers;

use App\Models\Tenant;
use App\Support\ArchivoLocal;
use App\Support\CicloLocal;
use App\Support\Rol;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Stancl\Tenancy\Database\Models\Domain;

final class CentralController
{
    public function login(Request $r)
    {
        $r->validate(['usuario' => 'required|string|max:50', 'password' => 'required|string|max:72']);
        $op = DB::table('operadores')->where('usuario', $r->usuario)->first();
        abort_unless($op && password_verify($r->password, $op->hash), 401, 'Credenciales inválidas.');
        $token = bin2hex(random_bytes(32));
        $updated = DB::table('operadores')->where('usuario', $op->usuario)->where('hash', $op->hash)
            ->update(['sesion' => hash('sha256', $token), 'vence' => time() + 28800]);
        abort_unless($updated, 401, 'Credenciales inválidas.');

        return compact('token');
    }

    public function logout(Request $r)
    {
        DB::table('operadores')->where('sesion', hash('sha256', $r->bearerToken()))->update(['sesion' => null, 'vence' => 0]);

        return response()->noContent();
    }

    public function cambiarPassword(Request $r)
    {
        $data = $r->validate([
            'current_password' => 'required|string|max:72',
            'password' => 'required|string|confirmed|different:current_password',
        ], [
            'password.confirmed' => 'Las contraseñas nuevas no coinciden.',
            'password.different' => 'Elige una contraseña distinta de la actual.',
        ]);
        $password = $data['password'];
        if (mb_strlen($password) < 8 || strlen($password) > 72 || str_contains($password, "\0")) {
            throw ValidationException::withMessages(['password' => 'Usa al menos 8 caracteres y un máximo de 72 bytes.']);
        }

        DB::transaction(function () use ($r, $data, $password) {
            $sesion = DB::table('operadores')->where('usuario', $r->attributes->get('operador'))
                ->where('sesion', hash('sha256', (string) $r->bearerToken()));
            $operador = $sesion->lockForUpdate()->first();
            abort_unless($operador && $operador->vence > time(), 401, 'Inicie sesión en el panel.');
            if (! password_verify($data['current_password'], $operador->hash)) {
                throw ValidationException::withMessages(['current_password' => 'La contraseña actual es incorrecta.']);
            }

            $sesion->update(['hash' => password_hash($password, PASSWORD_DEFAULT), 'sesion' => null, 'vence' => 0]);
        });

        return response()->noContent();
    }

    public function index(Request $r)
    {
        return ['dominio' => config('tenancy.central_domains.0'), 'locales' => DB::table('altas')->latest()->get()->map(fn ($a) => CicloLocal::actualizar($a)),
            'precios' => CicloLocal::PRECIOS, 'motivos' => CicloLocal::MOTIVOS,
            'operador' => DB::table('operadores')->where('usuario', $r->attributes->get('operador'))->first(['usuario', 'nombre', 'logo'])];
    }

    public function guardarPerfil(Request $r)
    {
        $datos = $r->validate([
            'nombre' => 'nullable|string|max:100',
            'usuario' => ['sometimes', 'required', 'string', 'regex:/^[a-zA-Z0-9_.-]{3,50}$/D'],
        ], [
            'usuario.regex' => 'Usa entre 3 y 50 letras sin tildes, números, puntos, guiones o guiones bajos.',
        ]);
        if ($r->hasFile('logo')) {
            $datos['logo'] = $this->imagen($r);
        }

        try {
            return DB::transaction(function () use ($r, $datos) {
                $sesion = DB::table('operadores')->where('sesion', hash('sha256', (string) $r->bearerToken()));
                $operador = (clone $sesion)->lockForUpdate()->first(['vence']);
                abort_unless($operador && $operador->vence > time(), 401, 'Inicie sesión en el panel.');
                $sesion->update($datos);

                return $sesion->first(['usuario', 'nombre', 'logo']);
            });
        } catch (UniqueConstraintViolationException $e) {
            throw ValidationException::withMessages(['usuario' => 'Este usuario de acceso ya está en uso.']);
        }
    }

    public function historial(string $local)
    {
        return ['eventos' => DB::table('historial_local')->where('local', $local)->orderByDesc('id')->limit(100)->get(),
            'reservados' => DB::table('domains')->where('tenant_id', $local)->pluck('domain')];
    }

    public function exportar(Request $r, string $local)
    {
        $data = $r->validate(['titular' => 'accepted', 'clave' => 'required|string|min:14|max:96|confirmed', 'revision' => 'required|integer']);
        $actor = $r->attributes->get('operador');
        $file = null;
        try {
            DB::transaction(function () use ($data, $actor, $local, &$file) {
                $a = DB::table('altas')->where('local', $local)->lockForUpdate()->first();
                abort_unless($a && $a->estado === 'Listo' && $a->archivado && ! $a->eliminado
                    && $a->revision === (int) $data['revision'] && ! $a->baja_hasta && $a->bloqueo !== 'Seguridad', 409, 'Archivo bloqueado. Actualiza la lista o cancela la baja.');
                $file = ArchivoLocal::generar($a, $data['clave']);
                CicloLocal::guardar($a, [], $actor, 'Exportar', 'Titular verificado. ZIP de datos operativos.');
            });

            return response()->download($file, $local.'-titular.zip', ['Content-Type' => 'application/zip'])->deleteFileAfterSend(true);
        } catch (\Throwable $error) {
            if ($file && is_file($file)) {
                unlink($file);
            }
            throw $error;
        }
    }

    public function ciclo(Request $r, string $local)
    {
        $payment = in_array($r->input('accion'), ['Confirmar pago', 'Restaurar'], true);
        $rules = [
            'revision' => 'required|integer|min:0', 'confirmado' => 'accepted', 'motivo' => 'required|string|max:220',
            'accion' => ['required', Rule::in(['Activar prueba', 'Suspender', 'Reactivar', 'Archivar', 'Restaurar', 'Autorizar baja', 'Cancelar baja', 'Confirmar pago', 'Cambiar subdominio'])],
            'causa' => ['required_if:accion,Suspender', Rule::in(CicloLocal::MOTIVOS)],
            'subdominio' => ['required_if:accion,Cambiar subdominio', 'regex:/^[a-z][a-z0-9]{0,39}$/D', 'not_in:www,admin,central,api,mail,smtp,ftp,panel,app,localhost,soporte,root'],
        ];
        if ($r->input('accion') === 'Autorizar baja') {
            $rules += ['dominio' => 'required|string', 'retencion' => 'accepted', 'copias' => 'accepted', 'password' => 'required|string|max:72'];
        }
        if ($payment) {
            $rules += [
                'plan' => ['required', Rule::in(array_keys(CicloLocal::PRECIOS))],
                'periodo' => 'required|in:Mensual,Anual', 'soles' => 'required|integer|min:1',
                'referencia' => ['required', 'string', 'regex:/^[a-zA-Z0-9_.-]{3,80}$/D'],
            ];
        }
        $data = $r->validate($rules, [
            'referencia.*' => 'Referencia de pago: indica la referencia única sin espacios (3 a 80 caracteres).',
            'subdominio.*' => 'Nuevo subdominio: reservado o inválido. Empieza con letra y usa solo minúsculas y números.',
            'motivo.*' => 'Motivo o detalle: explica brevemente el motivo de la operación.',
            'causa.*' => 'Tipo de suspensión: selecciona una causa válida.',
            'dominio.*' => 'Confirmación de dominio: escribe exactamente el dominio del local.',
            'confirmado.*' => 'Confirmación: marca la casilla para confirmar la operación.',
        ]);
        if ($data['accion'] === 'Autorizar baja') {
            $hash = DB::table('operadores')->where('usuario', $r->attributes->get('operador'))->value('hash');
            abort_unless(password_verify($data['password'], $hash), 403, 'No se pudo confirmar la identidad del operador.');
            unset($data['password']);
        }
        CicloLocal::ejecutar($local, $r->attributes->get('operador'), $data);

        return response()->noContent();
    }

    private function imagen(Request $r): string
    {
        $file = $r->validate(['logo' => 'bail|required|file|max:4096|mimes:jpg,jpeg,png,webp|dimensions:max_width=2048,max_height=2048'], [
            'logo.uploaded' => 'No se completó la subida del logo. Revisa el límite de carga del servidor.',
            'logo.max' => 'El logo supera los 4 MB.',
            'logo.mimes' => 'El logo debe ser un archivo PNG, JPEG o WebP.',
            'logo.dimensions' => 'El servidor no pudo leer las dimensiones del logo o superan los 2048 px por lado.',
            'logo.*' => 'Selecciona un archivo de imagen válido.',
        ])['logo'];
        $img = @imagecreatefromstring($file->get());
        abort_unless($img, 422, 'Imagen inválida.');
        $w = min(320, imagesx($img));
        $scaled = imagescale($img, $w, max(1, (int) round(imagesy($img) * $w / imagesx($img))));
        imagesavealpha($scaled, true);
        ob_start();
        imagepng($scaled);

        return 'data:image/png;base64,'.base64_encode(ob_get_clean());
    }

    public function logo(Request $r, string $local)
    {
        $logo = $this->imagen($r);
        DB::table('altas')->where('local', $local)->whereNull('archivado')->update(compact('logo'));

        return response()->noContent();
    }

    public function identidadIndependiente()
    {
        abort_if(config('tenancy.enabled'), 404);
        $marca = DB::table('identidad_negocio')->where('id', 1)->first(['nombre', 'logo']);

        return response()->json($marca ?? ['nombre' => 'Sauna', 'logo' => null])
            ->header('Cache-Control', 'no-store');
    }

    public function identidadLocal(Request $r)
    {
        $alta = $r->attributes->get('alta');
        if (config('tenancy.enabled')) {
            abort_unless(tenancy()->initialized && $alta && $alta->local === tenant()->getTenantKey(), 404);
        }

        $datos = $r->validate(['nombre' => 'required|string|max:100']);
        if ($r->file('logo') !== null) {
            $datos['logo'] = $this->imagen($r);
        }
        if (! config('tenancy.enabled')) {
            DB::table('identidad_negocio')->upsert([['id' => 1] + $datos], ['id'], array_keys($datos));

            return $this->identidadIndependiente();
        }
        $local = DB::connection('central')->table('altas')->where('local', $alta->local)
            ->where('solicitud', $alta->solicitud)->where('estado', 'Listo')
            ->whereNull('archivado')->whereNull('suspendido');
        $local->update($datos);
        $identidad = $local->first(['nombre', 'logo']);
        abort_unless($identidad, 409, 'El local no está disponible para editar.');

        return $identidad;
    }

    public function crear(Request $r)
    {
        $data = $r->validate([
            'solicitud' => 'required|uuid', 'nombre' => 'required|string|max:100', 'propietario' => 'required|string|max:100',
            'whatsapp' => ['required', 'string', 'regex:/^\+?[1-9][0-9]{8,14}$/D'],
            'usuario' => 'required|alpha_dash:ascii|min:3|max:50',
            'local' => ['required', 'regex:/^[a-z][a-z0-9]{0,39}$/D', 'not_in:www,admin,central,api,mail,smtp,ftp,panel,app,localhost,soporte,root'],
            'ciudad' => 'nullable|string|max:80', 'ruc' => 'nullable|digits:11', 'catalogo' => 'required|boolean',
            'tipo' => 'required|in:nuevo,existente',
        ], [
            'local.*' => 'Subdominio: elige uno disponible de hasta 40 caracteres (empieza con letra, solo minúsculas y números).',
            'usuario.*' => 'Usuario del administrador: usa de 3 a 50 letras, números, guiones o guiones bajos sin espacios.',
            'whatsapp.*' => 'WhatsApp: ingresa de 9 a 15 dígitos numéricos sin espacios ni empezar en 0 (ej. 987654321 o +51987654321).',
            'ruc.*' => 'RUC: debe tener exactamente 11 dígitos numéricos.',
            'nombre.*' => 'Nombre del sauna: ingresa el nombre comercial del local.',
            'propietario.*' => 'Nombre del propietario: ingresa el nombre completo del titular.',
            'ciudad.*' => 'Ciudad: máximo 80 caracteres.',
        ]);
        $existing = $data['tipo'] === 'existente';
        unset($data['tipo']);
        $data['catalogo'] = (int) $data['catalogo'];
        abort_if($existing && $data['catalogo'], 422, 'Una migración no admite plantilla.');
        $local = $data['local'];
        $domain = $local.'.'.config('tenancy.central_domains.0');
        abort_unless(filter_var($domain, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME)
            && preg_match('/^[a-z][a-z0-9_]{0,63}$/D', config('tenancy.database.prefix').$local), 422, 'Dominio inválido.');
        $data += ['dominio' => $domain, 'operador' => $r->attributes->get('operador'), 'estado' => $existing ? 'Migración pendiente' : 'Pendiente',
            'created_at' => now(), 'updated_at' => now(), 'logo' => $r->hasFile('logo') ? $this->imagen($r) : null];
        try {
            if (! DB::table('dominios_retirados')->where('dominio', $domain)->exists() && ! Tenant::find($local) && ! Domain::where('domain', $domain)->exists()) {
                DB::table('altas')->insert($data);

                return response()->json(compact('local'), 201);
            }
        } catch (UniqueConstraintViolationException) {
            // Una respuesta perdida puede provocar un segundo POST idéntico.
        }
        $previous = DB::table('altas')->where('solicitud', $data['solicitud'])->first();
        abort_unless($previous && $previous->local === $local && $previous->operador === $data['operador'], 409, 'Subdominio o solicitud en uso.');

        foreach (['nombre', 'propietario', 'whatsapp', 'usuario', 'ciudad', 'ruc', 'catalogo', 'dominio', 'logo'] as $field) {
            abort_if((string) $previous->$field !== (string) ($data[$field] ?? ''), 409, 'La solicitud ya se registró con otros datos.');
        }
        abort_if($existing !== ($previous->estado === 'Migración pendiente'), 409, 'La incorporación ya se registró con otro tipo.');

        return compact('local');
    }

    public function reintentar(string $local)
    {
        abort_unless(DB::table('altas')->where('local', $local)->where('estado', 'Error')
            ->update(['estado' => 'Pendiente', 'paso' => null, 'updated_at' => now()]), 409);

        return response()->noContent();
    }

    public function preparar(string $local)
    {
        abort_unless(
            config('tenancy.enabled') && app()->environment('local', 'testing'),
            403,
            'La preparación desde el panel solo está disponible en entorno local.'
        );
        $a = DB::table('altas')->where('local', $local)->first();
        abort_unless($a && in_array($a->estado, ['Pendiente', 'Error'], true), 409, 'El local no está pendiente de preparación.');

        $exit = Artisan::call('central:preparar', ['local' => $local]);
        if ($exit !== 0) {
            $detalle = trim(Artisan::output());
            abort(422, $detalle !== ''
                ? "No se pudo preparar desde la web ({$detalle}). Si la cuenta SQL web no tiene permisos de creación, ejecuta php artisan central:preparar {$local} en consola."
                : "No se pudo preparar desde la web. Ejecuta php artisan central:preparar {$local} en consola.");
        }

        return response()->noContent();
    }

    public function emitir(Request $r, string $local)
    {
        return $this->gestionarClaveTemporal($r, $local, false);
    }

    public function recuperar(Request $r, string $local)
    {
        return $this->gestionarClaveTemporal($r, $local, true);
    }

    private function gestionarClaveTemporal(Request $r, string $local, bool $recuperacion)
    {
        if ($r->isMethod('POST')) {
            $r->validate(['verificado' => 'accepted', 'version' => 'required|integer|min:0', ...(
                $recuperacion ? [] : ['regenerar' => 'required|boolean']
            )]);
        }
        $a = DB::table('altas')->where('local', $local)->where('estado', 'Listo')->first();
        abort_unless($a && ! CicloLocal::actualizar($a)->archivado && $a->bloqueo !== 'Seguridad', 409, 'Acceso bloqueado.');
        $tenant = Tenant::findOrFail($local);
        abort_unless($a && $tenant->solicitud === $a->solicitud && $tenant->domains()->where('domain', $a->dominio)->exists(), 409);
        $central = DB::connection('central')->getDatabaseName();
        try {
            tenancy()->initialize($tenant);
            abort_unless(DB::selectOne('SELECT DATABASE() AS nombre')->nombre === $tenant->database()->getName()
                && $tenant->database()->getName() !== $central, 409, 'Conexión de local incorrecta.');

            return DB::transaction(function () use ($a, $r, $recuperacion, $central) {
                if ($recuperacion) {
                    // Ambas bases están en el mismo servidor. La emisión y su historial se confirman juntos.
                    $vigente = DB::table($central.'.altas')->where('local', $a->local)->lockForUpdate()->first();
                    abort_unless($vigente && $vigente->solicitud === $a->solicitud
                        && $vigente->dominio === $a->dominio && $vigente->whatsapp === $a->whatsapp
                        && $vigente->estado === 'Listo' && ! $vigente->archivado && $vigente->bloqueo !== 'Seguridad', 409, 'Acceso bloqueado.');
                }
                $q = DB::table('usuarios')->where('alta', $a->solicitud);
                if ($r->isMethod('POST') && ! $recuperacion) {
                    $q->where('username', $a->usuario);
                }
                $u = $q->lockForUpdate()->first();
                abort_unless($u, 409, 'No se encontró al administrador titular.');
                $venceRecuperacion = $u->temporal_vence ?? null;
                $puedeRecuperar = $u->activo && $u->version_acceso > 0
                    && ($u->temporal_emitida === null || $venceRecuperacion !== null)
                    && Rol::tiene($u->id, 'ADMINISTRADOR');
                if (! $r->isMethod('POST')) {
                    return ['usuario' => $u->username, 'version' => (int) $u->version_acceso,
                        'venceClave' => $u->temporal_emitida ? ($venceRecuperacion ?? $u->temporal_emitida + 604800) : null,
                        'finalizado' => (bool) $u->version_acceso && (! $u->temporal_emitida || ! $u->activo || $venceRecuperacion !== null),
                        'puedeRecuperar' => $puedeRecuperar];
                }
                abort_unless((int) $u->version_acceso === $r->integer('version'), 409, 'El acceso cambió. Actualiza la ficha.');
                if ($recuperacion) {
                    abort_unless($puedeRecuperar && trim((string) $a->whatsapp) !== '', 409, 'La recuperación del titular no está disponible.');
                    abort_unless(Schema::hasColumn('usuarios', 'temporal_vence'), 409, 'Actualiza las migraciones del local para habilitar la recuperación.');
                } else {
                    abort_unless(! $u->version_acceso || ($u->activo && $u->temporal_emitida && $venceRecuperacion === null),
                        409, 'El primer acceso ya terminó o está bloqueado.');
                    abort_if((bool) $u->version_acceso !== $r->boolean('regenerar'), 409, 'Para reemplazar la clave anterior confirme la regeneración.');
                }
                $password = bin2hex(random_bytes(12));
                $now = time();
                $vence = $now + ($recuperacion ? 86400 : 604800);
                $cambios = ['password_hash' => password_hash($password, PASSWORD_DEFAULT),
                    'temporal_emitida' => $now, 'version_acceso' => $u->version_acceso + 1];
                if ($recuperacion) {
                    $cambios['temporal_vence'] = $vence;
                    DB::table($central.'.historial_local')->insert([
                        'local' => $a->local, 'operador' => $r->attributes->get('operador'),
                        'accion' => 'Recuperación de acceso', 'motivo' => 'Identidad del titular y WhatsApp verificados',
                        'fecha' => $now, 'antes' => '{}', 'despues' => json_encode(['usuario' => $u->username, 'venceClave' => $vence], JSON_THROW_ON_ERROR),
                    ]);
                } else {
                    $cambios['activo'] = 1;
                }
                $q->update($cambios);

                return ['password' => $password, 'vence' => $vence, 'usuario' => $u->username];
            });
        } finally {
            tenancy()->end();
        }
    }
}
