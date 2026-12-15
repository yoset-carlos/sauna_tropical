import { useState, type ReactNode } from 'react';
import {
    AlertTriangle,
    Archive,
    Calendar,
    Clock,
    CreditCard,
    Download,
    Globe,
    History,
    ShieldAlert,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CabeceraPagina } from '../components/ui/CabeceraPagina';

export type Comercial = {
    dominio: string;
    nombre: string;
    local: string;
    comercial: string;
    revision: number;
    vence: number | null;
    inicio_prueba: number | null;
    periodo: string | null;
    plan: string | null;
    baja_hasta: number | null;
    eliminado: number | null;
    bloqueo: string | null;
    suspendido: number | null;
    archivado: number | null;
    revision_baja: number | null;
};

export type Historial = {
    reservados: string[];
    eventos: {
        id: number;
        operador: string;
        fecha: number;
        accion: string;
        motivo: string;
        referencia: string | null;
        soles: number | null;
        antes: string;
        despues: string;
    }[];
};

const fecha = (n: number) =>
    new Date(n * 1000).toLocaleString('es-PE', { timeZone: 'America/Lima' });

function varianteComercial(estado: string): 'success' | 'warning' | 'error' | 'info' | 'neutral' {
    if (estado === 'Activo') return 'success';
    if (estado === 'En prueba') return 'info';
    if (estado === 'En tolerancia') return 'warning';
    if (estado === 'Suspendido') return 'error';
    return 'neutral';
}

type Props = {
    local: Comercial;
    historial: Historial;
    precios: Record<string, number[]>;
    motivos: string[];
    exportar: (data: FormData) => void;
    guardar: (data: FormData) => void;
    busy: boolean;
    fieldErrors?: Record<string, string>;
    onClearFieldError?: (campo: string) => void;
    children: ReactNode;
};

const claseInput = (conError?: boolean) =>
    [
        'w-full min-h-10 px-3 py-2 bg-sauna-control border rounded-[10px] outline-none text-sm text-sauna-ink placeholder:text-sauna-ink-muted',
        conError
            ? 'border-sauna-danger focus:ring-2 focus:ring-sauna-danger/30'
            : 'border-sauna-border-strong focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/30',
    ].join(' ');

