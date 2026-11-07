// frontend/src/pages/ActiveAccountsPage.tsx
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
} from 'lucide-react';
import { Button, Input, Spinner } from '../components/ui';
import { ConsumoModal } from '../components/cuentas/ConsumoModal';
import { CheckoutModal } from '../components/cuentas/CheckoutModal';
import api from '../api/axios.config';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ServicioTimer } from '../components/timers/ServicioTimer';
import { ExtenderTiempoModal } from '../components/timers/ExtenderTiempoModal';
import { AddPersonasModal } from '../components/ingresos/AddPersonasModal';
import { DetalleIngresoModal } from '../components/ingresos/DetalleIngresoModal';
import { useAuthStore } from '../store/useAuthStore';
import { useEsAdmin } from '../hooks/useEsAdmin';
import { useConfirmacion } from '../components/ui';

/** Margen con el que el backend da una cuenta por saldada (ver `getActivos`). */
const MARGEN_SALDADO = 1.0;

type Resumen = { total: number; pagado: number; saldo: number; saldado: boolean };

/**
 * Saldo real de una cuenta.
 *
 * `total_pagado_calculado` lo calcula el endpoint como
 * `COALESCE(monto_pagado_inicio, 0)`, así que un adelanto PARCIAL llega aquí con
 * su importe exacto.
 *
 * Antes esta función subía `pagado` hasta cubrir `subtotal_acceso` cuando
 * `pagado_inicio` valía 1, para tapar registros viejos con el monto en cero. Ese
 * parche hacía indistinguible un adelanto parcial de un pago completo: quien
 * adelantaba S/20 de S/38 aparecía como saldado. Los datos se corrigieron de una
 * vez con `api/tools/backfill_monto_pagado_inicio.php` y el parche se retiró.
 */
const resumenDe = (item: any): Resumen => {
    const total = parseFloat(item.total || 0) || 0;
    const pagado = parseFloat(item.total_pagado_calculado ?? item.monto_pagado_inicio ?? 0) || 0;
    const saldo = Math.max(0, total - pagado);
    return { total, pagado, saldo, saldado: saldo < MARGEN_SALDADO };
};

/** "1h 05m" desde la hora de ingreso. */
const transcurrido = (desde: string): string => {
    const ms = Date.now() - new Date(desde).getTime();
    if (!Number.isFinite(ms) || ms < 0) return '0m';
    const h = Math.floor(ms / 3_600_000);
    const m = Math.floor((ms % 3_600_000) / 60_000);
    return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
};

/**
 * Semáforo de tiempo de estadía en sauna:
 * - < 2h: neutro / verde suave
 * - 2h a 3h: advertencia (amarillo/ámbar)
 * - > 3h: alerta de estadía prolongada (ámbar/rojo)
 */
const getEstadiaSemaforo = (fechaIngreso: string) => {
    const ms = Date.now() - new Date(fechaIngreso).getTime();
    if (!Number.isFinite(ms) || ms < 0) {
        return {
            tiempo: '0m',
            estilo: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            iconoColor: 'text-emerald-600',
            textoColor: 'text-gray-900 dark:text-white',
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
            estilo: 'bg-rose-50 text-rose-600 border-rose-200 font-bold',
            iconoColor: 'text-rose-500',
            textoColor: 'text-rose-600 dark:text-rose-400 font-black',
            alerta: true,
            tooltip: 'Estadía prolongada (+3h)',
        };
    }
    if (h >= 2) {
        return {
            tiempo,
            estilo: 'bg-amber-50 text-amber-700 border-amber-200 font-bold',
            iconoColor: 'text-amber-500',
            textoColor: 'text-amber-700 dark:text-amber-400 font-black',
            alerta: false,
            tooltip: 'Estadía mayor a 2h',
        };
    }
    return {
        tiempo,
        estilo: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        iconoColor: 'text-emerald-600',
        textoColor: 'text-gray-900 dark:text-white',
        alerta: false,
        tooltip: 'Tiempo transcurrido (< 2h)',
    };
};

/**
 * La cuenta recién abierta va primero.
 *
 * El endpoint ya las devuelve en este orden, pero la lista se repinta con datos
 * de tres sitios —consulta, precarga del menú e invalidaciones tras cobrar o
 * anotar consumo—, y aquí queda fijado para que el orden no dependa de cuál de
 * ellos llegó último. `Date.parse` sobre el `DATETIME` de MySQL puede no
 * resolver en todos los navegadores: cuando no resuelve, manda el `id`, que es
 * creciente y sirve igual de desempate entre dos cuentas del mismo segundo.
 */
