import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
    Plus,
    CreditCard,
    Key,
    Users,
    FileText,
    CheckCircle,
    Trash2,
    Clock,
    ChevronRight,
    Search,
    Coins,
    Timer,
    Check,
    Receipt,
    Edit2,
    X,
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Button, Spinner, Badge, useConfirmacion } from '../components/ui';
import { ConsumoModal } from '../components/cuentas/ConsumoModal';
import { CheckoutModal } from '../components/cuentas/CheckoutModal';
import api from '../api/axios.config';
import { ServicioTimer } from '../components/timers/ServicioTimer';
import { useTimers } from '../context/TimerContext';
import { ExtenderTiempoModal } from '../components/timers/ExtenderTiempoModal';
import { AddPersonasModal } from '../components/ingresos/AddPersonasModal';
import { DetalleIngresoModal } from '../components/ingresos/DetalleIngresoModal';
import { EditarClienteModal } from '../components/ingresos/EditarClienteModal';
import { useAuthStore } from '../store/useAuthStore';
import { useEsAdmin } from '../hooks/useEsAdmin';

type Cuenta = React.ComponentProps<typeof CheckoutModal>['ingreso'] & {
    modalidad_llaves: string;
    llaves_asignadas: { codigo: string; resuelta_at: string | null }[];
    total: number;
    total_pagado_calculado: number;
    monto_pagado_inicio: number;
    fecha_ingreso: string;
    id: number;
    total_personas: number;
};

type FiltroSala = 'todas' | 'pendientes' | 'saldadas' | 'prolongadas';

const MARGEN_SALDADO = 0.005;

type Resumen = { total: number; pagado: number; saldo: number; saldado: boolean };

const resumenDe = (item: Cuenta): Resumen => {
    const total = parseFloat(String(item.total || 0)) || 0;
    const pagado = parseFloat(String(item.total_pagado_calculado ?? item.monto_pagado_inicio ?? 0)) || 0;
    const saldo = Math.max(0, total - pagado);
    return { total, pagado, saldo, saldado: saldo < MARGEN_SALDADO };
};

const getEstadiaSemaforo = (fechaIngreso: string) => {
    const ms = Date.now() - new Date(fechaIngreso).getTime();
    if (!Number.isFinite(ms) || ms < 0) {
        return {
            tiempo: '0m',
            horas: 0,
            badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
            iconoColor: 'text-emerald-600 dark:text-emerald-400',
            prolongada: false,
            alerta: false,
            tooltip: 'Tiempo transcurrido: 0m',
        };
    }
    const h = Math.floor(ms / 3_600_000);
    const m = Math.floor((ms % 3_600_000) / 60_000);
    const tiempo = h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;

    if (h >= 3) {
        return {
            tiempo,
            horas: h,
            badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
            iconoColor: 'text-rose-600 dark:text-rose-400',
            prolongada: true,
            alerta: true,
            tooltip: 'Estadía prolongada (+3 horas en sala)',
        };
    }
    if (h >= 2) {
        return {
            tiempo,
            horas: h,
            badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
            iconoColor: 'text-amber-600 dark:text-amber-400',
            prolongada: true,
            alerta: false,
            tooltip: 'Estadía mayor a 2 horas',
        };
    }
    return {
        tiempo,
        horas: h,
        badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
        iconoColor: 'text-emerald-600 dark:text-emerald-400',
        prolongada: false,
        alerta: false,
        tooltip: 'Tiempo transcurrido (< 2 horas)',
    };
};

const masRecientePrimero = (a: Cuenta, b: Cuenta): number => {
    const ta = Date.parse(a.fecha_ingreso);
    const tb = Date.parse(b.fecha_ingreso);
    if (Number.isFinite(ta) && Number.isFinite(tb) && ta !== tb) return tb - ta;
    return Number(b.id) - Number(a.id);
};