export default function CicloComercial({
    local: l,
    historial,
    precios,
    motivos,
    guardar,
    exportar,
    busy,
    fieldErrors = {},
    onClearFieldError,
    children,
}: Props) {
    const [accion, setAccion] = useState('');
    const [plan, setPlan] = useState(l.plan || 'Esencial');
    const [periodo, setPeriodo] = useState(l.periodo || 'Mensual');
    const pago = accion === 'Confirmar pago' || accion === 'Restaurar';
    const importe = precios[plan][periodo === 'Mensual' ? 0 : 1];

    const opciones = l.archivado
        ? l.baja_hasta
            ? ['Cancelar baja']
            : ['Restaurar', 'Autorizar baja']
        : [
              l.comercial === 'En configuración' && 'Activar prueba',
              (!l.bloqueo || l.bloqueo === 'Falta de pago') && 'Confirmar pago',
              l.bloqueo !== 'Seguridad' && 'Suspender',
              l.suspendido && 'Reactivar',
              'Cambiar subdominio',
              'Archivar',
          ].filter((o): o is string => typeof o === 'string');

    return (
        <div className="space-y-5">
            <CabeceraPagina
                titulo={l.nombre}
                descripcion={
                    <span className="inline-flex flex-wrap items-center gap-2">
                        <span className="mono text-xs text-sauna-ink-muted">{l.dominio}</span>
                        <Badge variant={varianteComercial(l.comercial)} dots>
                            {l.comercial}
                        </Badge>
                        {l.plan && (
                            <Badge variant="success">
                                {l.plan} · {l.periodo}
                            </Badge>
                        )}
                    </span>
                }
            />

            {/* Resumen de estado y fechas clave */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Card>
                    <div className="flex items-center gap-2.5 text-sm font-semibold text-sauna-ink-secondary">
                        <span className="rounded-lg bg-sauna-green-soft p-2 text-sauna-green">
                            <Calendar aria-hidden="true" className="size-4" />
                        </span>
                        Vigencia comercial
                    </div>
                    <p className="mt-3 text-base font-bold text-sauna-ink cifras">
                        {l.vence ? `${fecha(l.vence)} (Lima)` : 'Sin vencimiento activo'}
                    </p>
                    <p className="mt-1 text-xs text-sauna-ink-muted">
                        {l.plan ? `Plan ${l.plan} (${l.periodo})` : 'Aún sin plan contratado'}
                    </p>
                </Card>

                <Card>
                    <div className="flex items-center gap-2.5 text-sm font-semibold text-sauna-ink-secondary">
                        <span className="rounded-lg bg-sauna-control p-2 text-sauna-ink-secondary">
                            <Globe aria-hidden="true" className="size-4" />
                        </span>
                        Dominios reservados
                    </div>
                    <p className="mono mt-3 truncate text-sm font-semibold text-sauna-ink">
                        {l.dominio}
                    </p>
                    <p className="mt-1 text-xs text-sauna-ink-muted">
                        {historial.reservados.length}{' '}
                        {historial.reservados.length === 1 ? 'dominio vinculado' : 'dominios vinculados'}
                    </p>
                </Card>

                <Card>
                    <div className="flex items-center gap-2.5 text-sm font-semibold text-sauna-ink-secondary">
                        <span
                            className={
                                'rounded-lg p-2 ' +
                                (l.suspendido || l.archivado
                                    ? 'bg-sauna-warning-soft text-sauna-warning'
                                    : 'bg-sauna-green-soft text-sauna-green')
                            }
                        >
                            <Clock aria-hidden="true" className="size-4" />
                        </span>
                        Estado operativo
                    </div>
                    <p className="mt-3 text-base font-bold text-sauna-ink">
                        {l.eliminado
                            ? 'Base eliminada'
                            : l.archivado
                              ? 'Archivado'
                              : l.suspendido
                                ? `Restringido · ${l.bloqueo}`
                                : 'Sin bloqueos activos'}
                    </p>
                    <p className="mt-1 text-xs text-sauna-ink-muted cifras">
                        {l.suspendido
                            ? `Desde ${fecha(l.suspendido)}`
                            : l.archivado
                              ? `Archivado el ${fecha(l.archivado)}`
                              : 'Operación normal según ciclo'}
                    </p>
                </Card>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
                <div className="space-y-5 lg:col-span-2">
                    {l.eliminado ? (
                        <Card className="border-l-4 border-l-sauna-border-strong">
                            <p className="text-sm font-medium text-sauna-ink-secondary">
                                Base operativa eliminada el <strong className="cifras">{fecha(l.eliminado)}</strong>. Los
                                dominios siguen reservados para evitar su reutilización por terceros.
                            </p>
                        </Card>
                    ) : (
                        <>
                            {l.baja_hasta && (
                                <div
                                    role="alert"
                                    className="flex items-start gap-3 rounded-card border border-sauna-danger/30 bg-sauna-danger-soft p-4 text-sm text-sauna-danger"
                                >
                                    <ShieldAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                                    <p className="font-medium">
                                        Autorización de baja vigente hasta{' '}
                                        <strong className="cifras">{fecha(l.baja_hasta)} (Lima)</strong>. Se requiere
                                        confirmación manual en la consola. Cancela la autorización antes de restaurar o
                                        solicitar otra.
                                    </p>
                                </div>
                            )}

                            {l.archivado && l.revision_baja && (
                                <Card className="border-l-4 border-l-amber-500">
                                    <div className="flex items-start gap-3">
                                        <Archive aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-sauna-warning" />
                                        <p className="text-sm text-sauna-ink-secondary">
                                            Archivado el <strong className="cifras">{fecha(l.archivado)}</strong>. Revisar
                                            conservación el <strong className="cifras">{fecha(l.revision_baja)}</strong>.
                                            Sin eliminación automática.
                                        </p>
                                    </div>
                                </Card>
                            )}

                            {l.archivado && !l.baja_hasta && (
                                <Card>
                                    <details className="group">
                                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-sauna-ink">
                                            <span className="inline-flex items-center gap-2">
                                                <Download aria-hidden="true" className="size-4 text-sauna-green" />
                                                <span>Exportar datos del titular</span>
                                            </span>
                                            <span className="text-xs font-semibold text-sauna-green">AES-256 ZIP</span>
                                        </summary>
                                        <form
                                            className="mt-4 space-y-4 border-t border-sauna-border pt-4"
                                            onSubmit={(e) => {
                                                e.preventDefault();
                                                const data = new FormData(e.currentTarget);
                                                data.set('revision', String(l.revision));
                                                exportar(data);
                                            }}
                                        >
                                            <p className="text-sm text-sauna-ink-secondary">
                                                ZIP cifrado con clientes, productos, ingresos, comprobantes, consumos,
                                                servicios, caja e inventario en JSON. Entrega la clave por un canal
                                                separado.
                                            </p>
                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <label className="block space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                                    <span>Clave nueva del ZIP</span>
                                                    <input
                                                        type="password"
                                                        autoComplete="new-password"
                                                        name="clave"
                                                        minLength={14}
                                                        maxLength={96}
                                                        required
                                                        onChange={() => onClearFieldError?.('clave')}
                                                        className={claseInput(Boolean(fieldErrors.clave))}
                                                    />
                                                    {fieldErrors.clave && (
                                                        <span className="block text-xs font-medium text-sauna-danger">
                                                            {fieldErrors.clave}
                                                        </span>
                                                    )}
                                                </label>
                                                <label className="block space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                                    <span>Repetir clave</span>
                                                    <input
                                                        type="password"
                                                        autoComplete="new-password"
                                                        name="clave_confirmation"
                                                        minLength={14}
                                                        maxLength={96}
                                                        required
                                                        className={claseInput(Boolean(fieldErrors.clave))}
                                                    />
                                                </label>
                                            </div>
                                            <p className="text-xs text-sauna-ink-muted">
                                                Mínimo 14 caracteres. Ambas claves deben coincidir exactamente.
                                            </p>
                                            <label className="flex cursor-pointer items-start gap-2.5 rounded-control border border-sauna-border bg-sauna-control p-3 text-sm font-medium text-sauna-ink">
                                                <input
                                                    type="checkbox"
                                                    name="titular"
                                                    value="1"
                                                    required
                                                    className="mt-0.5 size-4 shrink-0 accent-sauna-green"
                                                />
                                                <span>Verifiqué la identidad y autorización del titular.</span>
                                            </label>
                                            <div>
                                                <Button type="submit" disabled={busy}>
                                                    Descargar ZIP cifrado
                                                </Button>
                                            </div>
                                        </form>
                                    </details>
                                </Card>
                            )}

                            <Card>
                                <h2 className="text-base font-bold text-sauna-ink">Gestión del ciclo comercial</h2>
                                <p className="mt-1 text-sm text-sauna-ink-secondary">
                                    Selecciona la operación que deseas aplicar sobre este local. Toda acción queda
                                    registrada en el historial de auditoría.
                                </p>

                                <form
                                    className="mt-5 space-y-4"
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        const data = new FormData(e.currentTarget);
                                        data.set('revision', String(l.revision));
                                        guardar(data);
                                    }}
                                >
                                    <label className="block space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                        <span>Acción comercial</span>
                                        <select
                                            name="accion"
                                            value={accion}
                                            required
                                            onChange={(e) => {
                                                setAccion(e.target.value);
                                                onClearFieldError?.('accion');
                                            }}
                                            className={claseInput(Boolean(fieldErrors.accion))}
                                        >
                                            <option value="">Elige una acción</option>
                                            {opciones.map((o) => (
                                                <option key={o} value={o}>
                                                    {o}
                                                </option>
                                            ))}
                                        </select>
                                    </label>

                                    {accion && (
                                        <div
                                            key={accion}
                                            className="space-y-4 rounded-card border border-sauna-border bg-sauna-canvas/60 p-4"
                                        >
                                            {accion === 'Activar prueba' && (
                                                <p className="rounded-control bg-sauna-info-soft p-3 text-sm text-sauna-info">
                                                    Confirma que el local está configurado y la capacitación terminó. La
                                                    prueba dura 20 días y no se puede reiniciar.
                                                </p>
                                            )}

                                            {accion === 'Suspender' && (
                                                <>
                                                    <label className="block space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                                        <span>Tipo de suspensión</span>
                                                        <select
                                                            name="causa"
                                                            required
                                                            defaultValue=""
                                                            onChange={() => onClearFieldError?.('causa')}
                                                            className={claseInput(Boolean(fieldErrors.causa))}
                                                        >
                                                            <option value="">Selecciona el motivo</option>
                                                            {motivos
                                                                .filter((m) => !l.suspendido || m === 'Seguridad')
                                                                .map((m) => (
                                                                    <option key={m} value={m}>
                                                                        {m}
                                                                    </option>
                                                                ))}
                                                        </select>
                                                        {fieldErrors.causa && (
                                                            <span className="block text-xs font-medium text-sauna-danger">
                                                                {fieldErrors.causa}
                                                            </span>
                                                        )}
                                                    </label>
                                                    <p className="text-xs text-sauna-ink-secondary">
                                                        Seguridad cierra las sesiones de todos los dispositivos. Las demás
                                                        causas restringen la operación sin cerrar la sesión.
                                                    </p>
                                                </>
                                            )}

                                            {accion === 'Autorizar baja' && (
                                                <>
                                                    <div
                                                        role="alert"
                                                        className="flex items-start gap-2.5 rounded-control border border-sauna-danger/30 bg-sauna-danger-soft p-3 text-sm text-sauna-danger"
                                                    >
                                                        <AlertTriangle
                                                            aria-hidden="true"
                                                            className="mt-0.5 size-4 shrink-0"
                                                        />
                                                        <p>
                                                            La baja es irreversible. Solo puede autorizarse tras 12 meses
                                                            de archivo. La autorización caduca en 15 minutos y requiere una
                                                            segunda confirmación manual en consola.
                                                        </p>
                                                    </div>
                                                    <label className="flex cursor-pointer items-start gap-2.5 text-sm font-medium text-sauna-ink">
                                                        <input
                                                            type="checkbox"
                                                            name="retencion"
                                                            value="1"
                                                            required
                                                            className="mt-0.5 size-4 shrink-0 accent-sauna-green"
                                                        />
                                                        <span>Verifiqué los contratos y obligaciones de conservación.</span>
                                                    </label>
                                                    <label className="flex cursor-pointer items-start gap-2.5 text-sm font-medium text-sauna-ink">
                                                        <input
                                                            type="checkbox"
                                                            name="copias"
                                                            value="1"
                                                            required
                                                            className="mt-0.5 size-4 shrink-0 accent-sauna-green"
                                                        />
                                                        <span>
                                                            Revisé la entrega al titular y el destino de las copias de
                                                            seguridad.
                                                        </span>
                                                    </label>
                                                    <div className="grid gap-4 sm:grid-cols-2">
                                                        <label className="block space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                                            <span>Escribe {l.dominio}</span>
                                                            <input
                                                                required
                                                                name="dominio"
                                                                autoComplete="off"
                                                                onChange={() => onClearFieldError?.('dominio')}
                                                                className={claseInput(Boolean(fieldErrors.dominio))}
                                                            />
                                                            {fieldErrors.dominio && (
                                                                <span className="block text-xs font-medium text-sauna-danger">
                                                                    {fieldErrors.dominio}
                                                                </span>
                                                            )}
                                                        </label>
                                                        <label className="block space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                                            <span>Contraseña del operador</span>
                                                            <input
                                                                required
                                                                name="password"
                                                                type="password"
                                                                autoComplete="current-password"
                                                                onChange={() => onClearFieldError?.('password')}
                                                                className={claseInput(Boolean(fieldErrors.password))}
                                                            />
                                                            {fieldErrors.password && (
                                                                <span className="block text-xs font-medium text-sauna-danger">
                                                                    {fieldErrors.password}
                                                                </span>
                                                            )}
                                                        </label>
                                                    </div>
                                                </>
                                            )}

                                            {accion === 'Archivar' && (
                                                <p className="rounded-control bg-sauna-warning-soft p-3 text-sm text-sauna-warning">
                                                    Se cerrarán las sesiones y se bloqueará el acceso. La información se
                                                    conservará durante 12 meses antes de revisar su eliminación.
                                                </p>
                                            )}

                                            {accion === 'Reactivar' && (
                                                <p className="rounded-control bg-sauna-green-soft p-3 text-sm text-sauna-green">
                                                    Se retira el bloqueo manual. Si la suscripción está vencida, se
                                                    aplicarán las restricciones por falta de pago.
                                                </p>
                                            )}

                                            {accion === 'Cambiar subdominio' && (
                                                <>
                                                    <label className="block space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                                        <span>Nuevo subdominio</span>
                                                        <input
                                                            name="subdominio"
                                                            pattern="[a-z][a-z0-9]{0,39}"
                                                            required
                                                            placeholder="miraflores"
                                                            onChange={() => onClearFieldError?.('subdominio')}
                                                            className={claseInput(Boolean(fieldErrors.subdominio))}
                                                        />
                                                        {fieldErrors.subdominio ? (
                                                            <span className="block text-xs font-medium text-sauna-danger">
                                                                {fieldErrors.subdominio}
                                                            </span>
                                                        ) : (
                                                            <span className="block text-xs text-sauna-ink-muted">
                                                                Solo letras minúsculas y números, iniciando con letra.
                                                            </span>
                                                        )}
                                                    </label>
                                                    <p className="text-xs text-sauna-ink-secondary">
                                                        Se cerrarán todas las sesiones. La dirección anterior quedará
                                                        reservada para este local sin redirección.
                                                    </p>
                                                    <p className="mono text-xs text-sauna-ink-muted">
                                                        Direcciones del local · {historial.reservados.join(', ')}
                                                    </p>
                                                </>
                                            )}

                                            {pago && (
                                                <>
                                                    <div className="grid gap-4 sm:grid-cols-2">
                                                        <label className="block space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                                            <span>Plan</span>
                                                            <select
                                                                name="plan"
                                                                value={plan}
                                                                onChange={(e) => setPlan(e.target.value)}
                                                                className={claseInput()}
                                                            >
                                                                {Object.keys(precios).map((m) => (
                                                                    <option key={m} value={m}>
                                                                        {m}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </label>
                                                        <label className="block space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                                            <span>Período</span>
                                                            <select
                                                                name="periodo"
                                                                value={periodo}
                                                                onChange={(e) => setPeriodo(e.target.value)}
                                                                className={claseInput()}
                                                            >
                                                                <option value="Mensual">Mensual</option>
                                                                <option value="Anual">Anual</option>
                                                            </select>
                                                        </label>
                                                    </div>
                                                    <input type="hidden" name="soles" value={importe} />
                                                    <div className="flex items-center justify-between rounded-control border border-sauna-green/30 bg-sauna-green-soft px-4 py-3">
                                                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-sauna-green">
                                                            <CreditCard aria-hidden="true" className="size-4" />
                                                            Pago recibido
                                                        </span>
                                                        <strong className="cifras text-lg font-bold text-sauna-green">
                                                            S/ {importe}
                                                        </strong>
                                                    </div>
                                                    <label className="block space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                                        <span>Referencia única del pago</span>
                                                        <input
                                                            name="referencia"
                                                            required
                                                            minLength={3}
                                                            maxLength={80}
                                                            placeholder="Ej. BCP-20261214-001"
                                                            onChange={() => onClearFieldError?.('referencia')}
                                                            className={claseInput(Boolean(fieldErrors.referencia))}
                                                        />
                                                        {fieldErrors.referencia ? (
                                                            <span className="block text-xs font-medium text-sauna-danger">
                                                                {fieldErrors.referencia}
                                                            </span>
                                                        ) : (
                                                            <span className="block text-xs text-sauna-ink-muted">
                                                                Sin espacios (letras, números, guiones o puntos).
                                                            </span>
                                                        )}
                                                    </label>
                                                    <p className="text-xs text-sauna-ink-secondary">
                                                        {l.suspendido || l.archivado || !l.plan
                                                            ? 'Se iniciará un período completo sin penalización.'
                                                            : 'Se conserva la fecha de renovación del período vigente.'}{' '}
                                                        Este registro no realiza un cargo bancario.
                                                    </p>
                                                </>
                                            )}

                                            <label className="block space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                                <span>Motivo o detalle</span>
                                                <input
                                                    name="motivo"
                                                    required
                                                    maxLength={220}
                                                    placeholder="Describe brevemente el respaldo de esta acción"
                                                    onChange={() => onClearFieldError?.('motivo')}
                                                    className={claseInput(Boolean(fieldErrors.motivo))}
                                                />
                                                {fieldErrors.motivo && (
                                                    <span className="block text-xs font-medium text-sauna-danger">
                                                        {fieldErrors.motivo}
                                                    </span>
                                                )}
                                            </label>

                                            <label className="flex cursor-pointer items-start gap-2.5 rounded-control border border-sauna-border bg-sauna-surface p-3 text-sm font-medium text-sauna-ink">
                                                <input
                                                    type="checkbox"
                                                    required
                                                    name="confirmado"
                                                    value="1"
                                                    className="mt-0.5 size-4 shrink-0 accent-sauna-green"
                                                />
                                                <span>
                                                    Confirmo la acción para <strong>{l.nombre}</strong>
                                                    {pago ? ' y verifiqué el pago recibido' : ''}.
                                                </span>
                                            </label>

                                            <div>
                                                <Button type="submit" disabled={busy}>
                                                    Aplicar cambio
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </form>
                            </Card>
                        </>
                    )}

                    <div className="space-y-3">{children}</div>
                </div>

                {/* Columna lateral: Historial de eventos */}
                <div>
                    <Card>
                        <details open>
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-bold text-sauna-ink">
                                <span className="inline-flex items-center gap-2">
                                    <History aria-hidden="true" className="size-4 text-sauna-green" />
                                    Historial reciente ({historial.eventos.length})
                                </span>
                            </summary>

                            {historial.eventos.length === 0 ? (
                                <p className="mt-4 text-sm text-sauna-ink-muted">
                                    Aún no hay movimientos comerciales registrados para este local.
                                </p>
                            ) : (
                                <div className="custom-scrollbar mt-4 max-h-[540px] space-y-3 overflow-y-auto pr-1">
                                    {historial.eventos.map((e) => (
                                        <div
                                            key={e.id}
                                            className="rounded-control border border-sauna-border bg-sauna-control/60 p-3 text-sm"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-1">
                                                <strong className="font-bold text-sauna-ink">{e.accion}</strong>
                                                <span className="text-xs font-semibold text-sauna-ink-muted">
                                                    {e.operador}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-xs text-sauna-ink-secondary">{e.motivo}</p>
                                            {e.referencia && (
                                                <p className="mt-1 text-xs font-semibold text-sauna-green cifras">
                                                    {e.referencia} · S/ {e.soles}
                                                </p>
                                            )}
                                            {e.accion === 'Cambiar subdominio' && (
                                                <p className="mono mt-1 text-xs text-sauna-ink-muted">
                                                    {JSON.parse(e.antes).dominio} → {JSON.parse(e.despues).dominio}
                                                </p>
                                            )}
                                            <p className="mt-1.5 text-2xs text-sauna-ink-muted cifras">{fecha(e.fecha)}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </details>
                    </Card>
                </div>
            </div>
        </div>
    );
}