const masRecientePrimero = (a: any, b: any): number => {
    const ta = Date.parse(a.fecha_ingreso);
    const tb = Date.parse(b.fecha_ingreso);
    if (Number.isFinite(ta) && Number.isFinite(tb) && ta !== tb) return tb - ta;
    return Number(b.id) - Number(a.id);
};

function AccountTimers({ ingresoId, onExtend }: { ingresoId: number, onExtend: (timer: any) => void }) {
    const { data: timers, isLoading } = useQuery({
        queryKey: ['timers', ingresoId],
        queryFn: async () => {
            const res = await api.get(`/ingresos/timers?ingreso_id=${ingresoId}`);
            return res.data.data;
        },
        refetchInterval: 5000,
    });

    if (isLoading || !timers || timers.length === 0) return null;

    return (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-sauna-border">
            {timers.map((timer: any) => (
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

/**
 * Card de una cuenta abierta adaptado con el diseño visual y animaciones de sauna_panamericana:
 * - Card con esquinas suaves (rounded-[2.5rem]), borde esmeralda reactivo y sombra profunda con hover dinámico.
 * - Squircle verde de llave (w-14 h-14 rounded-2xl) con número de llave prominente y punto animado con animate-ping.
 * - Encabezado limpio con nombre de cliente, código de ingreso, hora de entrada y botones de gestión superiores (Detalle, Personas y Anular).
 * - Bloque de métricas integrado con Tiempo (semáforo de estadía), Balance / Deuda y Total Personas con adelantos.
 * - Timers de servicios activos de cabina/sauna/masaje.
 * - Botones táctiles inferiores de alta respuesta: + CONSUMO y COBRAR / DAR SALIDA con animación active:scale-95.
 */
function CuentaCard({
    item, isCocina, esAdmin, isAnulando, onDetalle, onAnular, onConsumo, onPersonas, onCobrar, onExtenderTimer, index = 0,
}: {
    item: any; isCocina: boolean; esAdmin: boolean; isAnulando: boolean;
    onDetalle: () => void; onAnular: () => void; onConsumo: () => void;
    onPersonas: () => void; onCobrar: () => void; onExtenderTimer: (timer: any) => void;
    index?: number;
}) {
    const { total, pagado, saldo, saldado } = resumenDe(item);
    const estadia = getEstadiaSemaforo(item.fecha_ingreso);
    const llave = item.llaves_entregadas ? String(item.llaves_entregadas) : '';

    return (
        <article
            style={{ animationDelay: `${Math.min(index * 60, 480)}ms` }}
            className="animar-subir group relative flex flex-col gap-4 bg-white dark:bg-neutral-900 p-6 rounded-[2.5rem] border-2 border-emerald-200 hover:border-emerald-400 dark:border-emerald-900/50 dark:hover:border-emerald-600 shadow-xl shadow-emerald-900/5 hover:shadow-2xl hover:shadow-emerald-900/10 transition-all duration-300 hover:-translate-y-1 overflow-hidden"
        >
            {/* Cabecera: Llave con animación ping, Nombre, Metadatos y Botones de Gestión */}
            <div className="flex items-center gap-3.5 relative z-10">
                {/* Squircle verde con número de llave y círculo activo con animate-ping */}
                <div className="relative shrink-0">
                    <div
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center border shadow-xs transition-colors duration-300 p-2 ${
                            llave
                                ? 'bg-emerald-600 text-white border-emerald-500'
                                : 'bg-gray-100 text-gray-400 border-gray-200 dark:bg-neutral-800 dark:text-neutral-400 dark:border-neutral-700'
                        }`}
                        title={llave ? `Llave: ${llave}` : 'Sin llave asignada'}
                    >
                        <span className="text-xl font-black tracking-tighter text-center leading-none tabular-nums">
                            {llave || 'S/L'}
                        </span>
                    </div>
                    {/* Indicador con micro-animación ping viva */}
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-2 border-white dark:border-neutral-900 flex items-center justify-center">
                        <div className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
                    </div>
                </div>

                {/* Nombre del cliente y metadatos */}
                <div className="flex-1 min-w-0">
                    <h4
                        className="text-base font-black text-gray-900 dark:text-white tracking-tight truncate leading-tight"
                        title={item.cliente_nombre || 'Cliente General'}
                    >
                        {item.cliente_nombre || 'Cliente General'}
                    </h4>
                    <div className="flex items-center gap-2 mt-1 text-xs">
                        <span className="text-emerald-600 dark:text-emerald-400 font-black uppercase tracking-widest">
                            {item.estado || 'Activo'}
                        </span>
                        <span className="text-gray-300 dark:text-neutral-600">•</span>
                        <span className="text-gray-500 dark:text-neutral-400 text-sm font-bold tabular-nums">
                            {format(new Date(item.fecha_ingreso), 'HH:mm', { locale: es })}
                        </span>
                        <span className="text-gray-300 dark:text-neutral-600">•</span>
                        <span className="text-gray-400 font-mono text-xs truncate">
                            {item.codigo}
                        </span>
                    </div>
                </div>

                {/* Botones de Gestión en la cabecera (con animación active:scale-90) */}
                <div className="flex items-center gap-1.5 shrink-0">
                    <button
                        type="button"
                        onClick={onDetalle}
                        className="w-8 h-8 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 rounded-xl border border-emerald-200 dark:border-emerald-800/60 transition-all flex items-center justify-center active:scale-90 shadow-2xs"
                        title="Ver detalle del ingreso"
                    >
                        <FileText className="w-4 h-4" />
                    </button>

                    {!isCocina && (
                        <button
                            type="button"
                            onClick={onPersonas}
                            className="w-8 h-8 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 rounded-xl border border-emerald-200 dark:border-emerald-800/60 transition-all flex items-center justify-center active:scale-90 shadow-2xs"
                            title={`Gestionar personas (${item.total_personas})`}
                        >
                            <Users className="w-4 h-4" />
                        </button>
                    )}

                    {esAdmin && (
                        <button
                            type="button"
                            onClick={onAnular}
                            disabled={isAnulando}
                            className="w-8 h-8 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-500 rounded-xl border border-rose-200 dark:border-rose-900/50 transition-all flex items-center justify-center disabled:opacity-40 active:scale-90 shadow-2xs"
                            title="Anular ingreso registrado por error"
                        >
                            {isAnulando ? <Spinner size="sm" /> : <Trash2 className="w-4 h-4" />}
                        </button>
                    )}
                </div>
            </div>

            {/* Panel de Métricas: Tiempo, Balance y Total Personas */}
            <div className="grid grid-cols-2 gap-3 bg-gray-50/90 dark:bg-neutral-800/60 p-4 rounded-2xl border border-gray-100 dark:border-neutral-800/80">
                {/* Tiempo con semáforo */}
                <div className="space-y-1">
                    <p className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-neutral-400">
                        Tiempo
                    </p>
                    <div className="flex items-center gap-1.5" title={estadia.tooltip}>
                        <Clock className={`w-3.5 h-3.5 ${estadia.iconoColor}`} />
                        <span className={`text-base font-black tracking-tight tabular-nums ${estadia.textoColor}`}>
                            {estadia.tiempo}
                        </span>
                        {estadia.alerta && (
                            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" title="Estadía prolongada (+3h)" />
                        )}
                    </div>
                </div>

                {/* Balance / Saldo */}
                <div className="space-y-1">
                    <p className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-neutral-400">
                        Balance
                    </p>
                    <div className="flex items-center gap-1.5">
                        {saldado ? (
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                            <CreditCard className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        )}
                        <span className={`text-base font-black tracking-tight tabular-nums ${saldado ? 'text-emerald-900 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                            {saldado ? 'S/ 0.00' : `S/ ${saldo.toFixed(2)}`}
                        </span>
                    </div>
                </div>

                {/* Total Personas y Desglose de adelanto si existe */}
                <div className="col-span-2 pt-2 border-t border-gray-200/80 dark:border-neutral-700/60 flex flex-wrap items-center justify-between gap-y-1 text-xs">
                    <div className="flex items-center gap-1.5 text-gray-500 dark:text-neutral-400">
                        <Users className="w-3.5 h-3.5" />
                        <span className="text-xs font-black uppercase tracking-wider">Total Personas</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-gray-700 dark:text-neutral-200 tabular-nums">
                            {item.total_personas} {Number(item.total_personas) === 1 ? 'persona' : 'personas'}
                        </span>
                        {pagado > 0 && !saldado && (
                            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200/70">
                                Adelanto: S/ {pagado.toFixed(2)}
                            </span>
                        )}
                        {saldado && (
                            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/70 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/60">
                                Saldado
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Timers de servicios activos */}
            <div className="empty:hidden">
                <AccountTimers ingresoId={item.id} onExtend={onExtenderTimer} />
            </div>

            {/* Acciones principales: Consumo y Cobrar/Dar Salida con animación active:scale-95 */}
            <div className="flex gap-3 pt-1">
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onConsumo();
                    }}
                    className="flex-1 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60 active:scale-95 text-emerald-700 dark:text-emerald-300 h-11 whitespace-nowrap rounded-xl font-black uppercase text-sm tracking-wide border border-emerald-200 dark:border-emerald-800/60 transition-all flex items-center justify-center gap-2 shadow-2xs"
                >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Consumo</span>
                </button>

                {!isCocina && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onCobrar();
                        }}
                        className={`flex-[1.5] h-11 whitespace-nowrap active:scale-95 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 font-black text-sm uppercase tracking-wide ${
                            saldado
                                ? 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white'
                                : 'bg-sauna-gold hover:bg-sauna-gold-hover text-sauna-gold-on border border-sauna-gold-ink'
                        }`}
                    >
                        {saldado ? (
                            <>
                                <CheckCircle className="w-4 h-4 stroke-[2.5]" />
                                <span>DAR SALIDA</span>
                            </>
                        ) : (
                            <>
                                <span>COBRAR S/ {saldo.toFixed(2)}</span>
                                <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                            </>
                        )}
                    </button>
                )}
            </div>
        </article>
    );
}

/** Columnas que se pueden elegir en pantalla ancha (en móvil y tablet manda el ancho). */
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
    const [selectedIngreso, setSelectedIngreso] = useState<number | null>(null);
    const [selectedCheckout, setSelectedCheckout] = useState<any | null>(null);
    const [selectedAddPersonas, setSelectedAddPersonas] = useState<any | null>(null);
    const [selectedDetalle, setSelectedDetalle] = useState<number | null>(null);
    const [extendingTimer, setExtendingTimer] = useState<any | null>(null);
    const [isAnulando, setIsAnulando] = useState<number | null>(null);
    const [columnas, setColumnas] = useState<number>(leerColumnas);
    const { currentRole } = useAuthStore();
    const isCocina = currentRole?.nombre?.toUpperCase() === 'COCINA';
    const esAdmin = useEsAdmin();
    const confirmar = useConfirmacion();

    const { data: activos, isLoading, refetch } = useQuery({
        queryKey: ['activos'],
        queryFn: async () => {
            const res = await api.get('/ingresos/activos');
            return res.data.data;
        },
        refetchInterval: 15000,
    });

    const elegirColumnas = (n: number) => {
        setColumnas(n);
        try { localStorage.setItem(CLAVE_COLUMNAS, String(n)); } catch { /* sin almacenamiento: vale para esta sesión */ }
    };

    const handleAnular = async (id: number) => {
        if (!esAdmin) return;

        const { ok, motivo } = await confirmar({
            titulo: 'Anular esta cuenta',
            descripcion:
                'Se restaura el stock de lo consumido y la cuenta desaparece de cuentas activas. '
                + 'Es para entradas registradas por error, no para clientes que se van.',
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
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error al eliminar ingreso');
        } finally {
            setIsAnulando(null);
        }
    };

    // `filter` ya devuelve un array nuevo: el `sort` no toca la caché de la consulta.
    const filteredActivos = useMemo(() => {
        const term = searchTerm.toLowerCase().trim();
        if (!term) return (activos || []).slice().sort(masRecientePrimero);

        return (activos || []).filter((a: any) =>
            a.cliente_nombre?.toLowerCase().includes(term) ||
            a.codigo?.toLowerCase().includes(term) ||
            String(a.llaves_entregadas || '').toLowerCase().includes(term)
        ).sort(masRecientePrimero);
    }, [activos, searchTerm]);

    /*
     * UNA sola lista. Antes había una segunda pestaña, "Salidas / Devoluciones",
     * con las cuentas en `PENDIENTE_DEVOLUCION`: cobradas pero con la llave o una
     * prenda sin devolver.
     *
     * Estaba SIEMPRE vacía. `getActivos` filtra por `fecha_ingreso >= NOW() - 24h`
     * y en toda la historia de la base hay UN registro en ese estado (de 1.714),
     * de marzo de 2026, muy fuera de la ventana. Encima el camino que lo creaba
     * cobraba dos veces —cuatro clientes pagaron el doble— y se cerró en
     * `BoletasController::processCheckout`.
     *
     * Ese estado ya no se produce, así que no hace falta separar nada: la deuda
     * se lee en cada card.
     */
    const porCobrar = useMemo(
        () => filteredActivos.reduce((sum: number, a: any) => sum + resumenDe(a).saldo, 0),
        [filteredActivos]
    );

    const propsDeCard = (item: any, idx: number) => ({
        item,
        isCocina,
        esAdmin,
        isAnulando: isAnulando === item.id,
        onDetalle: () => setSelectedDetalle(item.id),
        onAnular: () => handleAnular(item.id),
        onConsumo: () => setSelectedIngreso(item.id),
        onPersonas: () => setSelectedAddPersonas(item),
        onCobrar: () => setSelectedCheckout(item),
        onExtenderTimer: (timer: any) => setExtendingTimer(timer),
        index: idx,
    });

    return (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                <div>
                    <h1 className="text-xl font-bold tracking-tight text-sauna-ink sm:text-2xl">
                        Cuentas abiertas
                        {filteredActivos.length > 0 && (
                            <span className="ml-2 text-sauna-ink-muted tabular-nums font-semibold">{filteredActivos.length}</span>
                        )}
                    </h1>
                    <p className="text-sm text-sauna-ink-secondary">
                        Se cobran al salir · <span className="font-semibold text-sauna-ink-secondary tabular-nums">S/ {porCobrar.toFixed(2)}</span> por cobrar
                    </p>
                </div>
                <div className="grid w-full gap-2 sm:grid-cols-[minmax(14rem,1fr)_auto_auto] lg:grid-cols-[minmax(14rem,1fr)_auto_auto_auto] lg:w-auto">
                    <Input
                        placeholder="Buscar por cliente, llave o código..."
                        className="w-full sm:w-72"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <div
                        role="radiogroup"
                        aria-label="Columnas de cuentas"
                        className="hidden items-center gap-1 rounded-control border border-sauna-border bg-sauna-control p-1 lg:flex"
                    >
                        <span className="px-2 text-sm font-semibold text-sauna-ink-muted">Columnas</span>
                        {OPCIONES_COLUMNAS.map((n) => (
                            <button
                                key={n}
                                type="button"
                                role="radio"
                                aria-checked={columnas === n}
                                onClick={() => elegirColumnas(n)}
                                className={`h-8 w-8 rounded-control text-sm font-bold transition-colors cifras ${
                                    columnas === n
                                        ? 'bg-sauna-green-soft text-sauna-brand-strong'
                                        : 'text-sauna-ink-secondary hover:bg-sauna-surface'
                                }`}
                            >
                                {n}
                            </button>
                        ))}
                    </div>
                    <Button
                        variant="secondary"
                        icon={<FileText className="w-5 h-5" />}
                        onClick={() => navigate('/ingresos/historial')}
                        className="w-full sm:w-auto"
                    >
                        Ventas y comprobantes
                    </Button>
                    <Button className="w-full sm:w-auto" icon={<Plus className="w-4 h-4" />} onClick={() => navigate('/ingresos/nuevo')}>
                        Nuevo Ingreso
                    </Button>
                </div>
            </div>

            {isLoading ? (
                <div className="h-96 flex items-center justify-center"><Spinner size="lg" /></div>
            ) : filteredActivos.length === 0 ? (
                <div className="rounded-card border border-dashed border-sauna-border bg-sauna-control/50 py-16 text-center">
                    <p className="text-sauna-ink-secondary font-medium">
                        {searchTerm ? 'Ninguna cuenta coincide con la búsqueda' : 'No hay cuentas abiertas'}
                    </p>
                    <p className="text-sm text-sauna-ink-muted mt-1">
                        {searchTerm ? 'Prueba con otro nombre, número de llave o código.' : 'Abre una desde Nuevo Ingreso.'}
                    </p>
                </div>
            ) : (
                <div
                    style={{ '--columnas': columnas } as React.CSSProperties}
                    className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:[grid-template-columns:repeat(var(--columnas),minmax(0,1fr))]"
                >
                    {filteredActivos.map((item: any, idx: number) => (
                        <CuentaCard key={item.id} {...propsDeCard(item, idx)} />
                    ))}
                </div>
            )}

            {selectedIngreso && (
                <ConsumoModal ingresoId={selectedIngreso} onClose={() => {
                    setSelectedIngreso(null);
                    refetch();
                    queryClient.invalidateQueries({ queryKey: ['timers'] });
                }} />
            )}

            {selectedCheckout && (
                <CheckoutModal ingreso={selectedCheckout} onClose={() => setSelectedCheckout(null)} />
            )}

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
        </div>
    );
}