function AccountTimers({
    ingresoId,
    onExtend,
}: {
    ingresoId: number;
    onExtend: (timer: import('../context/TimerContext').TimerActivo) => void;
}) {
    const { timersPorIngreso } = useTimers();
    const timers = timersPorIngreso.get(Number(ingresoId)) ?? [];
    if (timers.length === 0) return null;

    return (
        <div className="flex flex-wrap items-center gap-2 border-t border-sauna-border pt-2.5">
            <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-sauna-ink-secondary">
                <Timer className="size-3.5 text-sky-500 dark:text-sky-400" /> Servicios:
            </span>
            {timers.map((timer) => (
                <ServicioTimer
                    key={timer.consumo_id}
                    consumoId={timer.consumo_id}
                    showLabel={true}
                    onClick={() => onExtend(timer)}
                />
            ))}
        </div>
    );
}

function CuentaCard({
    item,
    isCocina,
    esAdmin,
    isAnulando,
    onDetalle,
    onAnular,
    onConsumo,
    onPersonas,
    onCobrar,
    onExtenderTimer,
    onEditarCliente,
    index = 0,
}: {
    item: Cuenta;
    isCocina: boolean;
    esAdmin: boolean;
    isAnulando: boolean;
    onDetalle: () => void;
    onAnular: () => void;
    onConsumo: () => void;
    onPersonas: () => void;
    onCobrar: () => void;
    onExtenderTimer: (timer: import('../context/TimerContext').TimerActivo) => void;
    onEditarCliente: () => void;
    index?: number;
}) {
    const { total, pagado, saldo, saldado } = resumenDe(item);
    const estadia = getEstadiaSemaforo(item.fecha_ingreso);
    const esNumeracion = item.modalidad_llaves === 'NUMERACION';
    const codigosLlave = esNumeracion
        ? (item.llaves_asignadas || [])
              .filter((a: { resuelta_at: string | null }) => !a.resuelta_at)
              .map((a: { codigo: string }) => a.codigo)
        : [];
    const cantidadCandados = Number(item.llaves_entregadas || 0);
    const tieneLlave = esNumeracion ? codigosLlave.length > 0 : cantidadCandados > 0;

    return (
        <motion.article
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.18, delay: Math.min(index * 0.03, 0.24) }}
            whileHover={{ y: -2 }}
            className={`group relative flex flex-col justify-between gap-3.5 overflow-hidden rounded-card border bg-sauna-surface p-4 shadow-[var(--sauna-sombra-menu)] transition-all duration-150 sm:p-5 ${
                estadia.alerta
                    ? 'border-rose-500/45 hover:border-rose-400'
                    : saldado
                      ? 'border-emerald-500/40 hover:border-emerald-400'
                      : 'border-sauna-border hover:border-sky-400/50'
            }`}
        >
            {/* Línea de estado superior sobria */}
            <div
                className={`absolute inset-x-0 top-0 h-1 ${
                    estadia.alerta
                        ? 'bg-rose-500'
                        : saldado
                          ? 'bg-emerald-500'
                          : 'bg-gradient-to-r from-sky-500/70 to-emerald-500/70 opacity-75'
                }`}
            />

            {/* Cabecera: Insignia de Casillero + Cliente + Acciones rápidas */}
            <div className="flex items-start gap-3">
                <div
                    className={`flex h-12 min-w-12 shrink-0 flex-col items-center justify-center rounded-xl border px-2 text-center ${
                        tieneLlave
                            ? 'border-emerald-500/35 bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'border-sauna-border bg-sauna-control text-sauna-ink-muted'
                    }`}
                    title={
                        esNumeracion
                            ? codigosLlave.length
                                ? `Llaves: ${codigosLlave.join(', ')}`
                                : 'Sin llaves pendientes'
                            : `Candados entregados: ${cantidadCandados}`
                    }
                >
                    <span className="text-[9px] font-bold uppercase tracking-wider opacity-80">
                        {esNumeracion ? (codigosLlave.length === 1 ? 'Llave' : 'Llaves') : 'Cand.'}
                    </span>
                    <span className="mono max-w-[68px] truncate text-sm font-black leading-tight cifras">
                        {esNumeracion
                            ? codigosLlave.length === 1
                                ? codigosLlave[0]
                                : codigosLlave.length > 1
                                  ? `${codigosLlave.length}`
                                  : '—'
                            : cantidadCandados || '0'}
                    </span>
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                        <h3
                            className="truncate text-base font-bold tracking-tight text-sauna-ink"
                            title={item.cliente_nombre || 'Cliente General'}
                        >
                            {item.cliente_nombre || 'Cliente General'}
                        </h3>
                        {!isCocina && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onEditarCliente();
                                }}
                                className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-md text-sauna-ink-muted transition-colors hover:bg-sauna-control hover:text-sauna-ink"
                                title="Editar cliente"
                            >
                                <Edit2 className="size-3.5" />
                            </button>
                        )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-sauna-ink-secondary">
                        <span className="mono rounded border border-sauna-border bg-sauna-control px-1.5 py-0.5 text-[11px] font-bold text-sauna-ink">
                            {item.codigo}
                        </span>
                        <span className="text-sauna-ink-muted">·</span>
                        <span className="font-semibold cifras">
                            {format(new Date(item.fecha_ingreso), 'HH:mm', { locale: es })}
                        </span>
                        <span className="text-sauna-ink-muted">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold cifras">
                            <Users className="size-3 text-sauna-ink-muted" />
                            {item.total_personas}
                        </span>
                    </div>

                    {esNumeracion && codigosLlave.length > 1 && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1">
                            {codigosLlave.map((cod: string) => (
                                <span
                                    key={cod}
                                    className="mono inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300"
                                >
                                    <Key className="size-2.5" />
                                    {cod}
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                    <button
                        type="button"
                        onClick={onDetalle}
                        className="grid size-8 cursor-pointer place-items-center rounded-lg border border-sauna-border bg-sauna-control/70 text-sauna-ink-secondary transition-colors hover:border-sky-400/40 hover:bg-sky-500/15 hover:text-sky-600 dark:hover:text-sky-300"
                        title="Ver detalle de la cuenta"
                    >
                        <FileText className="size-4" />
                    </button>

                    {!isCocina && (
                        <button
                            type="button"
                            onClick={onPersonas}
                            className="grid size-8 cursor-pointer place-items-center rounded-lg border border-sauna-border bg-sauna-control/70 text-sauna-ink-secondary transition-colors hover:border-emerald-500/40 hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-300"
                            title={`Agregar personas (${item.total_personas})`}
                        >
                            <Users className="size-4" />
                        </button>
                    )}

                    {esAdmin && (
                        <button
                            type="button"
                            onClick={onAnular}
                            disabled={isAnulando}
                            className="grid size-8 cursor-pointer place-items-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-600 transition-colors hover:bg-rose-500 hover:text-white disabled:opacity-40 dark:text-rose-300"
                            title="Anular cuenta por error"
                        >
                            {isAnulando ? <Spinner size="sm" /> : <Trash2 className="size-3.5" />}
                        </button>
                    )}
                </div>
            </div>

            {/* Bloque central: Estadía y Estado financiero claro */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sauna-border/80 bg-sauna-control/45 px-3.5 py-2.5">
                <div className="flex items-center gap-2" title={estadia.tooltip}>
                    <span
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-xs font-bold cifras ${estadia.badgeClass}`}
                    >
                        <Clock className={`size-3.5 ${estadia.iconoColor}`} />
                        {estadia.tiempo}
                    </span>
                    {estadia.alerta && (
                        <span className="size-2 rounded-full bg-rose-500 animate-pulse" title="+3 horas en sala" />
                    )}
                </div>

                <div className="text-right">
                    {saldado ? (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                            <Check className="size-3.5" /> Saldado · S/ {total.toFixed(2)}
                        </span>
                    ) : (
                        <div className="flex flex-col items-end">
                            <span className="text-sm font-black text-amber-700 dark:text-amber-300 cifras">
                                Por cobrar S/ {saldo.toFixed(2)}
                            </span>
                            {pagado > 0 && (
                                <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 cifras">
                                    Adelanto S/ {pagado.toFixed(2)} de S/ {total.toFixed(2)}
                                </span>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Temporizadores de servicios si existen */}
            <div className="empty:hidden">
                <AccountTimers ingresoId={item.id} onExtend={onExtenderTimer} />
            </div>

            {/* Botonera inferior con contraste nítido en modo oscuro */}
            <div className="flex gap-2">
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onConsumo();
                    }}
                    className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-sky-400/35 bg-sky-500/12 px-3 text-xs font-bold text-sky-700 transition-all duration-150 hover:border-sky-400 hover:bg-sky-500 hover:text-white hover:shadow-md hover:shadow-sky-500/20 active:scale-98 dark:text-sky-300 dark:hover:bg-sky-500 dark:hover:text-white"
                >
                    <Plus className="size-4" />
                    <span>Consumo</span>
                </button>

                {!isCocina && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onCobrar();
                        }}
                        className={`inline-flex h-10 flex-[1.35] cursor-pointer items-center justify-center gap-1.5 rounded-[10px] px-3 text-xs font-black transition-all duration-150 active:scale-98 ${
                            saldado
                                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25 hover:bg-emerald-500'
                                : 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/20 hover:bg-amber-400'
                        }`}
                    >
                        {saldado ? (
                            <>
                                <CheckCircle className="size-4" />
                                <span>Dar Salida</span>
                            </>
                        ) : (
                            <>
                                <span>Cobrar S/ {saldo.toFixed(2)}</span>
                                <ChevronRight className="size-4" />
                            </>
                        )}
                    </button>
                )}
            </div>
        </motion.article>
    );
}

const OPCIONES_COLUMNAS = [2, 3, 4, 5] as const;
const CLAVE_COLUMNAS = 'sauna:columnas-cuentas';

const leerColumnas = (): number => {
    try {
        const n = Number(localStorage.getItem(CLAVE_COLUMNAS));
        return (OPCIONES_COLUMNAS as readonly number[]).includes(n) ? n : 3;
    } catch {
        return 3;
    }
};

export default function ActiveAccountsPage() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [filtro, setFiltro] = useState<FiltroSala>('todas');
    const [selectedIngreso, setSelectedIngreso] = useState<number | null>(null);
    const [selectedCheckout, setSelectedCheckout] = useState<Cuenta | null>(null);
    const [selectedAddPersonas, setSelectedAddPersonas] = useState<Cuenta | null>(null);
    const [selectedEditarCliente, setSelectedEditarCliente] = useState<Cuenta | null>(null);
    const [selectedDetalle, setSelectedDetalle] = useState<number | null>(null);
    const [extendingTimer, setExtendingTimer] = useState<import('../context/TimerContext').TimerActivo | null>(null);
    const [isAnulando, setIsAnulando] = useState<number | null>(null);
    const [columnas, setColumnas] = useState<number>(leerColumnas);
    const { currentRole } = useAuthStore();
    const isCocina = currentRole?.nombre?.toUpperCase() === 'COCINA';
    const esAdmin = useEsAdmin();
    const confirmar = useConfirmacion();

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'F3') {
                e.preventDefault();
                navigate('/ingresos/nuevo');
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [navigate]);

    const { data: activos, isLoading, refetch } = useQuery({
        queryKey: ['activos'],
        queryFn: async () => {
            const res = await api.get('/ingresos/activos');
            return res.data.data;
        },
        refetchInterval: 5000,
    });

    const elegirColumnas = (n: number) => {
        setColumnas(n);
        try {
            localStorage.setItem(CLAVE_COLUMNAS, String(n));
        } catch {
            /* storage fallback */
        }
    };

    const handleAnular = async (id: number) => {
        if (!esAdmin) return;
        const { ok, motivo } = await confirmar({
            titulo: 'Anular esta cuenta',
            descripcion:
                'Se restaura el stock de lo consumido y la cuenta desaparece de cuentas activas. ' +
                'Es para entradas registradas por error, no para clientes que se van.',
            tono: 'peligro',
            textoConfirmar: 'Anular cuenta',
            motivo: 'obligatorio',
        });
        if (!ok) return;

        setIsAnulando(id);
        try {
            await api.post('/ingresos/anular', { id, motivo });
            toast.success('Ingreso eliminado correctamente');
            refetch();
        } catch (cause) {
            const error = cause as import('axios').AxiosError<{ error?: { message?: string }; message?: string }>;
            toast.error(error.response?.data?.message || 'Error al eliminar ingreso');
        } finally {
            setIsAnulando(null);
        }
    };

    const stats = useMemo(() => {
        const lista: Cuenta[] = activos || [];
        const totalCuentas = lista.length;
        const totalPersonas = lista.reduce(
            (sum: number, a: Cuenta) => sum + (parseInt(String(a.total_personas), 10) || 1),
            0
        );
        const totalPorCobrar = lista.reduce((sum: number, a: Cuenta) => sum + resumenDe(a).saldo, 0);
        const llavesEnUso = lista.reduce((sum: number, a: Cuenta) => {
            if (a.modalidad_llaves === 'NUMERACION') {
                return sum + (a.llaves_asignadas || []).filter((l) => !l.resuelta_at).length;
            }
            return sum + Number(a.llaves_entregadas || 0);
        }, 0);
        const prolongadas = lista.filter((a) => getEstadiaSemaforo(a.fecha_ingreso).prolongada).length;
        return { totalCuentas, totalPersonas, totalPorCobrar, llavesEnUso, prolongadas };
    }, [activos]);

    const filteredActivos = useMemo(() => {
        const term = searchTerm.toLowerCase().trim();
        return ((activos || []) as Cuenta[])
            .filter((a) => {
                if (filtro === 'pendientes' && resumenDe(a).saldado) return false;
                if (filtro === 'saldadas' && !resumenDe(a).saldado) return false;
                if (filtro === 'prolongadas' && !getEstadiaSemaforo(a.fecha_ingreso).prolongada) return false;
                if (!term) return true;
                return (
                    a.cliente_nombre?.toLowerCase().includes(term) ||
                    a.codigo?.toLowerCase().includes(term) ||
                    (a.modalidad_llaves === 'NUMERACION' &&
                        (a.llaves_asignadas || []).some((l) => !l.resuelta_at && l.codigo.toLowerCase().includes(term)))
                );
            })
            .sort(masRecientePrimero);
    }, [activos, searchTerm, filtro]);

    const propsDeCard = (item: Cuenta, idx: number) => ({
        item,
        isCocina,
        esAdmin,
        isAnulando: isAnulando === item.id,
        onDetalle: () => setSelectedDetalle(item.id),
        onAnular: () => handleAnular(item.id),
        onConsumo: () => setSelectedIngreso(item.id),
        onPersonas: () => setSelectedAddPersonas(item),
        onCobrar: () => setSelectedCheckout(item),
        onExtenderTimer: (timer: import('../context/TimerContext').TimerActivo) => setExtendingTimer(timer),
        onEditarCliente: () => setSelectedEditarCliente(item),
        index: idx,
    });

    return (
        <div className="space-y-5 pb-12">
            {/* Cabecera limpia estilo Dashboard / CabeceraPagina (sin botones duplicados) */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="text-xl font-bold tracking-[-0.02em] text-sauna-ink md:text-2xl">
                            Cuentas en Sala
                        </h1>
                        <Badge variant="success" dots>
                            {stats.totalCuentas} {stats.totalCuentas === 1 ? 'activa' : 'activas'}
                        </Badge>
                    </div>
                    <p className="mt-1 text-sm text-sauna-ink-secondary">
                        Control en vivo de visitantes dentro del local, casilleros entregados, consumos y cobro de
                        salida.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        variant="secondary"
                        icon={<Receipt className="size-4" />}
                        onClick={() => navigate('/ingresos/historial')}
                    >
                        Ventas & Boletas
                    </Button>
                    <Button
                        icon={<Plus className="size-4" />}
                        onClick={() => navigate('/ingresos/nuevo')}
                    >
                        Nuevo Ingreso (F3)
                    </Button>
                </div>
            </div>

            {/* 4 Indicadores KPI coherentes con InicioResumen */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                <div className="relative overflow-hidden rounded-card border border-sauna-green bg-sauna-green p-4 text-sauna-on-accent">
                    <Users className="pointer-events-none absolute -right-2 -bottom-3 size-20 opacity-15" />
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-95">
                        <span className="rounded-lg bg-white/20 p-1.5">
                            <Users className="size-4" />
                        </span>
                        Personas dentro
                    </div>
                    <p className="mt-2.5 text-2xl font-black cifras">{stats.totalPersonas}</p>
                    <p className="mt-0.5 text-xs opacity-85">
                        En {stats.totalCuentas} {stats.totalCuentas === 1 ? 'cuenta abierta' : 'cuentas abiertas'}
                    </p>
                </div>

                <div className="relative overflow-hidden rounded-card border border-amber-500/30 bg-sauna-surface p-4">
                    <Coins className="pointer-events-none absolute -right-2 -bottom-3 size-20 text-amber-500/10" />
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sauna-ink-secondary">
                        <span className="rounded-lg bg-amber-500/15 p-1.5 text-amber-600 dark:text-amber-300">
                            <CreditCard className="size-4" />
                        </span>
                        Por cobrar en sala
                    </div>
                    <p className="mt-2.5 text-2xl font-black text-amber-700 dark:text-amber-300 cifras">
                        S/ {stats.totalPorCobrar.toFixed(2)}
                    </p>
                    <p className="mt-0.5 text-xs text-sauna-ink-muted">Saldo acumulado pendiente</p>
                </div>

                <div className="relative overflow-hidden rounded-card border border-sky-500/30 bg-sauna-surface p-4">
                    <Key className="pointer-events-none absolute -right-2 -bottom-3 size-20 text-sky-500/10" />
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sauna-ink-secondary">
                        <span className="rounded-lg bg-sky-500/15 p-1.5 text-sky-600 dark:text-sky-300">
                            <Key className="size-4" />
                        </span>
                        Llaves / Casilleros
                    </div>
                    <p className="mt-2.5 text-2xl font-black text-sauna-ink cifras">{stats.llavesEnUso}</p>
                    <p className="mt-0.5 text-xs text-sauna-ink-muted">Entregados actualmente</p>
                </div>

                <div
                    onClick={() => setFiltro((f) => (f === 'prolongadas' ? 'todas' : 'prolongadas'))}
                    className="relative cursor-pointer overflow-hidden rounded-card border border-sauna-border bg-sauna-surface p-4 transition-colors hover:border-sauna-green/50"
                >
                    <Clock className="pointer-events-none absolute -right-2 -bottom-3 size-20 text-sauna-ink/5" />
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sauna-ink-secondary">
                        <span
                            className={`rounded-lg p-1.5 ${
                                stats.prolongadas > 0
                                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                                    : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                            }`}
                        >
                            <Clock className="size-4" />
                        </span>
                        Estadías +2 horas
                    </div>
                    <p className="mt-2.5 text-2xl font-black text-sauna-ink cifras">{stats.prolongadas}</p>
                    <p className="mt-0.5 text-xs text-sauna-ink-muted">
                        {stats.prolongadas > 0 ? 'Clic para filtrar estadías largas' : 'Todas dentro de tiempo normal'}
                    </p>
                </div>
            </div>

            {/* Barra de búsqueda, filtros de estado y columnas */}
            <div className="flex flex-col justify-between gap-3 rounded-card border border-sauna-border bg-sauna-surface p-3.5 lg:flex-row lg:items-center">
                <div className="relative min-w-[220px] flex-1 lg:max-w-sm">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-sauna-ink-muted" />
                    <input
                        placeholder="Buscar cliente, llave o código..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="h-10 w-full rounded-[10px] border border-sauna-border-strong bg-sauna-control pr-8 pl-9 text-xs font-semibold text-sauna-ink outline-none transition-colors placeholder:font-normal placeholder:text-sauna-ink-muted focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/25"
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            aria-label="Limpiar búsqueda"
                            onClick={() => setSearchTerm('')}
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-sauna-ink-muted hover:text-sauna-ink"
                        >
                            <X className="size-3.5" />
                        </button>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {(
                            [
                                ['todas', 'Todas'],
                                ['pendientes', 'Por cobrar'],
                                ['saldadas', 'Saldadas'],
                                ['prolongadas', '+2 horas'],
                            ] as const
                        ).map(([id, label]) => (
                            <button
                                key={id}
                                type="button"
                                onClick={() => setFiltro(id)}
                                className={`min-h-9 cursor-pointer rounded-[10px] border px-3 py-1.5 text-xs font-bold transition-colors ${
                                    filtro === id
                                        ? 'border-emerald-500 bg-emerald-600 text-white shadow-2xs'
                                        : 'border-sauna-border bg-sauna-control text-sauna-ink-secondary hover:bg-sauna-action-neutral hover:text-sauna-ink'
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <div
                        role="radiogroup"
                        aria-label="Columnas de cuentas"
                        className="hidden items-center gap-1 rounded-[10px] border border-sauna-border bg-sauna-control p-1 lg:flex"
                    >
                        <span className="px-2 text-[11px] font-bold uppercase text-sauna-ink-muted">Columnas:</span>
                        {OPCIONES_COLUMNAS.map((n) => (
                            <button
                                key={n}
                                type="button"
                                role="radio"
                                aria-checked={columnas === n}
                                onClick={() => elegirColumnas(n)}
                                className={`size-7 cursor-pointer rounded-md text-xs font-black transition-colors ${
                                    columnas === n
                                        ? 'bg-emerald-600 text-white shadow-2xs'
                                        : 'text-sauna-ink-secondary hover:bg-sauna-surface'
                                }`}
                                title={`Ver en ${n} columnas`}
                            >
                                {n}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Listado de Cuentas */}
            {isLoading ? (
                <div className="flex h-80 flex-col items-center justify-center gap-3">
                    <Spinner size="lg" />
                    <p className="text-xs font-semibold text-sauna-ink-secondary">Cargando cuentas activas…</p>
                </div>
            ) : filteredActivos.length === 0 ? (
                <div className="space-y-3 rounded-card border border-dashed border-sauna-border bg-sauna-surface/60 py-16 text-center">
                    <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-sauna-control text-sauna-ink-muted">
                        <Users className="size-7" />
                    </div>
                    <p className="text-base font-bold text-sauna-ink">
                        {searchTerm || filtro !== 'todas'
                            ? 'Ninguna cuenta coincide con el filtro actual'
                            : 'No hay cuentas abiertas en este momento'}
                    </p>
                    <p className="mx-auto max-w-sm text-xs text-sauna-ink-secondary">
                        {searchTerm || filtro !== 'todas'
                            ? 'Prueba otro término o vuelve al filtro Todas.'
                            : 'Registra el ingreso de un cliente para abrir su cuenta y asignarle casillero.'}
                    </p>
                    {!searchTerm && filtro === 'todas' && (
                        <div className="pt-2">
                            <Button icon={<Plus className="size-4" />} onClick={() => navigate('/ingresos/nuevo')}>
                                Abrir Nuevo Ingreso
                            </Button>
                        </div>
                    )}
                </div>
            ) : (
                <div
                    style={{ '--columnas': columnas } as React.CSSProperties}
                    className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:[grid-template-columns:repeat(var(--columnas),minmax(0,1fr))]"
                >
                    <AnimatePresence mode="popLayout">
                        {filteredActivos.map((item: Cuenta, idx: number) => (
                            <CuentaCard key={item.id} {...propsDeCard(item, idx)} />
                        ))}
                    </AnimatePresence>
                </div>
            )}

            {/* Modales Vinculados */}
            {selectedIngreso && (
                <ConsumoModal
                    ingresoId={selectedIngreso}
                    onClose={() => {
                        setSelectedIngreso(null);
                        refetch();
                    }}
                />
            )}

            {selectedCheckout && <CheckoutModal ingreso={selectedCheckout} onClose={() => setSelectedCheckout(null)} />}

            {selectedAddPersonas && (
                <AddPersonasModal
                    isOpen={true}
                    onClose={() => setSelectedAddPersonas(null)}
                    ingresoId={selectedAddPersonas.id}
                    currentData={selectedAddPersonas}
                    onSuccess={() => setSelectedAddPersonas(null)}
                />
            )}

            {selectedDetalle && (
                <DetalleIngresoModal
                    ingresoId={selectedDetalle}
                    isOpen={true}
                    onClose={() => setSelectedDetalle(null)}
                />
            )}

            {extendingTimer && (
                <ExtenderTiempoModal
                    consumoId={extendingTimer.consumo_id}
                    servicioNombre={extendingTimer.producto_nombre}
                    onClose={() => setExtendingTimer(null)}
                />
            )}

            {selectedEditarCliente && (
                <EditarClienteModal
                    isOpen={true}
                    onClose={() => setSelectedEditarCliente(null)}
                    ingreso={selectedEditarCliente}
                    onSuccess={() => {
                        refetch();
                        queryClient.invalidateQueries({ queryKey: ['activos'] });
                    }}
                />
            )}
        </div>
    );
}
