import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { clsx } from 'clsx';
import {
    AlertCircle,
    AlertTriangle,
    ArrowLeft,
    Building2,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Copy,
    ExternalLink,
    Globe,
    KeyRound,
    Loader2,
    Lock,
    LogOut,
    Menu,
    Phone,
    Plus,
    RefreshCw,
    Search,
    ShieldCheck,
    SlidersHorizontal,
    Upload,
    User,
    X,
} from 'lucide-react';
import { apiBaseUrl } from '../api/axios.config';
import { SelectorLetra } from '../components/layout/SelectorLetra';
import { SelectorTema } from '../components/layout/SelectorTema';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CabeceraPagina } from '../components/ui/CabeceraPagina';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { useIsDesktop } from '../hooks/useMediaQuery';
import { useTema } from '../theme/useTema';
import { PanelPromocional } from './auth/PanelPromocional';
import CicloComercial, { type Comercial, type Historial } from './CicloComercial';
import './central.css';

type Local = Comercial & {
    local: string;
    nombre: string;
    dominio: string;
    propietario: string;
    usuario: string;
    whatsapp: string;
    estado: string;
    paso?: string;
    ciudad?: string;
    logo?: string;
    catalogo: boolean;
};

type Registro = {
    operador: { usuario: string; nombre: string | null; logo: string | null };
    dominio: string;
    locales: Local[];
    precios: Record<string, number[]>;
    motivos: string[];
};

type FiltroLista = 'todos' | 'operativos' | 'preparacion' | 'atencion';

const RESERVADOS_SUBDOMINIO = new Set([
    'www',
    'admin',
    'central',
    'api',
    'mail',
    'smtp',
    'ftp',
    'panel',
    'app',
    'localhost',
    'soporte',
    'root',
]);

const ETIQUETAS_CAMPO: Record<string, string> = {
    tipo: 'Incorporación',
    nombre: 'Nombre del sauna',
    local: 'Subdominio',
    propietario: 'Nombre del propietario',
    whatsapp: 'WhatsApp',
    usuario: 'Usuario del administrador',
    ciudad: 'Ciudad',
    ruc: 'RUC',
    logo: 'Logo',
    catalogo: 'Catálogo inicial',
    password: 'Contraseña',
    clave: 'Clave del ZIP',
    subdominio: 'Nuevo subdominio',
    referencia: 'Referencia de pago',
    motivo: 'Motivo o detalle',
    causa: 'Tipo de suspensión',
    dominio: 'Confirmación de dominio',
};

const urlLocal = (dominio: string) => {
    const url = new URL('/login', window.location.origin);
    url.hostname = dominio;
    return url.href;
};

const client = axios.create({ baseURL: apiBaseUrl + '/central', timeout: 15000 });
const SESION_CENTRAL = 'sauna.central.sesion';

const uuid = () =>
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const n = crypto.getRandomValues(new Uint8Array(1))[0] % 16;
        return (c === 'x' ? n : (n & 3) | 8).toString(16);
    });

function varianteEstadoTecnico(estado: string): 'success' | 'warning' | 'error' | 'info' | 'neutral' {
    if (estado === 'Listo') return 'success';
    if (estado === 'Error') return 'error';
    if (estado === 'Preparando') return 'info';
    return 'warning';
}

function varianteEstadoComercial(local: Local): 'success' | 'warning' | 'error' | 'info' | 'neutral' {
    if (local.eliminado || local.archivado) return 'neutral';
    if (local.comercial === 'Activo') return 'success';
    if (local.comercial === 'En prueba') return 'info';
    if (local.comercial === 'En tolerancia') return 'warning';
    if (local.comercial === 'Suspendido') return 'error';
    return 'neutral';
}

const claseCampo = (conError?: boolean) =>
    clsx(
        'w-full min-w-0 min-h-10 px-3 py-2 bg-sauna-control border rounded-[10px] outline-none text-sm text-sauna-ink placeholder:text-sauna-ink-muted transition-colors duration-150',
        conError
            ? 'border-sauna-danger ring-1 ring-sauna-danger/30 focus:ring-2 focus:ring-sauna-danger/40'
            : 'border-sauna-border-strong focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/30'
    );

