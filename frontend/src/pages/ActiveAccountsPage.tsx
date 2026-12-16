import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
    Plus,
    CreditCard,
    Key,
    Users,
    FileText,
    Check,
    CheckCircle,
    Trash2,
    Clock,
    ChevronRight,
    Search,
    Coins,
    Timer,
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
            badgeClass: 'bg-sauna-green-soft text-sauna-green border-sauna-green/25',
            iconoColor: 'text-sauna-green',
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
        badgeClass: 'bg-sauna-green-soft text-sauna-green border-sauna-green/25',
        iconoColor: 'text-sauna-green',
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
    const reducirMovimiento = useReducedMotion();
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
            layout={!reducirMovimiento}
            initial={reducirMovimiento ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={reducirMovimiento ? { duration: 0 } : { duration: 0.22, delay: Math.min(index * 0.04, 0.3) }}
            whileHover={reducirMovimiento ? undefined : { y: -4 }}
            className={`@container group relative flex flex-col justify-between gap-4 p-4 sm:p-5 rounded-3xl border transition-colors duration-200 overflow-hidden shadow-xs hover:shadow-xl ${
                estadia.alerta
                    ? 'bg-sauna-surface border-rose-500/40 hover:border-rose-500 shadow-rose-500/5'
                    : saldado
                    ? 'bg-sauna-surface border-emerald-500/40 hover:border-emerald-500/80 shadow-emerald-500/5'
                    : 'bg-sauna-surface border-sauna-border hover:border-sauna-border-strong hover:bg-sauna-surface/90'
            }`}
        >
            {/* Acento superior sutil si la estadía es prolongada o si está saldado */}
            {estadia.alerta ? (
                <div className="absolute top-0 inset-x-0 h-1.5 bg-sauna-danger" />
            ) : saldado ? (
                <div className="absolute top-0 inset-x-0 h-1.5 bg-sauna-green" />
            ) : null}

            {/* Cabecera: Llave Squircle + Nombre de Cliente + Botones de gestión */}
            <div className="flex flex-wrap items-start gap-3 relative z-10 @max-[13rem]:flex-col">
                {/* Squircle de Llave */}
                <div className="relative shrink-0">
                    <div
                        className={`min-w-13 max-w-20 min-h-13 rounded-2xl flex flex-col items-center justify-center border shadow-xs transition-transform duration-200 group-hover:scale-105 p-1 ${
                            tieneLlave
                                ? 'bg-sauna-brand text-sauna-on-brand border-sauna-brand'
                                : 'bg-sauna-control text-sauna-ink-muted border-sauna-border'
                        }`}
                        title={esNumeracion ? codigosLlave.join(', ') || 'Sin llaves pendientes' : 'Candados entregados: ' + cantidadCandados}
                    >
                        <span className="text-[10px] font-black uppercase tracking-wider opacity-80 leading-none">
                            {esNumeracion ? (codigosLlave.length > 1 ? 'Llaves' : 'Llave') : 'Cand.'}
                        </span>
                        <span className="text-xl font-black tracking-tight leading-tight tabular-nums wrap-anywhere">
                            {esNumeracion ? (codigosLlave.length > 1 ? codigosLlave.length : codigosLlave[0] || '—') : cantidadCandados || '—'}
                        </span>
                    </div>

                    {/* Indicador de cuenta activa con pulso */}
                    <div className="absolute -bottom-1 -right-1 size-4 bg-emerald-500 rounded-full border-2 border-sauna-surface flex items-center justify-center shadow-xs">
                        <div className="size-1.5 bg-white rounded-full motion-safe:animate-ping" />
                    </div>
                </div>

                {/* Nombre y metadatos */}
                <div className="flex-1 min-w-0 pt-0.5 @max-[13rem]:w-full">
                    <div className="flex items-center gap-1.5">
                        <h4
                            className="text-base font-black text-sauna-ink tracking-tight truncate @max-[13rem]:whitespace-normal @max-[13rem]:wrap-anywhere leading-snug group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors"
                            title={item.cliente_nombre || 'Cliente General'}
                        >
                            {item.cliente_nombre || 'Cliente General'}
                        </h4>

                        {!isCocina && (
                            <motion.button
                                type="button"
                                whileTap={reducirMovimiento ? undefined : { scale: 0.88 }}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onEditarCliente();
                                }}
                                className="size-6 text-sauna-ink-muted hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-500/10 rounded-md transition-colors flex items-center justify-center shrink-0"
                                title="Editar nombre del cliente"
                            >
                                <Edit2 className="w-3.5 h-3.5" />
                            </motion.button>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs text-sauna-ink-secondary">
                        <span className="inline-flex items-center gap-1 font-bold text-sauna-brand font-mono text-[11px] bg-sauna-brand-soft wrap-anywhere px-1.5 py-0.2 rounded border border-emerald-500/20">
                            {item.codigo}
                        </span>
                        <span className="text-sauna-ink-muted">•</span>
                        <span className="font-semibold tabular-nums text-sauna-ink">
                            {format(new Date(item.fecha_ingreso), 'HH:mm', { locale: es })}
                        </span>
                        <span className="text-sauna-ink-muted">•</span>
                        <span className="text-[11px] font-medium text-sauna-ink-muted">
                            Entrada
                        </span>
                    </div>
                    {esNumeracion && codigosLlave.length > 1 && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1">
                            {codigosLlave.map((cod: string) => (
                                <span
                                    key={cod}
                                    className="mono inline-flex items-center gap-1 rounded-md border border-sauna-info/30 bg-sauna-info-soft px-1.5 py-0.5 text-[11px] font-bold text-sauna-info"
                                >
                                    <Key className="size-2.5" />
                                    {cod}
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {/* Acciones superiores: Detalle, Personas y Anular */}
                <div className="ml-auto flex items-center gap-1 shrink-0 @max-[16rem]:w-full @max-[16rem]:justify-end @max-[8rem]:flex-wrap">
                    <motion.button
                        type="button"
                        whileTap={reducirMovimiento ? undefined : { scale: 0.88 }}
                        onClick={onDetalle}
                        className="size-8 bg-sauna-control hover:bg-sauna-accent-soft text-sauna-ink-secondary hover:text-sauna-accent rounded-xl border border-sauna-border transition-colors flex items-center justify-center shadow-2xs"
                        title="Ver detalle del ingreso"
                    >
                        <FileText className="w-4 h-4" />
                    </motion.button>

                    {!isCocina && (
                        <motion.button
                            type="button"
                            whileTap={reducirMovimiento ? undefined : { scale: 0.88 }}
                            onClick={onPersonas}
                            className="size-8 bg-sauna-control hover:bg-emerald-500/15 text-sauna-ink-secondary hover:text-emerald-600 rounded-xl border border-sauna-border transition-colors flex items-center justify-center shadow-2xs"
                            title={`Gestionar personas (${item.total_personas})`}
                        >
                            <Users className="w-4 h-4" />
                        </motion.button>
                    )}

                    {esAdmin && (
                        <motion.button
                            type="button"
                            whileTap={reducirMovimiento ? undefined : { scale: 0.88 }}
                            onClick={onAnular}
                            disabled={isAnulando}
                            className="size-8 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 rounded-xl border border-rose-500/25 transition-colors flex items-center justify-center disabled:opacity-40 shadow-2xs"
                            title="Anular ingreso registrado por error"
                        >
                            {isAnulando ? <Spinner size="sm" /> : <Trash2 className="w-4 h-4" />}
                        </motion.button>
                    )}
                </div>
            </div>

            {/* Panel de Métricas: Tiempo + Balance + Personas */}
            <div className="grid grid-cols-2 @max-[14rem]:grid-cols-1 gap-2.5 bg-sauna-control/60 p-3 @min-[17rem]:p-3.5 rounded-2xl border border-sauna-border/80">
                {/* Tiempo Transcurrido */}
                <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-wider text-sauna-ink-secondary flex items-center gap-1">
                        <Clock className="w-3 h-3 text-sauna-ink-muted" /> Tiempo
                    </p>
                    <div className="flex items-center gap-1.5" title={estadia.tooltip}>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs border ${estadia.badgeClass}`}>
                            <Clock className={`w-3.5 h-3.5 ${estadia.iconoColor}`} />
                            <span className="tabular-nums font-bold">{estadia.tiempo}</span>
                        </span>
                        {estadia.alerta && (
                            <span className="size-2 rounded-full bg-rose-500 motion-safe:animate-ping" title="Estadía prolongada" />
                        )}
                    </div>
                </div>

                {/* Balance / Estado de Cobro */}
                <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-wider text-sauna-ink-secondary flex items-center gap-1">
                        <CreditCard className="w-3 h-3 text-sauna-ink-muted" /> Balance
                    </p>
                    <div className="flex items-center gap-1.5">
                        {saldado ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                                <Check className="w-3.5 h-3.5" /> Saldado
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-sm font-black bg-sauna-danger-soft text-sauna-danger-strong border border-sauna-danger/30 wrap-anywhere tabular-nums">
                                S/ {saldo.toFixed(2)}
                            </span>
                        )}
                    </div>
                </div>

                {/* Total Personas & Adelantos si los hay */}
                <div className="col-span-full pt-2 border-t border-sauna-border/70 flex flex-wrap items-center justify-between gap-1 text-xs">
                    <div className="flex items-center gap-1.5 text-sauna-ink-secondary">
                        <Users className="w-3.5 h-3.5 text-sauna-ink-muted" />
                        <span className="font-bold text-sauna-ink tabular-nums">
                            {item.total_personas} {Number(item.total_personas) === 1 ? 'persona' : 'personas'}
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        {pagado > 0 && !saldado && (
                            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 tabular-nums">
                                Adelanto: S/ {pagado.toFixed(2)}
                            </span>
                        )}
                        <span className="text-[11px] text-sauna-ink-secondary tabular-nums">
                            Total: S/ {total.toFixed(2)}
                        </span>
                    </div>
                </div>
            </div>

            {/* Timers de servicios activos */}
            <div className="empty:hidden">
                <AccountTimers ingresoId={item.id} onExtend={onExtenderTimer} />
            </div>

            {/* Botones de acción principales: Consumo + Cobrar/Dar Salida */}
            <div className="flex gap-2.5 pt-1 @max-[16rem]:flex-col">
                <motion.button
                    type="button"
                    whileHover={reducirMovimiento ? undefined : { scale: 1.02 }}
                    whileTap={reducirMovimiento ? undefined : { scale: 0.95 }}
                    onClick={(e) => {
                        e.stopPropagation();
                        onConsumo();
                    }}
                    className="flex-1 min-h-11 px-2 rounded-xl border border-sauna-border bg-sauna-surface hover:border-sauna-accent hover:bg-sauna-accent-soft text-sauna-accent font-black uppercase text-xs tracking-wide transition-colors flex items-center justify-center gap-2 shadow-2xs"
                >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Consumo</span>
                </motion.button>

                {!isCocina && (
                    <motion.button
                        type="button"
                        whileHover={reducirMovimiento ? undefined : { scale: 1.02 }}
                        whileTap={reducirMovimiento ? undefined : { scale: 0.95 }}
                        onClick={(e) => {
                            e.stopPropagation();
                            onCobrar();
                        }}
                        className={`flex-[1.4] min-h-11 px-2 rounded-xl font-black text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-2 shadow-xs ${
                            saldado
                                ? 'bg-sauna-brand text-sauna-on-brand hover:bg-sauna-brand-hover'
                                : 'bg-sauna-gold text-sauna-gold-on hover:bg-sauna-gold-hover'
                        }`}
                    >
                        {saldado ? (
                            <>
                                <CheckCircle className="w-4 h-4 stroke-[2.5]" />
                                <span>Dar Salida</span>
                            </>
                        ) : (
                            <>
                                <span className="wrap-anywhere">Cobrar <span className="inline-block">S/ {saldo.toFixed(2)}</span></span>
                                <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                            </>
                        )}
                    </motion.button>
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
            <div className="indicadores-modulo grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                <div data-acento="lavanda" className="relative overflow-hidden rounded-card border border-sauna-green bg-sauna-green p-4 text-sauna-on-accent">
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

                <div data-acento="dorado" className="relative overflow-hidden rounded-card border border-amber-500/30 bg-sauna-surface p-4">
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

                <div data-acento="azul" className="relative overflow-hidden rounded-card border border-sky-500/30 bg-sauna-surface p-4">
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

                <div data-acento="turquesa"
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
