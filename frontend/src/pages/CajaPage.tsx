// frontend/src/pages/CajaPage.tsx
import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    DollarSign,

    Receipt,
    TrendingUp,
    Lock,
    Unlock,
    History,
    Plus,

    ArrowUpRight,
    ArrowDownLeft,
    Minus,
    Trash2,
    Coins,
    Wallet,
    QrCode,
    Clock,
    User,
    CheckCircle2,

} from 'lucide-react';
import { Spinner, Button } from '../components/ui';
import api from '../api/axios.config';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import toast from 'react-hot-toast';
import { useEsAdmin } from '../hooks/useEsAdmin';

// Modales
import { AperturaCajaModal } from '../components/caja/AperturaCajaModal';
import { CierreCajaModal } from '../components/caja/CierreCajaModal';
import { RegistroMovimientoModal } from '../components/caja/RegistroMovimientoModal';
import { HistorialCajaModal } from '../components/caja/HistorialCajaModal';
import { useConfirmacion } from '../components/ui';

export default function CajaPage() {
    const queryClient = useQueryClient();
    const isAdmin = useEsAdmin();
    const confirmar = useConfirmacion();

    const [isAperturaOpen, setIsAperturaOpen] = useState(false);
    const [isCierreOpen, setIsCierreOpen] = useState(false);
    const [movimientoType, setMovimientoType] = useState<'INGRESO' | 'EGRESO' | null>(null);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [isAnulando, setIsAnulando] = useState<number | null>(null);
    const [filtroTipo, setFiltroTipo] = useState<'TODOS' | 'INGRESO' | 'EGRESO'>('TODOS');

    // 1. Obtener Sesión Actual
    const { data: sesionActual, isLoading: isLoadingSesion } = useQuery({
        queryKey: ['caja-sesion'],
        queryFn: async () => {
            const res = await api.get('/caja/sesion-actual');
            return res.data.data;
        },
    });

    // 2. Obtener Movimientos de la sesión (o del día si no hay sesión)
    const { data: movimientos, isLoading: isLoadingMovs } = useQuery({
        queryKey: ['caja-movimientos'],
        queryFn: async () => {
            const res = await api.get('/caja/movimientos');
            return res.data.data;
        },
        refetchInterval: 30000,
    });

    const isCajaAbierta = !!sesionActual;

    const totalIngresos =
        sesionActual?.resumen?.ingresos ||
        movimientos?.reduce(
            (sum: number, m: { tipo_flujo: string; total: number; monto: number }) =>
                sum +
                (m.tipo_flujo === 'INGRESO' || !m.tipo_flujo
                    ? parseFloat(String(m.total || m.monto || 0))
                    : 0),
            0
        ) ||
        0;

    const montoInicial = parseFloat(String(sesionActual?.monto_inicial || '0'));
    const totalEgresos =
        sesionActual?.resumen?.egresos ||
        movimientos?.reduce(
            (sum: number, m: { tipo_flujo: string; monto: number }) =>
                sum + (m.tipo_flujo === 'EGRESO' ? parseFloat(String(m.monto || 0)) : 0),
            0
        ) ||
        0;

    const netoEfectivo =
        sesionActual?.resumen?.neto_efectivo !== undefined
            ? sesionActual.resumen.neto_efectivo
            : montoInicial + totalIngresos - totalEgresos;

    const handleSuccess = () => {
        queryClient.invalidateQueries({ queryKey: ['caja-sesion'] });
        queryClient.invalidateQueries({ queryKey: ['caja-movimientos'] });
    };

    const handleAnular = async (ingresoId: number) => {
        if (!isAdmin) return;

        const { ok, motivo } = await confirmar({
            titulo: 'Anular este movimiento',
            descripcion:
                'Se restaura el stock, se descuenta el importe del total de caja y la boleta queda anulada.',
            tono: 'peligro',
            textoConfirmar: 'Anular movimiento',
            motivo: 'obligatorio',
        });
        if (!ok) return;

        setIsAnulando(ingresoId);
        try {
            await api.post('/ingresos/anular', { id: ingresoId, motivo });
            toast.success('Registro anulado correctamente');
            handleSuccess();
        } catch (cause) {
            const error = cause as import('axios').AxiosError<{error?: {message?: string}; message?: string}>;
            toast.error(error.response?.data?.message || 'Error al anular');
        } finally {
            setIsAnulando(null);
        }
    };

    const movimientosFiltrados = useMemo(() => {
        if (!movimientos) return [];
        if (filtroTipo === 'TODOS') return movimientos;
        return movimientos.filter((m: { tipo_flujo: string }) => m.tipo_flujo === filtroTipo);
    }, [movimientos, filtroTipo]);

    if (isLoadingSesion) {
        return (
            <div className="h-[60vh] flex flex-col items-center justify-center gap-3">
                <Spinner size="lg" />
                <p className="text-xs font-semibold text-sauna-ink-secondary">Cargando estado de caja...</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-20">
            {/* Header con Estado de Caja & Acciones Principales */}
            <div className="flex flex-col justify-between gap-4 rounded-3xl bg-sauna-surface border border-sauna-border p-5 shadow-xs sm:flex-row sm:items-center">
                <div className="flex items-center gap-3.5">
                    <div
                        className={`size-12 rounded-2xl flex items-center justify-center text-white shadow-md transition-all ${
                            isCajaAbierta
                                ? 'bg-gradient-to-br from-emerald-600 to-teal-700 shadow-emerald-600/25'
                                : 'bg-gradient-to-br from-amber-500 to-amber-700 shadow-amber-600/25'
                        }`}
                    >
                        {isCajaAbierta ? <Unlock className="size-6" /> : <Lock className="size-6" />}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-xl sm:text-2xl font-black text-sauna-ink tracking-tight">
                                Control de Caja
                            </h1>
                            <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-black border ${
                                    isCajaAbierta
                                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                        : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
                                }`}
                            >
                                <span
                                    className={`size-1.5 rounded-full ${
                                        isCajaAbierta ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                                    }`}
                                />
                                {isCajaAbierta ? 'Turno Activo' : 'Caja Cerrada'}
                            </span>
                        </div>
                        <p className="text-xs text-sauna-ink-secondary mt-0.5 flex flex-wrap items-center gap-2">
                            <span>Arqueo y movimientos en tiempo real</span>
                            {isCajaAbierta && (sesionActual.fecha_apertura || sesionActual.created_at) && (
                                <>
                                    <span className="text-sauna-ink-muted">•</span>
                                    <span className="font-semibold text-sauna-ink flex items-center gap-1">
                                        <Clock className="size-3 text-sauna-accent" />
                                        Iniciado{' '}
                                        {format(
                                            new Date(sesionActual.fecha_apertura || sesionActual.created_at),
                                            'HH:mm'
                                        )}
                                    </span>
                                </>
                            )}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.95 }}>
                        <Button
                            variant="accent"
                            size="md"
                            className="gap-2 rounded-xl shadow-2xs"
                            onClick={() => setIsHistoryOpen(true)}
                        >
                            <History className="w-4 h-4" />
                            Historial
                        </Button>
                    </motion.div>

                    {isCajaAbierta ? (
                        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.95 }}>
                            <Button
                                variant="danger"
                                size="md"
                                className="gap-2 rounded-xl cerrar-turno !bg-red-500 hover:!bg-red-400 !text-white shadow-md shadow-red-500/25"
                                onClick={() => setIsCierreOpen(true)}
                            >
                                <Lock className="w-4 h-4" />
                                Cerrar Turno
                            </Button>
                        </motion.div>
                    ) : (
                        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.95 }}>
                            <Button
                                size="md"
                                className="gap-2 rounded-xl accion-principal bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white shadow-md shadow-emerald-700/20"
                                onClick={() => setIsAperturaOpen(true)}
                            >
                                <Unlock className="w-4 h-4" />
                                Abrir Caja
                            </Button>
                        </motion.div>
                    )}
                </div>
            </div>

            {/* Aviso si la caja está cerrada */}
            {!isCajaAbierta && (
                <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col gap-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 sm:flex-row sm:items-center shadow-xs"
                >
                    <Lock className="size-5 shrink-0 text-amber-600" />
                    <div className="min-w-0 flex-1">
                        <h2 className="text-sm font-black text-amber-900 dark:text-amber-200">
                            La caja del turno no está abierta
                        </h2>
                        <p className="text-xs text-amber-800 dark:text-amber-300">
                            Abre una sesión para registrar ingresos manuales, gastos menores y permitir el cobro en efectivo.
                        </p>
                    </div>
                    <Button
                        size="sm"
                        className="sm:ml-auto bg-amber-600 hover:bg-amber-700 text-white font-black"
                        onClick={() => setIsAperturaOpen(true)}
                    >
                        Abrir Ahora
                    </Button>
                </motion.div>
            )}

            {/* Indicadores Principales del Turno */}
            <div className="indicadores-modulo grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Indicadores del turno">
                {/* 1. Monto Inicial */}
                <motion.div data-acento="azul"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -3 }}
                    className="group relative overflow-hidden rounded-3xl border border-sauna-border bg-sauna-surface p-5 text-sauna-ink transition-all duration-200 shadow-xs hover:shadow-lg"
                >
                    <Coins className="pointer-events-none absolute -bottom-3 -right-3 size-24 opacity-5 transition-all duration-300 group-hover:scale-110 group-hover:opacity-10 text-sauna-ink" />
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-sauna-ink-secondary">
                        <span className="size-8 rounded-xl bg-sauna-control border border-sauna-border flex items-center justify-center text-sauna-ink">
                            <Coins className="size-4" />
                        </span>
                        <span>Monto Inicial</span>
                    </div>
                    <p className="relative mt-3 text-3xl font-black text-sauna-ink tabular-nums tracking-tight">
                        S/ {isCajaAbierta ? parseFloat(String(sesionActual.monto_inicial)).toFixed(2) : '0.00'}
                    </p>
                    <p className="relative mt-1 text-xs text-sauna-ink-muted">Fondo asignado de apertura</p>
                </motion.div>

                {/* 2. Ingresos del Turno */}
                <motion.div data-acento="turquesa"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.04 }}
                    whileHover={{ y: -3 }}
                    className="group relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-sauna-surface p-5 text-sauna-ink transition-all duration-200 shadow-xs hover:shadow-lg"
                >
                    <TrendingUp className="pointer-events-none absolute -bottom-3 -right-3 size-24 opacity-5 transition-all duration-300 group-hover:scale-110 group-hover:opacity-10 text-emerald-600" />
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                            <span className="size-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600">
                                <TrendingUp className="size-4" />
                            </span>
                            <span>Ingresos</span>
                        </div>
                        <motion.button
                            type="button"
                            whileTap={{ scale: 0.88 }}
                            onClick={() => setMovimientoType('INGRESO')}
                            disabled={!isCajaAbierta}
                            className={`h-7 px-2.5 rounded-lg text-xs font-black transition-colors flex items-center gap-1 ${
                                isCajaAbierta
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                                    : 'bg-sauna-control text-sauna-ink-muted cursor-not-allowed'
                            }`}
                        >
                            <Plus className="size-3 stroke-[3]" /> Ingreso
                        </motion.button>
                    </div>
                    <p className="relative mt-3 text-3xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums tracking-tight">
                        S/ {totalIngresos.toFixed(2)}
                    </p>
                    <p className="relative mt-1 text-xs text-sauna-ink-muted">Ventas y entradas manuales</p>
                </motion.div>

                {/* 3. Egresos del Turno */}
                <motion.div data-acento="rojo"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 }}
                    whileHover={{ y: -3 }}
                    className="group relative overflow-hidden rounded-3xl border border-rose-500/30 bg-sauna-surface p-5 text-sauna-ink transition-all duration-200 shadow-xs hover:shadow-lg"
                >
                    <ArrowDownLeft className="pointer-events-none absolute -bottom-3 -right-3 size-24 opacity-5 transition-all duration-300 group-hover:scale-110 group-hover:opacity-10 text-rose-600" />
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-rose-800 dark:text-rose-300">
                            <span className="size-8 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-600">
                                <ArrowDownLeft className="size-4" />
                            </span>
                            <span>Egresos</span>
                        </div>
                        <motion.button
                            type="button"
                            whileTap={{ scale: 0.88 }}
                            onClick={() => setMovimientoType('EGRESO')}
                            disabled={!isCajaAbierta}
                            className={`h-7 px-2.5 rounded-lg text-xs font-black transition-colors flex items-center gap-1 ${
                                isCajaAbierta
                                    ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-2xs'
                                    : 'bg-sauna-control text-sauna-ink-muted cursor-not-allowed'
                            }`}
                        >
                            <Minus className="size-3 stroke-[3]" /> Gasto
                        </motion.button>
                    </div>
                    <p className="relative mt-3 text-3xl font-black text-rose-600 dark:text-rose-400 tabular-nums tracking-tight">
                        − S/ {totalEgresos.toFixed(2)}
                    </p>
                    <p className="relative mt-1 text-xs text-sauna-ink-muted">Gastos y pagos de caja chica</p>
                </motion.div>

                {/* 4. Efectivo Físico Esperado (Hero Card) */}
                <motion.div data-acento="dorado"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.12 }}
                    whileHover={{ y: -3 }}
                    className={`group relative overflow-hidden rounded-3xl p-5 transition-all duration-200 shadow-md ${
                        isCajaAbierta
                            ? 'bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 text-white shadow-emerald-700/25'
                            : 'border border-sauna-border bg-sauna-surface text-sauna-ink'
                    }`}
                >
                    <Wallet
                        className={`pointer-events-none absolute -bottom-3 -right-3 size-24 transition-all duration-300 group-hover:scale-110 ${
                            isCajaAbierta ? 'text-white opacity-15' : 'text-sauna-ink opacity-5'
                        }`}
                    />
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider">
                        <span
                            className={`size-8 rounded-xl flex items-center justify-center ${
                                isCajaAbierta ? 'bg-white/20 text-white' : 'bg-sauna-control text-sauna-ink'
                            }`}
                        >
                            <Wallet className="size-4" />
                        </span>
                        <span className={isCajaAbierta ? 'text-emerald-100' : 'text-sauna-ink-secondary'}>
                            Efectivo Esperado
                        </span>
                    </div>
                    <p className="relative mt-3 text-3xl font-black tabular-nums tracking-tight">
                        S/ {isCajaAbierta ? netoEfectivo.toFixed(2) : '0.00'}
                    </p>
                    <p
                        className={`relative mt-1 text-xs ${
                            isCajaAbierta ? 'text-emerald-100/80' : 'text-sauna-ink-muted'
                        }`}
                    >
                        Total físico a rendir en gaveta
                    </p>
                </motion.div>
            </div>

            {/* Contenido Principal: Movimientos y Sidebar de Desglose */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3 items-start">
                {/* Movimientos del Turno (2 columnas en XL) */}
                <div className="xl:col-span-2 rounded-3xl border border-sauna-border bg-sauna-surface p-5 shadow-xs space-y-4">
                    {/* Barra de cabecera con filtros */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sauna-border pb-3">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-black text-sauna-ink tracking-tight">
                                Movimientos del Turno
                            </h2>
                            <span className="px-2 py-0.5 rounded-full text-xs font-black bg-sauna-control text-sauna-ink border border-sauna-border tabular-nums">
                                {movimientosFiltrados.length}
                            </span>
                        </div>

                        {/* Filtros rápidos: Todos, Ingresos, Egresos */}
                        <div className="flex items-center gap-1 bg-sauna-control p-1 rounded-xl border border-sauna-border">
                            {(['TODOS', 'INGRESO', 'EGRESO'] as const).map((tipo) => (
                                <button
                                    key={tipo}
                                    type="button"
                                    onClick={() => setFiltroTipo(tipo)}
                                    className={`px-3 py-1 rounded-lg text-xs font-black transition-all ${
                                        filtroTipo === tipo
                                            ? 'bg-sauna-surface text-sauna-ink shadow-xs border border-sauna-border'
                                            : 'text-sauna-ink-secondary hover:text-sauna-ink'
                                    }`}
                                >
                                    {tipo === 'TODOS' ? 'Todos' : tipo === 'INGRESO' ? 'Entradas' : 'Salidas'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {isLoadingMovs ? (
                        <div className="h-64 flex flex-col items-center justify-center gap-2">
                            <Spinner size="lg" />
                            <p className="text-xs text-sauna-ink-secondary">Cargando movimientos...</p>
                        </div>
                    ) : movimientosFiltrados.length > 0 ? (
                        <div className="divide-y divide-sauna-border/70">
                            <AnimatePresence mode="popLayout">
                                {movimientosFiltrados.map((mov: { tipo_flujo: string; monto: number; total: number; id: number; codigo: string; fecha_hora: string; created_at: string; tipo_movimiento: string; descripcion: string; cliente_nombre: string; concepto: string; atendido_por: string; monto_efectivo: number; monto_yape: number; ingreso_id: number }, idx: number) => {
                                    const esEgreso = mov.tipo_flujo === 'EGRESO';
                                    const monto = parseFloat(String(mov.monto || mov.total || 0));

                                    return (
                                        <motion.div
                                            key={mov.id || mov.codigo || idx}
                                            layout
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: 0.95 }}
                                            className="group flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center hover:bg-sauna-control/40 px-2.5 rounded-2xl transition-colors"
                                        >
                                            <div className="flex items-start gap-3 min-w-0 flex-1">
                                                <div
                                                    className={`size-10 rounded-xl flex items-center justify-center shrink-0 border ${
                                                        esEgreso
                                                            ? 'bg-rose-500/15 border-rose-500/30 text-rose-600'
                                                            : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600'
                                                    }`}
                                                >
                                                    {esEgreso ? (
                                                        <ArrowDownLeft className="size-5" />
                                                    ) : (
                                                        <ArrowUpRight className="size-5" />
                                                    )}
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-sauna-control text-sauna-ink border border-sauna-border">
                                                            {mov.codigo || `EGR-${mov.id}`}
                                                        </span>
                                                        <span className="text-xs font-semibold text-sauna-ink-muted">
                                                            {(() => {
                                                                try {
                                                                    return format(
                                                                        new Date(mov.fecha_hora || mov.created_at),
                                                                        'HH:mm',
                                                                        { locale: es }
                                                                    );
                                                                } catch {
                                                                    return '--:--';
                                                                }
                                                            })()}
                                                        </span>
                                                        {mov.tipo_movimiento && mov.tipo_movimiento !== 'VENTA' && (
                                                            <span
                                                                className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.2 rounded-full border ${
                                                                    mov.tipo_movimiento === 'INGRESO'
                                                                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                                                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                                                                }`}
                                                            >
                                                                {mov.tipo_movimiento}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <p className="mt-1 text-sm font-bold text-sauna-ink truncate">
                                                        {mov.descripcion || mov.cliente_nombre || mov.concepto || 'Movimiento de caja'}
                                                    </p>

                                                    {mov.atendido_por && (
                                                        <span className="text-[11px] text-sauna-ink-secondary flex items-center gap-1 mt-0.5">
                                                            <User className="size-3 text-sauna-ink-muted" />{' '}
                                                            {mov.atendido_por}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                                <div className="text-right">
                                                    <p
                                                        className={`text-base font-black tabular-nums ${
                                                            esEgreso
                                                                ? 'text-rose-600 dark:text-rose-400'
                                                                : 'text-emerald-600 dark:text-emerald-400'
                                                        }`}
                                                    >
                                                        {esEgreso ? '−' : '+'} S/ {monto.toFixed(2)}
                                                    </p>
                                                    <span className="inline-block text-[11px] font-bold text-sauna-ink-muted uppercase tracking-wider">
                                                        {parseFloat(String(mov.monto_efectivo || '0')) > 0
                                                            ? 'Efectivo'
                                                            : parseFloat(String(mov.monto_yape || '0')) > 0
                                                            ? 'Yape'
                                                            : 'Movimiento'}
                                                    </span>
                                                </div>

                                                {isAdmin && mov.tipo_movimiento === 'VENTA' && (
                                                    <motion.button
                                                        type="button"
                                                        whileTap={{ scale: 0.88 }}
                                                        onClick={() => handleAnular(mov.ingreso_id)}
                                                        disabled={isAnulando === mov.ingreso_id}
                                                        className="size-8 rounded-xl text-rose-600 hover:bg-rose-500/15 flex items-center justify-center transition-colors"
                                                        title="Anular venta registrada por error"
                                                    >
                                                        {isAnulando === mov.ingreso_id ? (
                                                            <Spinner size="sm" />
                                                        ) : (
                                                            <Trash2 className="size-4" />
                                                        )}
                                                    </motion.button>
                                                )}
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </AnimatePresence>
                        </div>
                    ) : (
                        <div className="py-16 text-center space-y-2">
                            <Receipt className="mx-auto size-8 text-sauna-ink-muted opacity-40" />
                            <p className="text-sm font-bold text-sauna-ink">No hay movimientos registrados</p>
                            <p className="text-xs text-sauna-ink-secondary max-w-xs mx-auto">
                                Las ventas de entradas, consumos de bar y gastos manuales aparecerán aquí automáticamente.
                            </p>
                        </div>
                    )}
                </div>

                {/* Sidebar del Turno (Desglose de Formas de Pago) */}
                <div className="space-y-5">
                    {/* Tarjeta de Métodos de Recaudación */}
                    <div className="rounded-3xl border border-sauna-border bg-sauna-surface p-5 shadow-xs space-y-4">
                        <h3 className="text-sm font-black text-sauna-ink uppercase tracking-wider flex items-center gap-1.5">
                            <Coins className="size-4 text-sauna-accent" /> Recaudación por Medio de Pago
                        </h3>

                        <div className="space-y-3">
                            {/* Efectivo */}
                            <div className="flex items-center justify-between p-3 rounded-2xl bg-sauna-control/60 border border-sauna-border">
                                <div className="flex items-center gap-2.5">
                                    <span className="size-8 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center border border-emerald-500/25">
                                        <DollarSign className="size-4" />
                                    </span>
                                    <div>
                                        <p className="text-xs font-bold text-sauna-ink">Efectivo (Ventas)</p>
                                        <span className="text-[10px] text-sauna-ink-muted">Billetes y monedas</span>
                                    </div>
                                </div>
                                <span className="text-sm font-black text-sauna-ink tabular-nums">
                                    S/{' '}
                                    {(
                                        sesionActual?.resumen?.detalle?.ventas_efectivo !== undefined
                                            ? sesionActual.resumen.detalle.ventas_efectivo
                                            : movimientos
                                                  ?.filter((m: { tipo_movimiento: string }) => m.tipo_movimiento === 'VENTA')
                                                  .reduce(
                                                      (s: number, m: { monto_efectivo: number }) =>
                                                          s + parseFloat(String(m.monto_efectivo || 0)),
                                                      0
                                                  ) ?? 0
                                    ).toFixed(2)}
                                </span>
                            </div>

                            {/* Yape */}
                            <div className="flex items-center justify-between p-3 rounded-2xl bg-purple-500/5 border border-purple-500/20">
                                <div className="flex items-center gap-2.5">
                                    <span className="size-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-xs">
                                        <QrCode className="size-4" />
                                    </span>
                                    <div>
                                        <p className="text-xs font-bold text-purple-900 dark:text-purple-200">
                                            Yape Digital
                                        </p>
                                        <span className="text-[10px] text-purple-700 dark:text-purple-300">
                                            Transferencias directas
                                        </span>
                                    </div>
                                </div>
                                <span className="text-sm font-black text-purple-900 dark:text-purple-200 tabular-nums">
                                    S/{' '}
                                    {(
                                        sesionActual?.resumen?.detalle?.ventas_yape !== undefined
                                            ? sesionActual.resumen.detalle.ventas_yape
                                            : movimientos
                                                  ?.filter((m: { tipo_movimiento: string }) => m.tipo_movimiento === 'VENTA')
                                                  .reduce(
                                                      (s: number, m: { monto_yape: number }) => s + parseFloat(String(m.monto_yape || 0)),
                                                      0
                                                  ) ?? 0
                                    ).toFixed(2)}
                                </span>
                            </div>

                            {/* Total Recaudado */}
                            <div className="pt-2 border-t border-sauna-border flex items-baseline justify-between px-1">
                                <span className="text-xs font-black uppercase tracking-wider text-sauna-ink-secondary">
                                    Total Recaudado
                                </span>
                                <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                                    S/ {totalIngresos.toFixed(2)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Banner Informativo y Botón de Cierre */}
                    {isCajaAbierta && (
                        <div className="rounded-3xl bg-gradient-to-br from-emerald-500/10 to-teal-500/15 border border-emerald-500/30 p-5 space-y-3 shadow-xs">
                            <div className="flex items-center gap-2">
                                <CheckCircle2 className="size-5 text-emerald-600" />
                                <h4 className="text-sm font-black text-emerald-950 dark:text-emerald-200">
                                    Turno Operativo en Curso
                                </h4>
                            </div>
                            <p className="text-xs text-sauna-ink-secondary leading-relaxed">
                                Recuerda registrar cualquier egreso de caja chica antes de realizar el arqueo final.
                            </p>
                            <motion.button
                                type="button"
                                whileHover={{ scale: 1.01 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setIsCierreOpen(true)}
                                className="w-full h-11 rounded-xl accion-principal bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md shadow-emerald-700/20 flex items-center justify-center gap-2"
                            >
                                <Lock className="size-4" />
                                Iniciar Cierre de Caja
                            </motion.button>
                        </div>
                    )}
                </div>
            </div>

            {/* Modales de Control de Caja */}
            <AperturaCajaModal
                isOpen={isAperturaOpen}
                onClose={() => setIsAperturaOpen(false)}
                onSuccess={handleSuccess}
            />
            <CierreCajaModal
                isOpen={isCierreOpen}
                onClose={() => setIsCierreOpen(false)}
                onSuccess={handleSuccess}
                sesionActual={sesionActual}
            />
            {movimientoType && (
                <RegistroMovimientoModal
                    isOpen={!!movimientoType}
                    onClose={() => setMovimientoType(null)}
                    onSuccess={handleSuccess}
                    tipo={movimientoType}
                />
            )}
            <HistorialCajaModal
                isOpen={isHistoryOpen}
                onClose={() => setIsHistoryOpen(false)}
            />
        </div>
    );
}