export default function Central() {
    const [registro, setRegistro] = useState<Registro>();
    const [token, setToken] = useState(() => sessionStorage.getItem(SESION_CENTRAL) ?? '');
    const [errorRestauracion, setErrorRestauracion] = useState(false);
    const [cambioPassword, setCambioPassword] = useState(false);
    const [editandoPerfil, setEditandoPerfil] = useState(false);
    const [passwordActualizada, setPasswordActualizada] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [query, setQuery] = useState('');
    const [filtro, setFiltro] = useState<FiltroLista>('todos');
    const [ticket, setTicket] = useState('');
    const [existing, setExisting] = useState(false);
    const [previewSubdominio, setPreviewSubdominio] = useState('');
    const [ciclo, setCiclo] = useState<{ local: Local; historial: Historial }>();
    const [selected, setSelected] = useState<Local & {
        version: number; finalizado: boolean; venceClave?: number | null; puedeRecuperar: boolean;
    }>();
    const [message, setMessage] = useState('');
    const [copied, setCopied] = useState(false);

    // Layout: drawer móvil, sidebar contraíble en escritorio y menú de apariencia
    const isDesktop = useIsDesktop();
    const { resuelto: temaActual } = useTema();
    const logoMynSrc = temaActual === 'oscuro' ? '/logo-myn-systems-dark.png' : '/logo-myn-systems.png';
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(
        () => localStorage.getItem('centralSidebarCollapsed') === 'true'
    );
    const [prefsOpen, setPrefsOpen] = useState(false);
    const prefsRef = useRef<HTMLDivElement>(null);
    const crearFormRef = useRef<HTMLFormElement>(null);

    useEffect(() => {
        const guardado = sessionStorage.getItem(SESION_CENTRAL);
        if (!guardado) return;

        const solicitud = new AbortController();
        void client.get<Registro>('/locales', {
            headers: { Authorization: 'Bearer ' + guardado },
            signal: solicitud.signal,
        }).then(({ data }) => {
            if (!solicitud.signal.aborted) setRegistro(data);
        }).catch((err: unknown) => {
            if (solicitud.signal.aborted) return;
            if (axios.isAxiosError(err) && err.response?.status === 401) {
                sessionStorage.removeItem(SESION_CENTRAL);
                setToken('');
                return;
            }
            setErrorRestauracion(true);
        });
        return () => solicitud.abort();
    }, []);

    useEffect(() => {
        localStorage.setItem('centralSidebarCollapsed', String(sidebarCollapsed));
    }, [sidebarCollapsed]);

    useEffect(() => {
        function onClickOutside(e: MouseEvent) {
            if (prefsRef.current && !prefsRef.current.contains(e.target as Node)) {
                setPrefsOpen(false);
            }
        }
        document.addEventListener('mousedown', onClickOutside);
        return () => document.removeEventListener('mousedown', onClickOutside);
    }, []);

    const collapsed = isDesktop && sidebarCollapsed;
    const headers = { Authorization: 'Bearer ' + token };

    const refresh = async (key = token) =>
        setRegistro((await client.get('/locales', { headers: { Authorization: 'Bearer ' + key } })).data);

    function clearFieldError(campo: string) {
        setFieldErrors((prev) => {
            if (!prev[campo]) return prev;
            const copia = { ...prev };
            delete copia[campo];
            return copia;
        });
    }

    function close() {
        setCiclo(undefined);
        setTicket('');
        setSelected(undefined);
        setMessage('');
        setError('');
        setFieldErrors({});
        setExisting(false);
        setPreviewSubdominio('');
        setCopied(false);
        setDrawerOpen(false);
    }

    function exit() {
        close();
        setEditandoPerfil(false);
        setCambioPassword(false);
        sessionStorage.removeItem(SESION_CENTRAL);
        setToken('');
        setRegistro(undefined);
        setQuery('');
        setFiltro('todos');
    }

    async function run(action: () => Promise<unknown>) {
        if (busy) return;
        setBusy(true);
        setError('');
        setFieldErrors({});
        try {
            await action();
        } catch (err) {
            if (axios.isAxiosError(err) && err.response?.status === 401 && registro) {
                exit();
            }
            const apiError = axios.isAxiosError(err) ? err.response?.data?.error : undefined;
            const rawDetails =
                (apiError?.details as Record<string, string[] | string> | undefined) ||
                (axios.isAxiosError(err)
                    ? (err.response?.data?.errors as Record<string, string[] | string> | undefined)
                    : undefined);

            const mapeados: Record<string, string> = {};
            if (rawDetails && typeof rawDetails === 'object') {
                for (const [campo, valor] of Object.entries(rawDetails)) {
                    const texto = Array.isArray(valor) ? valor[0] : valor;
                    if (typeof texto === 'string' && texto) {
                        mapeados[campo] = texto;
                    }
                }
            }

            let mensajePrincipal =
                (typeof apiError?.message === 'string' && apiError.message) ||
                'No se pudo completar la operación. Comprueba la conexión.';

            // Respaldo explícito si llega un mensaje sin nombre de campo (ej. 9 a 15 dígitos -> WhatsApp)
            if (!Object.keys(mapeados).length && /9\s*(y|a)\s*15\s*d[ií]gitos/i.test(mensajePrincipal)) {
                mapeados.whatsapp =
                    'WhatsApp: ingresa de 9 a 15 dígitos numéricos sin espacios ni empezar en 0 (ej. 987654321 o +51987654321).';
                mensajePrincipal = mapeados.whatsapp;
            }

            setFieldErrors(mapeados);
            setError(mensajePrincipal);

            const primerCampo = Object.keys(mapeados)[0];
            if (primerCampo && crearFormRef.current) {
                crearFormRef.current.querySelector<HTMLElement>(`[name="${primerCampo}"]`)?.focus();
            }
        } finally {
            setBusy(false);
        }
    }

    const camposConError = Object.keys(fieldErrors).map((c) => ETIQUETAS_CAMPO[c] || c);

    const alert = error ? (
        <div
            role="alert"
            className="flex items-start gap-3 rounded-card border border-sauna-danger/30 bg-sauna-danger-soft px-4 py-3 text-sm text-sauna-danger"
        >
            <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            <div className="min-w-0 flex-1 space-y-1">
                <p className="font-semibold">{error}</p>
                {camposConError.length > 0 && (
                    <p className="text-xs text-sauna-danger/90">
                        Revisa {camposConError.length === 1 ? 'el campo marcado' : 'los campos marcados'}:{' '}
                        <strong>{camposConError.join(', ')}</strong>.
                    </p>
                )}
            </div>
        </div>
    ) : null;

    if (!registro && token) {
        return (
            <main className="grid min-h-dvh place-items-center bg-sauna-canvas p-4 text-sauna-ink">
                <Card className="space-y-4 p-6">
                    {errorRestauracion ? (
                        <>
                            <p role="alert">No se pudo comprobar la sesión. Revisa la conexión y vuelve a intentar.</p>
                            <Button onClick={() => window.location.reload()}>Reintentar</Button>
                        </>
                    ) : <p role="status">Comprobando sesión…</p>}
                </Card>
            </main>
        );
    }

    if (!registro) {
        return (
            <div className="app-pos isolate flex min-h-dvh w-full max-w-full overflow-x-hidden bg-sauna-canvas text-sauna-ink antialiased">
                <PanelPromocional />

                <main className="flex min-w-0 flex-1 items-center justify-center border-l border-sauna-border bg-sauna-canvas p-4 sm:p-6">
                    <div className="flex w-full max-w-md flex-col gap-7 rounded-modal border border-sauna-border bg-sauna-surface p-6 sombra-flotante sm:p-8">
                        <div className="flex flex-col items-center gap-3 text-center">
                            <div className="flex flex-col items-center gap-2.5">
                                <img
                                    src={logoMynSrc}
                                    alt="MYN Systems"
                                    className="h-16 w-auto max-w-[240px] object-contain sm:h-20 sm:max-w-[270px]"
                                />
                                <Badge variant="success" dots>
                                    Panel central
                                </Badge>
                            </div>

                            <div className="mt-1">
                                <h1 className="text-balance text-2xl font-bold tracking-tight text-sauna-ink">
                                    Acceso del proveedor
                                </h1>
                                <p className="mt-1 text-pretty text-sm text-sauna-ink-secondary">
                                    Ingresa tus credenciales de operador para administrar locales, dominios y
                                    suscripciones.
                                </p>
                            </div>
                        </div>

                        <form
                            className="flex flex-col gap-4"
                            onSubmit={(e) => {
                                e.preventDefault();
                                setPasswordActualizada(false);
                                const data = new FormData(e.currentTarget);
                                void run(async () => {
                                    const key = (await client.post('/login', data)).data.token;
                                    await refresh(key);
                                    sessionStorage.setItem(SESION_CENTRAL, key);
                                    setToken(key);
                                });
                            }}
                        >
                            {passwordActualizada && (
                                <p role="status" className="text-sm text-sauna-ink">
                                    Contraseña actualizada. Ingresa con tu nueva contraseña.
                                </p>
                            )}
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="central-usuario"
                                    className="ml-0.5 block text-2xs font-semibold tracking-[0.14em] text-sauna-ink-secondary uppercase"
                                >
                                    Usuario central
                                </label>
                                <div className="relative">
                                    <User
                                        aria-hidden="true"
                                        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-sauna-ink-muted"
                                    />
                                    <input
                                        id="central-usuario"
                                        name="usuario"
                                        required
                                        autoComplete="username"
                                        placeholder="Operador central"
                                        onChange={() => clearFieldError('usuario')}
                                        className={clsx(
                                            'h-12 w-full rounded-xl bg-sauna-control pr-4 pl-11 text-base font-medium text-sauna-ink ring-1 outline-none placeholder:text-sauna-ink-muted',
                                            fieldErrors.usuario
                                                ? 'ring-sauna-danger/50 focus:ring-2 focus:ring-sauna-danger'
                                                : 'ring-sauna-border-strong focus:ring-2 focus:ring-sauna-green'
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label
                                    htmlFor="central-password"
                                    className="ml-0.5 block text-2xs font-semibold tracking-[0.14em] text-sauna-ink-secondary uppercase"
                                >
                                    Contraseña
                                </label>
                                <div className="relative">
                                    <Lock
                                        aria-hidden="true"
                                        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-sauna-ink-muted"
                                    />
                                    <input
                                        id="central-password"
                                        name="password"
                                        type="password"
                                        required
                                        autoComplete="current-password"
                                        placeholder="Tu contraseña"
                                        onChange={() => clearFieldError('password')}
                                        className={clsx(
                                            'h-12 w-full rounded-xl bg-sauna-control pr-4 pl-11 text-base font-medium text-sauna-ink ring-1 outline-none placeholder:text-sauna-ink-muted',
                                            fieldErrors.password
                                                ? 'ring-sauna-danger/50 focus:ring-2 focus:ring-sauna-danger'
                                                : 'ring-sauna-border-strong focus:ring-2 focus:ring-sauna-green'
                                        )}
                                    />
                                </div>
                            </div>

                            {alert}

                            <button
                                type="submit"
                                disabled={busy}
                                className="mt-1 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-sauna-green text-xs font-semibold tracking-[0.12em] text-sauna-on-accent uppercase transition-colors hover:bg-sauna-green-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sauna-green disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {busy && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
                                Ingresar al panel
                            </button>
                        </form>

                        <p className="border-t border-sauna-border pt-4 text-center text-xs text-sauna-ink-secondary">
                            © {new Date().getFullYear()} Sauna Tropical · Desarrollado por MYN Systems.
                        </p>
                    </div>
                </main>
            </div>
        );
    }

    // ── Métricas de resumen estilo Dashboard / InicioResumen ──
    const totalLocales = registro.locales.length;
    const esOperativo = (l: Local) =>
        l.estado === 'Listo' && !l.archivado && !l.eliminado && (l.comercial === 'Activo' || l.comercial === 'En prueba');
    const esPreparacion = (l: Local) =>
        !l.archivado &&
        !l.eliminado &&
        (l.estado === 'Pendiente' ||
            l.estado === 'Preparando' ||
            l.estado === 'Migración pendiente' ||
            (l.estado === 'Listo' && l.comercial === 'En configuración'));
    const requiereAtencion = (l: Local) =>
        l.estado === 'Error' ||
        l.comercial === 'Suspendido' ||
        l.comercial === 'En tolerancia' ||
        Boolean(l.archivado);

    const operativosCount = registro.locales.filter(esOperativo).length;
    const preparacionCount = registro.locales.filter(esPreparacion).length;
    const atencionCount = registro.locales.filter(requiereAtencion).length;

    const locales = registro.locales.filter((l) => {
        const coincideTexto = [l.nombre, l.dominio, l.propietario, l.ciudad, l.whatsapp]
            .join(' ')
            .toLowerCase()
            .includes(query.toLowerCase());
        if (!coincideTexto) return false;
        if (filtro === 'operativos') return esOperativo(l);
        if (filtro === 'preparacion') return esPreparacion(l);
        if (filtro === 'atencion') return requiereAtencion(l);
        return true;
    });

    const vistaTitulo = ciclo
        ? `Suscripción · ${ciclo.local.nombre}`
        : ticket
          ? 'Alta de nuevo local'
          : selected
            ? `Credenciales · ${selected.nombre}`
            : 'Panel de locales';

    const back = (
        <Button
            variant="secondary"
            type="button"
            disabled={busy}
            onClick={close}
            icon={<ArrowLeft aria-hidden="true" className="size-4" />}
        >
            Volver a locales
        </Button>
    );

    function validarAltaLocal(data: FormData): Record<string, string> {
        const errores: Record<string, string> = {};
        const nombre = String(data.get('nombre') ?? '').trim();
        const local = String(data.get('local') ?? '').trim();
        const propietario = String(data.get('propietario') ?? '').trim();
        const whatsapp = String(data.get('whatsapp') ?? '').trim();
        const usuario = String(data.get('usuario') ?? '').trim();
        const ciudad = String(data.get('ciudad') ?? '').trim();
        const ruc = String(data.get('ruc') ?? '').trim();

        if (!nombre || nombre.length > 100) {
            errores.nombre = 'Nombre del sauna: ingresa el nombre comercial del local (máx. 100 caracteres).';
        }
        if (!/^[a-z][a-z0-9]{0,39}$/.test(local) || RESERVADOS_SUBDOMINIO.has(local)) {
            errores.local =
                'Subdominio: elige uno disponible de hasta 40 caracteres (empieza con letra, solo minúsculas y números).';
        }
        if (!propietario || propietario.length > 100) {
            errores.propietario = 'Nombre del propietario: ingresa el nombre completo del titular.';
        }
        if (!/^\+?[1-9][0-9]{8,14}$/.test(whatsapp)) {
            errores.whatsapp =
                'WhatsApp: ingresa de 9 a 15 dígitos numéricos sin espacios ni empezar en 0 (ej. 987654321 o +51987654321).';
        }
        if (!/^[A-Za-z0-9_-]{3,50}$/.test(usuario)) {
            errores.usuario =
                'Usuario del administrador: usa de 3 a 50 letras, números, guiones o guiones bajos sin espacios.';
        }
        if (ciudad && ciudad.length > 80) {
            errores.ciudad = 'Ciudad: máximo 80 caracteres.';
        }
        if (ruc && !/^[0-9]{11}$/.test(ruc)) {
            errores.ruc = 'RUC: debe tener exactamente 11 dígitos numéricos.';
        }
        return errores;
    }

    const indicadores: {
        id: FiltroLista;
        label: string;
        valor: number;
        nota: string;
        icono: typeof Building2;
        destacado?: boolean;
    }[] = [
        {
            id: 'todos',
            label: 'Locales registrados',
            valor: totalLocales,
            nota: `Dominio raíz .${registro.dominio}`,
            icono: Building2,
            destacado: true,
        },
        {
            id: 'operativos',
            label: 'En operación',
            valor: operativosCount,
            nota: 'Con suscripción activa o prueba',
            icono: CheckCircle2,
        },
        {
            id: 'preparacion',
            label: 'En preparación',
            valor: preparacionCount,
            nota: 'En cola, migración o configuración',
            icono: Clock,
        },
        {
            id: 'atencion',
            label: 'Atención requerida',
            valor: atencionCount,
            nota: 'Errores, tolerancia o suspensión',
            icono: AlertTriangle,
        },
    ];

    return (
        <div className="app-pos isolate flex min-h-dvh w-full max-w-full overflow-x-hidden bg-sauna-canvas text-sauna-ink antialiased">
            {/* Velo móvil del sidebar */}
            {drawerOpen && (
                <div
                    className="fixed inset-0 z-50 bg-[var(--sauna-overlay)] lg:hidden"
                    onClick={() => setDrawerOpen(false)}
                    aria-hidden="true"
                />
            )}

            {/* Barra lateral estilo Dashboard (Sidebar.tsx) */}
            <aside
                className={clsx(
                    'fixed top-0 left-0 z-50 flex h-dvh w-72 max-w-[86vw] flex-col border-r border-sauna-sidebar-border bg-sauna-sidebar transition-[width,transform] duration-200 ease-out',
                    drawerOpen ? 'translate-x-0' : '-translate-x-full',
                    'lg:sticky lg:top-0 lg:z-20 lg:h-dvh lg:max-w-none lg:translate-x-0',
                    collapsed ? 'lg:w-[66px]' : 'lg:w-[250px]'
                )}
            >
                <div
                    className={clsx(
                        'relative flex h-[69px] shrink-0 items-center gap-2 border-b border-sauna-sidebar-border',
                        collapsed ? 'justify-center px-2' : 'px-3'
                    )}
                >
                    <button
                        type="button"
                        onClick={close}
                        className={clsx(
                            'flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-control text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green',
                            collapsed && 'justify-center'
                        )}
                        aria-label="Ir al directorio central"
                    >
                        {collapsed ? (
                            <img
                                src="/logo-myn-icon.png"
                                alt="MYN Systems"
                                className="size-9 shrink-0 object-contain"
                            />
                        ) : (
                            <div className="flex min-w-0 items-center gap-2.5">
                                <img
                                    src={logoMynSrc}
                                    alt="MYN Systems"
                                    className="h-9 w-auto max-w-[140px] shrink-0 object-contain"
                                />
                                <span className="truncate border-l border-sauna-sidebar-border pl-2 text-2xs font-semibold text-sauna-ink-muted">
                                    Panel central
                                </span>
                            </div>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => (isDesktop ? setSidebarCollapsed(!sidebarCollapsed) : setDrawerOpen(false))}
                        className={clsx(
                            'grid size-9 shrink-0 cursor-pointer place-items-center rounded-[9px] text-sauna-ink-muted hover:bg-sauna-control hover:text-sauna-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green',
                            collapsed &&
                                'absolute top-[72px] -right-4 border border-sauna-sidebar-border bg-sauna-sidebar shadow-sm'
                        )}
                        aria-label={isDesktop ? (collapsed ? 'Expandir menú' : 'Contraer menú') : 'Cerrar menú'}
                    >
                        {!isDesktop ? (
                            <X aria-hidden="true" size={18} />
                        ) : collapsed ? (
                            <ChevronRight aria-hidden="true" size={18} />
                        ) : (
                            <ChevronLeft aria-hidden="true" size={18} />
                        )}
                    </button>
                </div>

                <nav className={clsx('custom-scrollbar flex-1 overflow-y-auto py-3', collapsed ? 'px-2' : 'px-3')}>
                    {!collapsed && (
                        <p className="mb-1.5 px-3 text-xs font-semibold tracking-[0.08em] text-sauna-ink-muted uppercase">
                            Administración
                        </p>
                    )}

                    <div className="flex flex-col gap-1">
                        <button
                            type="button"
                            disabled={busy}
                            onClick={close}
                            title={collapsed ? 'Directorio de locales' : undefined}
                            className={clsx(
                                'group relative flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-[10px] text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green',
                                collapsed ? 'justify-center p-2.5' : 'px-3 py-2',
                                !ticket && !ciclo && !selected
                                    ? 'bg-sauna-green-soft font-bold text-sauna-green ring-1 ring-sauna-green/25'
                                    : 'font-medium text-sauna-ink-secondary hover:bg-sauna-green-soft/80 hover:text-sauna-green'
                            )}
                        >
                            {!ticket && !ciclo && !selected && !collapsed && (
                                <span
                                    aria-hidden="true"
                                    className="absolute top-2 bottom-2 left-1 w-1 rounded-full bg-sauna-green"
                                />
                            )}
                            <Building2 aria-hidden="true" className="size-4 shrink-0" />
                            {!collapsed && (
                                <>
                                    <span className="flex-1 truncate text-sm">Directorio de locales</span>
                                    <span className="cifras rounded-full bg-sauna-control px-2 py-0.5 text-2xs font-bold text-sauna-ink-secondary">
                                        {totalLocales}
                                    </span>
                                </>
                            )}
                        </button>

                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                                close();
                                setTicket(uuid());
                            }}
                            title={collapsed ? 'Registrar nuevo local' : undefined}
                            className={clsx(
                                'group relative flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-[10px] text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green',
                                collapsed ? 'justify-center p-2.5' : 'px-3 py-2',
                                ticket
                                    ? 'bg-sauna-green-soft font-bold text-sauna-green ring-1 ring-sauna-green/25'
                                    : 'font-medium text-sauna-ink-secondary hover:bg-sauna-green-soft/80 hover:text-sauna-green'
                            )}
                        >
                            {ticket && !collapsed && (
                                <span
                                    aria-hidden="true"
                                    className="absolute top-2 bottom-2 left-1 w-1 rounded-full bg-sauna-green"
                                />
                            )}
                            <Plus aria-hidden="true" className="size-4 shrink-0" />
                            {!collapsed && <span className="truncate text-sm">Registrar nuevo local</span>}
                        </button>

                        {(ciclo || selected) && !collapsed && (
                            <div className="mt-4 border-t border-sauna-sidebar-border pt-4">
                                <p className="mb-1.5 px-3 text-xs font-semibold tracking-[0.08em] text-sauna-ink-muted uppercase">
                                    Local seleccionado
                                </p>
                                <div className="relative flex min-h-10 items-center gap-3 rounded-[10px] bg-sauna-green-soft px-3 py-2 font-bold text-sauna-green ring-1 ring-sauna-green/25">
                                    <span
                                        aria-hidden="true"
                                        className="absolute top-2 bottom-2 left-1 w-1 rounded-full bg-sauna-green"
                                    />
                                    <KeyRound aria-hidden="true" className="size-4 shrink-0" />
                                    <span className="truncate text-sm">
                                        {ciclo ? ciclo.local.nombre : selected?.nombre}
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>
                </nav>

                <div className={clsx('space-y-1 border-t border-sauna-sidebar-border py-3', collapsed ? 'px-2' : 'px-3')}>
                    <button
                        type="button"
                        title="Editar perfil"
                        aria-label="Editar perfil"
                        disabled={busy}
                        className={clsx('flex w-full min-w-0 items-center gap-3 rounded-control p-2 text-left text-sauna-ink hover:bg-sauna-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green', collapsed && 'justify-center')}
                        onClick={() => {
                            setDrawerOpen(false);
                            setError('');
                            setFieldErrors({});
                            setEditandoPerfil(true);
                        }}
                    >
                        {registro.operador.logo ? (
                            <img src={registro.operador.logo} alt="" className="size-9 shrink-0 rounded-control object-contain" />
                        ) : (
                            <span className="grid size-9 shrink-0 place-items-center rounded-control bg-sauna-green-soft text-sauna-green">
                                <User aria-hidden="true" className="size-4" />
                            </span>
                        )}
                        {!collapsed && (
                            <span className="min-w-0">
                                <span className="block truncate text-sm font-semibold">{registro.operador.nombre || registro.operador.usuario}</span>
                                <span className="block text-xs text-sauna-ink-muted">Editar perfil</span>
                            </span>
                        )}
                    </button>
                    <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        title="Salir"
                        aria-label="Salir"
                        disabled={busy}
                        onClick={() => run(async () => {
                            try {
                                await client.post('/logout', null, { headers });
                            } finally {
                                exit();
                            }
                        })}
                        icon={<LogOut aria-hidden="true" className="size-4" />}
                    >
                        {!collapsed && 'Salir'}
                    </Button>
                </div>

                {!collapsed && (
                    <div className="border-t border-sauna-sidebar-border p-3">
                        <div className="rounded-card border border-sauna-border bg-sauna-control/60 p-3 text-xs">
                            <div className="flex items-center gap-1.5 font-semibold text-sauna-ink">
                                <Globe aria-hidden="true" className="size-3.5 text-sauna-green" />
                                <span className="mono truncate">*.{registro.dominio}</span>
                            </div>
                            <p className="mt-1 text-sauna-ink-muted">
                                {operativosCount} en operación · {totalLocales} total
                            </p>
                        </div>
                    </div>
                )}
            </aside>

            {/* Contenedor principal con Header pegajoso (idéntico a MainLayout + Header) */}
            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-20 flex h-[69px] shrink-0 items-center justify-between gap-3 border-b border-sauna-border bg-sauna-surface px-4 sm:px-6 lg:px-[30px]">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setDrawerOpen(true)}
                            className="-ml-1 grid size-10 shrink-0 cursor-pointer place-items-center rounded-[9px] text-sauna-ink-secondary hover:bg-sauna-control hover:text-sauna-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green lg:hidden"
                            aria-label="Abrir menú"
                        >
                            <Menu aria-hidden="true" className="size-5" />
                        </button>

                        <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-sauna-ink-muted">
                                MYN Systems · Panel central
                            </p>
                            <p className="truncate text-sm font-bold tracking-[-0.01em] text-sauna-ink sm:text-base">
                                {vistaTitulo}
                            </p>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        <span className="mono hidden items-center gap-1.5 rounded-[9px] border border-sauna-border bg-sauna-control px-3 py-1.5 text-xs font-semibold text-sauna-ink-secondary md:inline-flex">
                            <ShieldCheck aria-hidden="true" className="size-3.5 text-sauna-green" />
                            .{registro.dominio}
                        </span>

                        {/* Preferencias de tema y letra igual que en el Dashboard */}
                        <div className="relative" ref={prefsRef}>
                            <button
                                type="button"
                                onClick={() => setPrefsOpen(!prefsOpen)}
                                aria-label="Apariencia y tamaño de letra"
                                aria-expanded={prefsOpen}
                                title="Apariencia y tamaño de letra"
                                className="grid size-9 cursor-pointer place-items-center rounded-[9px] border border-sauna-border text-sauna-ink-secondary hover:bg-sauna-control hover:text-sauna-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                            >
                                <SlidersHorizontal aria-hidden="true" className="size-4" />
                            </button>

                            {prefsOpen && (
                                <div className="sombra-menu absolute right-0 mt-2 w-60 max-w-[calc(100vw-2rem)] overflow-hidden rounded-card border border-sauna-border bg-sauna-elevated py-1.5">
                                    <SelectorTema />
                                    <div className="my-1.5 border-t border-sauna-border" />
                                    <SelectorLetra />
                                </div>
                            )}
                        </div>

                    </div>
                </header>

                <Modal isOpen={editandoPerfil} title="Perfil del proveedor" onClose={() => {
                    if (!busy) setEditandoPerfil(false);
                }}>
                    {editandoPerfil && (
                        <form className="space-y-4" onSubmit={(e) => {
                            e.preventDefault();
                            const datos = new FormData(e.currentTarget);
                            const logo = datos.get('logo');
                            if (logo instanceof File && !logo.size) datos.delete('logo');
                            void run(async () => {
                                const { data } = await client.post<Registro['operador']>('/perfil', datos, { headers });
                                setRegistro({ ...registro, operador: data });
                                setEditandoPerfil(false);
                            });
                        }}>
                            <Input id="operador-usuario" name="usuario" label="Usuario de acceso"
                                defaultValue={registro.operador.usuario} required minLength={3} maxLength={50}
                                autoComplete="username" autoCapitalize="none" spellCheck={false}
                                helperText="Usa este usuario para iniciar sesión en el panel."
                                error={fieldErrors.usuario} />
                            <Input id="operador-nombre" name="nombre" label="Tu nombre" defaultValue={registro.operador.nombre ?? ''}
                                maxLength={100} autoComplete="name" error={fieldErrors.nombre} />
                            {registro.operador.logo && (
                                <img src={registro.operador.logo} alt="Logo actual" className="size-16 rounded-control object-contain" />
                            )}
                            <Input id="operador-logo" name="logo" label="Logo" type="file" accept="image/png,image/jpeg,image/webp"
                                helperText="PNG, JPEG o WebP de hasta 4 MB." error={fieldErrors.logo} />
                            {error && !Object.keys(fieldErrors).length && <p role="alert" className="text-sm">{error}</p>}
                            <div className="flex flex-wrap gap-2">
                                <Button type="submit" disabled={busy}>Guardar perfil</Button>
                                <Button type="button" variant="secondary" disabled={busy} onClick={() => {
                                    setError('');
                                    setFieldErrors({});
                                    setEditandoPerfil(false);
                                    setCambioPassword(true);
                                }}>Cambiar contraseña</Button>
                            </div>
                        </form>
                    )}
                </Modal>

                <Modal isOpen={cambioPassword} title="Cambiar contraseña" onClose={() => {
                    if (!busy) setCambioPassword(false);
                }}>
                    <form className="space-y-4" onSubmit={(e) => {
                        e.preventDefault();
                        const data = Object.fromEntries(new FormData(e.currentTarget));
                        void run(async () => {
                            await client.post('/password', data, { headers });
                            exit();
                            setPasswordActualizada(true);
                        });
                    }}>
                        <Input id="central-clave-actual" name="current_password" label="Contraseña actual"
                            type="password" autoComplete="current-password" required maxLength={72}
                            error={fieldErrors.current_password} />
                        <Input id="central-clave-nueva" name="password" label="Nueva contraseña"
                            type="password" autoComplete="new-password" required minLength={8} maxLength={72}
                            helperText="Mínimo 8 caracteres."
                            error={fieldErrors.password} />
                        <Input id="central-clave-confirmacion" name="password_confirmation" label="Confirmar nueva contraseña"
                            type="password" autoComplete="new-password" required maxLength={72} />
                        {error && !Object.keys(fieldErrors).length && <p role="alert" className="text-sm">{error}</p>}
                        <Button type="submit" disabled={busy}>Guardar contraseña</Button>
                    </form>
                </Modal>

                <main className="mx-auto w-full min-w-0 max-w-[1640px] flex-1 p-4 sm:p-6 lg:px-8 lg:py-7">
                    {ciclo ? (
                        <CicloComercial
                            {...ciclo}
                            precios={registro.precios}
                            motivos={registro.motivos}
                            busy={busy}
                            fieldErrors={fieldErrors}
                            onClearFieldError={clearFieldError}
                            exportar={(data) =>
                                run(async () => {
                                    if (data.get('clave') !== data.get('clave_confirmation')) {
                                        setFieldErrors({ clave: 'Las claves del ZIP no coinciden.' });
                                        setError('Clave del ZIP: las dos contraseñas ingresadas no coinciden.');
                                        return;
                                    }
                                    try {
                                        const res = await client.post(
                                            '/locales/' + ciclo.local.local + '/exportar',
                                            data,
                                            { headers, responseType: 'blob', timeout: 120000 }
                                        );
                                        const link = document.createElement('a');
                                        link.href = URL.createObjectURL(res.data);
                                        link.download = ciclo.local.local + '-titular.zip';
                                        link.click();
                                        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
                                        close();
                                        await refresh();
                                    } catch (err) {
                                        if (axios.isAxiosError(err) && err.response?.data instanceof Blob) {
                                            err.response.data = JSON.parse(await err.response.data.text());
                                        }
                                        throw err;
                                    }
                                })
                            }
                            guardar={(data) =>
                                run(async () => {
                                    await client.post('/locales/' + ciclo.local.local + '/ciclo', data, { headers });
                                    close();
                                    setQuery('');
                                    await refresh();
                                })
                            }
                        >
                            {alert}
                            <div>{back}</div>
                        </CicloComercial>
                    ) : ticket ? (
                        /* ── Vista: Crear local (con errores claros por campo) ── */
                        <div className="mx-auto max-w-4xl space-y-5">
                            <CabeceraPagina
                                titulo="Crear local"
                                descripcion="Configura la identidad del sauna, su subdominio operativo y los datos del propietario."
                            />

                            <form
                                ref={crearFormRef}
                                noValidate
                                className="space-y-5"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    const data = new FormData(e.currentTarget);

                                    // Limpiar espacios accidentales al escribir o pegar (ej. "+51 987 654 321")
                                    for (const campo of ['nombre', 'propietario', 'usuario', 'local', 'ciudad', 'ruc']) {
                                        const val = data.get(campo);
                                        if (typeof val === 'string') {
                                            data.set(campo, val.trim());
                                        }
                                    }
                                    const wpOriginal = String(data.get('whatsapp') ?? '');
                                    const wpNormalizado = wpOriginal.trim().replace(/[\s()-]+/g, '');
                                    data.set('whatsapp', wpNormalizado);

                                    const erroresCliente = validarAltaLocal(data);
                                    if (Object.keys(erroresCliente).length > 0) {
                                        const primerCampo = Object.keys(erroresCliente)[0];
                                        setFieldErrors(erroresCliente);
                                        setError(erroresCliente[primerCampo]);
                                        e.currentTarget
                                            .querySelector<HTMLElement>(`[name="${primerCampo}"]`)
                                            ?.focus();
                                        return;
                                    }

                                    data.set('solicitud', ticket);
                                    data.set('catalogo', data.has('catalogo') ? '1' : '0');
                                    if (!(data.get('logo') as File)?.size) data.delete('logo');
                                    for (const field of ['ciudad', 'ruc']) {
                                        if (!data.get(field)) data.delete(field);
                                    }

                                    void run(async () => {
                                        await client.post('/locales', data, { headers });
                                        close();
                                        setQuery('');
                                        await refresh();
                                    });
                                }}
                            >
                                {alert}

                                {/* Bloque 1: Modalidad e identidad del local */}
                                <Card>
                                    <div className="mb-4 border-b border-sauna-border pb-3">
                                        <h2 className="text-base font-bold text-sauna-ink">
                                            1. Datos del negocio y subdominio
                                        </h2>
                                        <p className="mt-0.5 text-xs text-sauna-ink-secondary">
                                            Define si es una instalación nueva o reserva de migración y su dirección web.
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <label className="min-w-0 space-y-1.5 text-sm font-semibold text-sauna-ink-secondary sm:col-span-2">
                                            <span>Incorporación</span>
                                            <select
                                                name="tipo"
                                                onChange={(e) => {
                                                    setExisting(e.target.value === 'existente');
                                                    clearFieldError('tipo');
                                                }}
                                                className={claseCampo(Boolean(fieldErrors.tipo))}
                                            >
                                                <option value="nuevo">Local nuevo (crear base e instancia)</option>
                                                <option value="existente">
                                                    Cliente existente (reservar subdominio para migración)
                                                </option>
                                            </select>
                                        </label>

                                        <label className="min-w-0 space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                            <span>
                                                Nombre del sauna <span className="text-sauna-danger">*</span>
                                            </span>
                                            <input
                                                name="nombre"
                                                required
                                                maxLength={100}
                                                placeholder="Ej. Sauna Tropical Miraflores"
                                                aria-invalid={fieldErrors.nombre ? true : undefined}
                                                onChange={() => clearFieldError('nombre')}
                                                className={claseCampo(Boolean(fieldErrors.nombre))}
                                            />
                                            {fieldErrors.nombre ? (
                                                <span className="block text-xs font-semibold text-sauna-danger">
                                                    {fieldErrors.nombre}
                                                </span>
                                            ) : (
                                                <span className="block text-xs font-normal text-sauna-ink-muted">
                                                    Nombre comercial visible en el acceso y panel.
                                                </span>
                                            )}
                                        </label>

                                        <label className="min-w-0 space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                            <span>
                                                Subdominio <span className="text-sauna-danger">*</span>
                                            </span>
                                            <input
                                                name="local"
                                                required
                                                placeholder="miraflores"
                                                aria-invalid={fieldErrors.local ? true : undefined}
                                                onChange={(e) => {
                                                    setPreviewSubdominio(e.target.value.trim().toLowerCase());
                                                    clearFieldError('local');
                                                }}
                                                className={claseCampo(Boolean(fieldErrors.local))}
                                            />
                                            {fieldErrors.local ? (
                                                <span className="block text-xs font-semibold text-sauna-danger">
                                                    {fieldErrors.local}
                                                </span>
                                            ) : (
                                                <span className="mono block truncate text-xs font-normal text-sauna-ink-muted">
                                                    Minúsculas y números ·{' '}
                                                    {previewSubdominio || 'subdominio'}.{registro.dominio}
                                                </span>
                                            )}
                                        </label>

                                        <label className="min-w-0 space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                            <span>Ciudad (opcional)</span>
                                            <input
                                                name="ciudad"
                                                maxLength={80}
                                                placeholder="Ej. Lima"
                                                aria-invalid={fieldErrors.ciudad ? true : undefined}
                                                onChange={() => clearFieldError('ciudad')}
                                                className={claseCampo(Boolean(fieldErrors.ciudad))}
                                            />
                                            {fieldErrors.ciudad && (
                                                <span className="block text-xs font-semibold text-sauna-danger">
                                                    {fieldErrors.ciudad}
                                                </span>
                                            )}
                                        </label>

                                        <label className="min-w-0 space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                            <span>RUC (opcional)</span>
                                            <input
                                                name="ruc"
                                                inputMode="numeric"
                                                maxLength={11}
                                                placeholder="11 dígitos (ej. 20123456789)"
                                                aria-invalid={fieldErrors.ruc ? true : undefined}
                                                onChange={() => clearFieldError('ruc')}
                                                className={claseCampo(Boolean(fieldErrors.ruc))}
                                            />
                                            {fieldErrors.ruc ? (
                                                <span className="block text-xs font-semibold text-sauna-danger">
                                                    {fieldErrors.ruc}
                                                </span>
                                            ) : (
                                                <span className="block text-xs font-normal text-sauna-ink-muted">
                                                    Si lo indicas, debe tener exactamente 11 dígitos.
                                                </span>
                                            )}
                                        </label>
                                    </div>
                                </Card>

                                {/* Bloque 2: Propietario, WhatsApp (9 a 15 dígitos) y Administrador */}
                                <Card>
                                    <div className="mb-4 border-b border-sauna-border pb-3">
                                        <h2 className="text-base font-bold text-sauna-ink">
                                            2. Titular y cuenta de administrador
                                        </h2>
                                        <p className="mt-0.5 text-xs text-sauna-ink-secondary">
                                            Datos de contacto verificados para emitir la contraseña temporal del primer
                                            acceso.
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <label className="min-w-0 space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                            <span>
                                                Nombre del propietario <span className="text-sauna-danger">*</span>
                                            </span>
                                            <input
                                                name="propietario"
                                                required
                                                maxLength={100}
                                                placeholder="Ej. Carlos Mendoza"
                                                aria-invalid={fieldErrors.propietario ? true : undefined}
                                                onChange={() => clearFieldError('propietario')}
                                                className={claseCampo(Boolean(fieldErrors.propietario))}
                                            />
                                            {fieldErrors.propietario && (
                                                <span className="block text-xs font-semibold text-sauna-danger">
                                                    {fieldErrors.propietario}
                                                </span>
                                            )}
                                        </label>

                                        <label className="min-w-0 space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                            <span className="inline-flex items-center gap-1.5">
                                                <Phone aria-hidden="true" className="size-3.5 text-sauna-green" />
                                                WhatsApp del propietario <span className="text-sauna-danger">*</span>
                                            </span>
                                            <input
                                                name="whatsapp"
                                                type="tel"
                                                inputMode="tel"
                                                placeholder="+51987654321 o 987654321"
                                                required
                                                aria-invalid={fieldErrors.whatsapp ? true : undefined}
                                                onChange={() => clearFieldError('whatsapp')}
                                                className={claseCampo(Boolean(fieldErrors.whatsapp))}
                                            />
                                            {fieldErrors.whatsapp ? (
                                                <span className="block text-xs font-semibold text-sauna-danger">
                                                    {fieldErrors.whatsapp}
                                                </span>
                                            ) : (
                                                <span className="block text-xs font-normal text-sauna-ink-muted">
                                                    9 a 15 dígitos numéricos (ej. 987654321 o +51987654321, no inicia en
                                                    0).
                                                </span>
                                            )}
                                        </label>

                                        <label className="min-w-0 space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                            <span>
                                                Usuario del administrador <span className="text-sauna-danger">*</span>
                                            </span>
                                            <input
                                                name="usuario"
                                                required
                                                minLength={3}
                                                maxLength={50}
                                                placeholder="Ej. admin_miraflores"
                                                aria-invalid={fieldErrors.usuario ? true : undefined}
                                                onChange={() => clearFieldError('usuario')}
                                                className={claseCampo(Boolean(fieldErrors.usuario))}
                                            />
                                            {fieldErrors.usuario ? (
                                                <span className="block text-xs font-semibold text-sauna-danger">
                                                    {fieldErrors.usuario}
                                                </span>
                                            ) : (
                                                <span className="block text-xs font-normal text-sauna-ink-muted">
                                                    3 a 50 caracteres: letras, números, guion (-) o guion bajo (_).
                                                </span>
                                            )}
                                        </label>

                                        <label className="min-w-0 space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                            <span className="inline-flex items-center gap-1.5">
                                                <Upload aria-hidden="true" className="size-3.5 text-sauna-green" />
                                                Logo (opcional)
                                            </span>
                                            <input
                                                type="file"
                                                name="logo"
                                                accept="image/png,image/jpeg,image/webp"
                                                aria-invalid={fieldErrors.logo ? true : undefined}
                                                onChange={() => clearFieldError('logo')}
                                                className={clsx(
                                                    'block w-full min-w-0 max-w-full cursor-pointer rounded-[10px] border bg-sauna-control px-2.5 py-1.5 text-xs text-sauna-ink file:mr-2.5 file:cursor-pointer file:rounded-lg file:border-0 file:bg-sauna-green-soft file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-sauna-green',
                                                    fieldErrors.logo ? 'border-sauna-danger' : 'border-sauna-border-strong'
                                                )}
                                            />
                                            {fieldErrors.logo ? (
                                                <span className="block text-xs font-semibold text-sauna-danger">
                                                    {fieldErrors.logo}
                                                </span>
                                            ) : (
                                                <span className="block text-xs font-normal text-sauna-ink-muted">
                                                    PNG, JPEG o WebP · hasta 4 MB y 2048 px por lado.
                                                </span>
                                            )}
                                        </label>
                                    </div>
                                </Card>

                                {/* Bloque 3: Plantilla inicial y confirmación */}
                                <Card>
                                    {existing ? (
                                        <div className="rounded-control border border-sauna-info/25 bg-sauna-info-soft p-3.5 text-sm text-sauna-info">
                                            Se reservará el subdominio exclusivamente para este titular. La migración de
                                            su base de datos se ejecuta por separado.
                                        </div>
                                    ) : (
                                        <label className="flex cursor-pointer items-start gap-3 rounded-control border border-sauna-border bg-sauna-control/60 p-3.5 text-sm text-sauna-ink">
                                            <input
                                                type="checkbox"
                                                name="catalogo"
                                                className="mt-0.5 size-4 shrink-0 accent-sauna-green"
                                            />
                                            <span>
                                                <strong className="block font-semibold">
                                                    Incluir estructura base de categorías
                                                </strong>
                                                <span className="text-xs text-sauna-ink-secondary">
                                                    Crea las categorías de entradas, bebidas, alquileres y servicios, sin
                                                    precios ni stock.
                                                </span>
                                            </span>
                                        </label>
                                    )}

                                    <p className="mt-3 text-xs text-sauna-ink-muted">
                                        El alta no inicia automáticamente los 20 días de prueba comercial. La contraseña
                                        temporal se emite una vez que el estado figure como Listo.
                                    </p>

                                    <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-sauna-border pt-4">
                                        <Button type="submit" disabled={busy}>
                                            {existing ? 'Reservar local' : 'Crear local'}
                                        </Button>
                                        {back}
                                    </div>
                                </Card>
                            </form>
                        </div>
                    ) : selected ? (
                        /* ── Vista: Gestionar acceso y logo ── */
                        <div className="mx-auto max-w-3xl space-y-5">
                            <CabeceraPagina
                                titulo={selected.nombre}
                                descripcion={
                                    <span className="inline-flex flex-wrap items-center gap-2">
                                        <span>{selected.propietario}</span>
                                        <span>·</span>
                                        <span className="cifras">{selected.whatsapp}</span>
                                        <span>·</span>
                                        <span className="mono text-xs text-sauna-ink-muted">{selected.dominio}</span>
                                    </span>
                                }
                            />

                            {message ? (
                                <Card className="border-l-4 border-l-sauna-green">
                                    <div className="space-y-4">
                                        <div className="rounded-control border border-sauna-warning/25 bg-sauna-warning-soft p-3 text-sm text-sauna-warning">
                                            <strong>Importante:</strong> Esta clave temporal se muestra una sola vez.
                                            Copia el mensaje y entrégalo manualmente por WhatsApp al propietario.
                                        </div>

                                        <pre className="mono rounded-card border border-sauna-border bg-sauna-control p-4 text-sm leading-relaxed text-sauna-ink whitespace-pre-wrap select-all">
                                            {message}
                                        </pre>

                                        <div className="flex flex-wrap gap-3">
                                            <Button
                                                type="button"
                                                onClick={() =>
                                                    run(async () => {
                                                        if (!navigator.clipboard) {
                                                            setError('Selecciona el texto para copiarlo manualmente.');
                                                            return;
                                                        }
                                                        await navigator.clipboard.writeText(message);
                                                        setCopied(true);
                                                    })
                                                }
                                                icon={<Copy aria-hidden="true" className="size-4" />}
                                            >
                                                {copied ? 'Copiado' : 'Copiar mensaje'}
                                            </Button>
                                        </div>
                                    </div>
                                </Card>
                            ) : (
                                <div className="grid gap-5">
                                    <Card>
                                        {selected.finalizado && !selected.puedeRecuperar ? (
                                            <div className="flex items-start gap-3 rounded-control bg-sauna-control p-4 text-sm text-sauna-ink-secondary">
                                                <ShieldCheck
                                                    aria-hidden="true"
                                                    className="mt-0.5 size-5 shrink-0 text-sauna-green"
                                                />
                                                <div>
                                                    <h2 className="font-bold text-sauna-ink">
                                                        Emisión de contraseña no disponible
                                                    </h2>
                                                    <p className="mt-1">
                                                        Comprueba que la cuenta del administrador titular esté activa.
                                                    </p>
                                                </div>
                                            </div>
                                        ) : (
                                            <form
                                                className="space-y-4"
                                                onSubmit={(e) => {
                                                    e.preventDefault();
                                                    const data = new FormData(e.currentTarget);
                                                    void run(async () => {
                                                        const res = await client.post(
                                                            '/locales/' + selected.local + (selected.puedeRecuperar ? '/recuperar-acceso' : '/acceso'),
                                                            {
                                                                version: selected.version,
                                                                verificado: data.has('verificado'),
                                                                regenerar: data.has('regenerar'),
                                                            },
                                                            { headers }
                                                        );
                                                        const expiry = new Date(res.data.vence * 1000).toLocaleString(
                                                            'es-PE',
                                                            { timeZone: 'America/Lima' }
                                                        );
                                                        const url = new URL('/login', window.location.origin);
                                                        url.hostname = selected.dominio;
                                                        setMessage(
                                                            [
                                                                selected.nombre,
                                                                url.href,
                                                                'Usuario: ' + res.data.usuario,
                                                                'Clave temporal: ' + res.data.password,
                                                                'Vence el ' + expiry + ' (Lima). Cámbiala al ingresar.',
                                                            ].join('\n')
                                                        );
                                                    });
                                                }}
                                            >
                                                <div>
                                                    <h2 className="text-base font-bold text-sauna-ink">
                                                        {selected.puedeRecuperar ? 'Restablecer contraseña' : 'Primer acceso'} ·{' '}
                                                        <span className="mono text-sauna-green">{selected.usuario}</span>
                                                    </h2>
                                                    <p className="mt-1 text-sm text-sauna-ink-secondary">
                                                        {selected.puedeRecuperar
                                                            ? 'La clave temporal vence 24 horas después de emitirla. Al generarla se cierran las sesiones del titular.'
                                                            : 'La clave temporal vence 7 días después de emitirla.'}
                                                        {' '}El titular deberá elegir una nueva contraseña al ingresar.
                                                    </p>
                                                </div>

                                                <label className="flex cursor-pointer items-start gap-2.5 rounded-control border border-sauna-border bg-sauna-control p-3 text-sm font-medium text-sauna-ink">
                                                    <input
                                                        type="checkbox"
                                                        name="verificado"
                                                        required
                                                        className="mt-0.5 size-4 shrink-0 accent-sauna-green"
                                                    />
                                                    <span>Verifiqué la identidad del titular y su WhatsApp registrado ({selected.whatsapp})</span>
                                                </label>

                                                {selected.venceClave && (
                                                    <div className="space-y-3 rounded-control border border-sauna-warning/30 bg-sauna-warning-soft p-3.5">
                                                        <p className="text-xs font-medium text-sauna-warning cifras">
                                                            Vencimiento de la última clave emitida (Lima):{' '}
                                                            <strong>
                                                                {new Date(selected.venceClave * 1000).toLocaleString('es-PE', {
                                                                    timeZone: 'America/Lima',
                                                                })}
                                                            </strong>
                                                        </p>
                                                        {!selected.puedeRecuperar && <label className="flex cursor-pointer items-start gap-2.5 text-sm font-semibold text-sauna-ink">
                                                            <input
                                                                type="checkbox"
                                                                required
                                                                name="regenerar"
                                                                className="mt-0.5 size-4 shrink-0 accent-sauna-green"
                                                            />
                                                            <span>Regenerar e invalidar la clave temporal anterior</span>
                                                        </label>}
                                                    </div>
                                                )}

                                                <div>
                                                    <Button
                                                        type="submit"
                                                        disabled={busy}
                                                        icon={<KeyRound aria-hidden="true" className="size-4" />}
                                                    >
                                                        {selected.puedeRecuperar ? 'Restablecer contraseña' : 'Emitir contraseña'}
                                                    </Button>
                                                </div>
                                            </form>
                                        )}
                                    </Card>

                                    <Card>
                                        <form
                                            className="space-y-4"
                                            onSubmit={(e) => {
                                                e.preventDefault();
                                                const data = new FormData(e.currentTarget);
                                                void run(async () => {
                                                    await client.post('/locales/' + selected.local + '/logo', data, {
                                                        headers,
                                                    });
                                                    close();
                                                    await refresh();
                                                });
                                            }}
                                        >
                                            <div>
                                                <h2 className="text-base font-bold text-sauna-ink">Logo del negocio</h2>
                                                <p className="mt-0.5 text-xs text-sauna-ink-secondary">
                                                    PNG, JPEG o WebP de hasta 4 MB y 2048 px por lado.
                                                </p>
                                            </div>
                                            <label className="block space-y-1.5 text-sm font-semibold text-sauna-ink-secondary">
                                                <span>Seleccionar archivo de imagen</span>
                                                <input
                                                    type="file"
                                                    name="logo"
                                                    accept="image/png,image/jpeg,image/webp"
                                                    onChange={() => clearFieldError('logo')}
                                                    className={clsx(
                                                        'block w-full min-w-0 max-w-full cursor-pointer rounded-[10px] border bg-sauna-control px-2.5 py-1.5 text-xs text-sauna-ink file:mr-2.5 file:cursor-pointer file:rounded-lg file:border-0 file:bg-sauna-green-soft file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-sauna-green',
                                                        fieldErrors.logo
                                                            ? 'border-sauna-danger'
                                                            : 'border-sauna-border-strong'
                                                    )}
                                                />
                                                {fieldErrors.logo && (
                                                    <span className="block text-xs font-semibold text-sauna-danger">
                                                        {fieldErrors.logo}
                                                    </span>
                                                )}
                                            </label>
                                            <div>
                                                <Button type="submit" variant="secondary" disabled={busy}>
                                                    Actualizar logo
                                                </Button>
                                            </div>
                                        </form>
                                    </Card>
                                </div>
                            )}

                            {alert}
                            <div>{back}</div>
                        </div>
                    ) : (
                        /* ── Vista principal: Dashboard de Locales ── */
                        <div className="space-y-5 pb-8">
                            <CabeceraPagina
                                titulo="Locales"
                                contador={`(${totalLocales})`}
                                descripcion="Supervisa las instancias registradas, su aprovisionamiento técnico, accesos iniciales y ciclo de suscripción."
                                acciones={
                                    <Button
                                        disabled={busy}
                                        onClick={() => {
                                            close();
                                            setTicket(uuid());
                                        }}
                                        icon={<Plus aria-hidden="true" className="size-4" />}
                                    >
                                        Crear local
                                    </Button>
                                }
                            />

                            {/* Tarjetas KPI con el mismo diseño que InicioResumen.tsx */}
                            <section
                                className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
                                aria-label="Indicadores de locales"
                            >
                                {indicadores.map(({ id, label, valor, nota, icono: Icon, destacado }, idx) => {
                                    const activo = filtro === id && id !== 'todos';
                                    return (
                                        <div
                                            key={id}
                                            onClick={() => setFiltro((actual) => (actual === id ? 'todos' : id))}
                                            style={{ animationDelay: `${idx * 60}ms` }}
                                            className={clsx(
                                                'animar-subir group relative cursor-pointer overflow-hidden rounded-card border p-4 transition-all duration-200 ease-out hover:-translate-y-0.5',
                                                destacado
                                                    ? 'border-sauna-green bg-sauna-green text-sauna-on-accent hover:border-sauna-green-hover'
                                                    : activo
                                                      ? 'border-sauna-green bg-sauna-green-soft/60 text-sauna-ink ring-1 ring-sauna-green/30'
                                                      : 'border-sauna-border bg-sauna-surface text-sauna-ink hover:border-sauna-green/50'
                                            )}
                                        >
                                            <Icon
                                                aria-hidden="true"
                                                className="pointer-events-none absolute -right-2 -bottom-3 h-24 w-24 opacity-10 transition-transform duration-300 ease-out group-hover:scale-110"
                                            />
                                            <div className="relative flex items-center gap-2 text-sm font-semibold">
                                                <span
                                                    className={clsx(
                                                        'rounded-lg p-2',
                                                        destacado
                                                            ? 'bg-white/20'
                                                            : 'bg-sauna-green-soft text-sauna-green'
                                                    )}
                                                >
                                                    <Icon aria-hidden="true" className="h-4 w-4" />
                                                </span>
                                                {label}
                                            </div>
                                            <p className="cifras relative mt-3 text-2xl font-bold">{valor}</p>
                                            <p
                                                className={clsx(
                                                    'relative mt-1 text-sm',
                                                    destacado ? 'text-sauna-on-accent/90' : 'text-sauna-ink-muted'
                                                )}
                                            >
                                                {nota}
                                            </p>
                                        </div>
                                    );
                                })}
                            </section>

                            {/* Barra de búsqueda, filtros rápidos y actualización */}
                            <Card>
                                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                    <div className="relative flex min-w-0 flex-1 items-center">
                                        <Search
                                            aria-hidden="true"
                                            className="pointer-events-none absolute left-3 size-4 text-sauna-ink-muted"
                                        />
                                        <input
                                            type="search"
                                            placeholder="Buscar local, subdominio, propietario o ciudad"
                                            aria-label="Buscar local"
                                            value={query}
                                            onChange={(e) => setQuery(e.target.value)}
                                            className="min-h-10 w-full min-w-0 rounded-[10px] border border-sauna-border-strong bg-sauna-control py-2 pr-3 pl-9 text-sm text-sauna-ink outline-none placeholder:text-sauna-ink-muted focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/30"
                                        />
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {(
                                            [
                                                ['todos', 'Todos'],
                                                ['operativos', 'En operación'],
                                                ['preparacion', 'En proceso'],
                                                ['atencion', 'Con alertas'],
                                            ] as const
                                        ).map(([key, texto]) => (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => setFiltro(key)}
                                                className={clsx(
                                                    'min-h-9 cursor-pointer rounded-[10px] border px-3 py-1.5 text-xs font-semibold transition-colors duration-150',
                                                    filtro === key
                                                        ? 'border-sauna-green bg-sauna-green-soft text-sauna-green'
                                                        : 'border-sauna-border bg-sauna-control text-sauna-ink-secondary hover:bg-sauna-action-neutral'
                                                )}
                                            >
                                                {texto}
                                            </button>
                                        ))}

                                        <Button
                                            variant="secondary"
                                            disabled={busy}
                                            onClick={() => run(() => refresh())}
                                            icon={<RefreshCw aria-hidden="true" className="size-4" />}
                                        >
                                            Actualizar
                                        </Button>
                                    </div>
                                </div>
                            </Card>

                            {alert}

                            {!locales.length ? (
                                <Card>
                                    <div className="flex flex-col items-center justify-center py-10 text-center">
                                        <span className="mb-3 grid size-12 place-items-center rounded-xl bg-sauna-control text-sauna-ink-muted">
                                            <Building2 aria-hidden="true" className="size-6" />
                                        </span>
                                        <p className="text-base font-bold text-sauna-ink">
                                            {query || filtro !== 'todos'
                                                ? 'No hay coincidencias con el filtro actual'
                                                : 'Aún no hay locales registrados'}
                                        </p>
                                        <p className="mt-1 text-sm text-sauna-ink-secondary">
                                            {query || filtro !== 'todos'
                                                ? 'Prueba con otro término o restablece el filtro a Todos.'
                                                : 'Crea el primer local para comenzar a operar el panel central.'}
                                        </p>
                                    </div>
                                </Card>
                            ) : (
                                <div className="space-y-3">
                                    {locales.map((l) => (
                                        <article
                                            key={l.local}
                                            className="space-y-3 rounded-card border border-sauna-border/80 bg-sauna-surface p-4 shadow-[var(--sauna-sombra-menu)] transition-colors duration-150 hover:border-sauna-green/50 sm:p-5"
                                        >
                                            <div className="grid items-start gap-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] 2xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)_minmax(0,3fr)]">
                                                <div className="flex min-w-0 items-start gap-3.5">
                                                    {l.logo ? (
                                                        <img
                                                            src={l.logo}
                                                            alt=""
                                                            className="size-12 shrink-0 rounded-xl border border-sauna-border bg-sauna-control object-contain p-1"
                                                        />
                                                    ) : (
                                                        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-sauna-green-soft text-sauna-green">
                                                            <Building2 aria-hidden="true" className="size-5" />
                                                        </span>
                                                    )}

                                                    <div className="min-w-0 flex-1">
                                                        <h2 className="text-base font-bold text-sauna-ink [overflow-wrap:anywhere]">
                                                            {l.nombre}
                                                        </h2>
                                                        <p className="mono mt-0.5 text-xs text-sauna-ink-muted [overflow-wrap:anywhere]">
                                                            {l.dominio}
                                                        </p>
                                                        <div className="mt-2">
                                                            <Badge variant={varianteEstadoComercial(l)} className="max-w-full whitespace-normal! [overflow-wrap:anywhere]">
                                                                {`${l.eliminado ? 'Retirado' : l.comercial}${l.plan ? ` · ${l.plan}` : ''}`}
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="min-w-0 text-sm sm:border-l sm:border-sauna-border sm:pl-4">
                                                    <p className="font-semibold text-sauna-ink [overflow-wrap:anywhere]">
                                                        {l.propietario}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-sauna-ink-secondary cifras [overflow-wrap:anywhere]">
                                                        {l.ciudad ? `${l.ciudad} · ${l.whatsapp}` : l.whatsapp}
                                                    </p>
                                                </div>

                                                <div className="flex min-w-0 flex-wrap items-center gap-2 sm:col-span-2 2xl:col-span-1 2xl:justify-end">
                                                    <Badge variant={varianteEstadoTecnico(l.estado)} dots className="max-w-full whitespace-normal! [overflow-wrap:anywhere]">
                                                        {[l.estado, l.paso].filter(Boolean).join(' ')}
                                                    </Badge>

                                                    {l.estado === 'Listo' && (
                                                        <Button
                                                            variant="secondary"
                                                            size="sm"
                                                            disabled={busy}
                                                            onClick={() =>
                                                                run(async () => {
                                                                    const res = await client.get(
                                                                        '/locales/' + l.local + '/historial',
                                                                        { headers }
                                                                    );
                                                                    close();
                                                                    setCiclo({ local: l, historial: res.data });
                                                                })
                                                            }
                                                        >
                                                            Suscripción
                                                        </Button>
                                                    )}

                                                    {l.estado === 'Listo' && !l.archivado && l.bloqueo !== 'Seguridad' && (
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            disabled={busy}
                                                            onClick={() =>
                                                                run(async () => {
                                                                    const res = await client.get(
                                                                        '/locales/' + l.local + '/acceso',
                                                                        { headers }
                                                                    );
                                                                    close();
                                                                    setSelected({ ...l, ...res.data });
                                                                })
                                                            }
                                                        >
                                                            Gestionar acceso
                                                        </Button>
                                                    )}

                                                    {l.estado === 'Listo' &&
                                                        !l.archivado &&
                                                        !l.eliminado &&
                                                        l.bloqueo !== 'Seguridad' && (
                                                            <a
                                                                href={urlLocal(l.dominio)}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                title={`Abrir ${urlLocal(l.dominio)}`}
                                                                className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-[10px] bg-sauna-green px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-sauna-on-accent transition-colors hover:bg-sauna-green-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                                                            >
                                                                <ExternalLink aria-hidden="true" className="size-3.5" />
                                                                Abrir local
                                                            </a>
                                                        )}

                                                    {l.estado === 'Pendiente' && (
                                                        <Button
                                                            variant="primary"
                                                            size="sm"
                                                            disabled={busy}
                                                            onClick={() =>
                                                                run(async () => {
                                                                    await client.post(
                                                                        '/locales/' + l.local + '/preparar',
                                                                        null,
                                                                        { headers }
                                                                    );
                                                                    await refresh();
                                                                })
                                                            }
                                                        >
                                                            Preparar ahora
                                                        </Button>
                                                    )}

                                                    {l.estado === 'Error' && (
                                                        <Button
                                                            variant="danger"
                                                            size="sm"
                                                            disabled={busy}
                                                            onClick={() =>
                                                                run(async () => {
                                                                    await client.post(
                                                                        '/locales/' + l.local + '/reintentar',
                                                                        null,
                                                                        { headers }
                                                                    );
                                                                    await refresh();
                                                                })
                                                            }
                                                        >
                                                            Reintentar
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>

                                            {l.estado === 'Listo' && l.comercial === 'En configuración' && !l.archivado && (
                                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-sauna-info/25 bg-sauna-info-soft px-3.5 py-2.5 text-xs text-sauna-info">
                                                    <span>
                                                        <strong>Listo para habilitar:</strong> 1) Activa la prueba (20
                                                        días) o registra un pago en <strong>Suscripción</strong> para
                                                        desbloquear caja y ventas. 2) Emite la clave en{' '}
                                                        <strong>Gestionar acceso</strong> y entra por{' '}
                                                        <strong>Abrir local</strong>.
                                                    </span>
                                                </div>
                                            )}

                                            {(l.estado === 'Pendiente' || l.estado === 'Preparando') && (
                                                <div className="rounded-control border border-sauna-warning/25 bg-sauna-warning-soft px-3.5 py-2 text-xs text-sauna-warning">
                                                    {l.estado === 'Pendiente' ? (
                                                        <>
                                                            Pendiente de aprovisionamiento. Pulsa{' '}
                                                            <strong>Preparar ahora</strong> para crear la base e
                                                            instancia desde aquí (o ejecuta{' '}
                                                            <code className="mono font-semibold">
                                                                php artisan schedule:work
                                                            </code>{' '}
                                                            en consola).
                                                        </>
                                                    ) : (
                                                        <>
                                                            Aprovisionando base de datos e instancia. Pulsa{' '}
                                                            <strong>Actualizar</strong> en unos segundos para ver el
                                                            avance.
                                                        </>
                                                    )}
                                                </div>
                                            )}
                                        </article>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
