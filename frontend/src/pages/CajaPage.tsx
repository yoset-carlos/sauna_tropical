// frontend/src/pages/CajaPage.tsx
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
    DollarSign,
    Smartphone,
    Receipt,
    TrendingUp,
    Lock,
    Unlock,
    History,
    Plus,
    Calendar,
    ArrowUpRight,
    ArrowDownLeft,
    Minus,
    Trash2,
    Coins,
    Wallet
} from 'lucide-react';
import { Card, Spinner, Badge, Button } from '../components/ui';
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

    // 1. Obtener Sesión Actual
    const { data: sesionActual, isLoading: isLoadingSesion } = useQuery({
        queryKey: ['caja-sesion'],
        queryFn: async () => {
            const res = await api.get('/caja/sesion-actual');
            return res.data.data;
        }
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

    // totalIngresos = efectivo + yape + manuales (para tarjeta INGRESOS)
    const totalIngresos = sesionActual?.resumen?.ingresos ||
        movimientos?.reduce((sum: number, m: any) => sum + (m.tipo_flujo === 'INGRESO' || !m.tipo_flujo ? parseFloat(m.total || m.monto || 0) : 0), 0) || 0;

    const montoInicial = parseFloat(sesionActual?.monto_inicial || '0');
    const totalEgresos = sesionActual?.resumen?.egresos ||
        movimientos?.reduce((sum: number, m: any) => sum + (m.tipo_flujo === 'EGRESO' ? parseFloat(m.monto || 0) : 0), 0) || 0;

    // netoEfectivo = solo efectivo físico (cajón) para tarjeta NETO ESPERADO
    // Usa resumen.neto_efectivo del backend (efectivo de boletas + manuales - egresos)
    // Fallback al cálculo local si no hay sesión

    const netoEfectivo = sesionActual?.resumen?.neto_efectivo !== undefined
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
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error al anular');
        } finally {
            setIsAnulando(null);
        }
    };

    // Acotado a 60vh: `h-screen` dentro de `main` añadía un viewport de alto.
    if (isLoadingSesion) {
        return (
            <div className="h-[60vh] flex items-center justify-center">
                <Spinner size="lg" />
            </div>
        );
    }

    return (
        <div className="space-y-5 pb-20">
            {/* Header con Estado de Caja */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <div className="mb-1 flex items-center gap-2">
                        <h1 className="text-xl font-bold tracking-[-0.02em] text-sauna-ink">Caja</h1>
                        <Badge variant={isCajaAbierta ? 'success' : 'warning'} dots>
                            {isCajaAbierta ? 'Turno abierto' : 'Turno cerrado'}
                        </Badge>
                    </div>
                    <p className="text-sm text-sauna-ink-secondary">Movimientos y arqueo del turno actual.</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        variant="secondary"
                        className="gap-2"
                        onClick={() => setIsHistoryOpen(true)}
                    >
                        <History className="w-4 h-4" />
                        Historial
                    </Button>

                    {isCajaAbierta ? (
                        <Button
                            variant="danger"
                            className="gap-2"
                            onClick={() => setIsCierreOpen(true)}
                        >
                            <Lock className="w-4 h-4" />
                            Cerrar turno
                        </Button>
                    ) : (
                        <Button
                            variant="primary"
                            className="gap-2"
                            onClick={() => setIsAperturaOpen(true)}
                        >
                            <Unlock className="w-4 h-4" />
                            Abrir caja
                        </Button>
                    )}
                </div>
            </div>

            {!isCajaAbierta && (
                <div className="flex flex-col gap-3 rounded-card bg-sauna-warning-soft p-4 ring-1 ring-sauna-warning/20 sm:flex-row sm:items-center">
                    <Lock className="size-4 shrink-0 text-sauna-warning" />
                    <div className="min-w-0 flex-1">
                        <h2 className="text-sm font-bold text-sauna-warning">La caja está cerrada</h2>
                        <p className="text-sm text-sauna-warning">Abre una sesión para registrar ingresos y egresos de efectivo.</p>
                    </div>
                    <Button
                        variant="primary"
                        className="sm:ml-auto"
                        onClick={() => setIsAperturaOpen(true)}
                    >
                        Abrir ahora
                    </Button>
                </div>
            )}

            {/* Indicadores del turno estilo Inicio */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Indicadores del turno">
                {/* 1. Monto inicial */}
                <div
                    style={{ animationDelay: '0ms' }}
                    className="animar-subir group relative overflow-hidden rounded-card border border-sauna-border bg-sauna-surface p-4 text-sauna-ink transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg hover:border-sauna-green/40"
                >
                    <Coins
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-3 -right-2 h-24 w-24 opacity-10 transition-all duration-300 ease-out group-hover:scale-110 group-hover:opacity-20 text-sauna-ink"
                    />
                    <div className="relative flex items-center gap-2 text-sm font-semibold">
                        <span className="rounded-lg p-2 bg-sauna-control text-sauna-ink-secondary transition-transform duration-200 ease-out group-hover:scale-110">
                            <Coins className="h-4 w-4" />
                        </span>
                        <span>Monto inicial</span>
                    </div>
                    <p className="cifras relative mt-3 text-2xl font-bold text-sauna-ink">
                        S/ {isCajaAbierta ? parseFloat(sesionActual.monto_inicial).toFixed(2) : '0.00'}
                    </p>
                    <p className="relative mt-1 text-xs text-sauna-ink-muted flex items-center gap-1">
                        <Calendar className="size-3 shrink-0" />
                        <span>
                            {isCajaAbierta && (sesionActual.fecha_apertura || sesionActual.created_at) ? (() => {
                                try {
                                    const dateStr = sesionActual.fecha_apertura || sesionActual.created_at;
                                    return `Iniciado ${format(new Date(dateStr), "HH:mm")}`;
                                } catch {
                                    return "Iniciado --:--";
                                }
                            })() : 'Sin turno activo'}
                        </span>
                    </p>
                </div>

                {/* 2. Ingresos del turno */}
                <div
                    style={{ animationDelay: '60ms' }}
                    className="animar-subir group relative overflow-hidden rounded-card border border-sauna-border bg-sauna-surface p-4 text-sauna-ink transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg hover:border-sauna-green/40"
                >
                    <TrendingUp
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-3 -right-2 h-24 w-24 opacity-10 transition-all duration-300 ease-out group-hover:scale-110 group-hover:opacity-20 text-sauna-green"
                    />
                    <div className="relative flex items-center justify-between text-sm font-semibold">
                        <div className="flex items-center gap-2">
                            <span className="rounded-lg p-2 bg-sauna-green-soft text-sauna-green transition-transform duration-200 ease-out group-hover:scale-110">
                                <TrendingUp className="h-4 w-4" />
                            </span>
                            <span>Ingresos del turno</span>
                        </div>
                        <Button
                            variant="secondary"
                            size="sm"
                            className="h-7 px-2.5 text-xs font-semibold text-sauna-green hover:bg-sauna-green hover:text-white transition-colors"
                            onClick={() => setMovimientoType('INGRESO')}
                            disabled={!isCajaAbierta}
                        >
                            <Plus className="w-3 h-3 mr-1" />
                            Ingreso
                        </Button>
                    </div>
                    <p className="cifras relative mt-3 text-2xl font-bold text-sauna-green">
                        S/ {totalIngresos.toFixed(2)}
                    </p>
                    <p className="relative mt-1 text-xs text-sauna-ink-muted">
                        Ventas e ingresos manuales
                    </p>
                </div>

                {/* 3. Egresos del turno */}
                <div
                    style={{ animationDelay: '120ms' }}
                    className="animar-subir group relative overflow-hidden rounded-card border border-sauna-border bg-sauna-surface p-4 text-sauna-ink transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg hover:border-sauna-danger/40"
                >
                    <ArrowDownLeft
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-3 -right-2 h-24 w-24 opacity-10 transition-all duration-300 ease-out group-hover:scale-110 group-hover:opacity-20 text-sauna-danger"
                    />
                    <div className="relative flex items-center justify-between text-sm font-semibold">
                        <div className="flex items-center gap-2">
                            <span className="rounded-lg p-2 bg-sauna-danger-soft text-sauna-danger transition-transform duration-200 ease-out group-hover:scale-110">
                                <ArrowDownLeft className="h-4 w-4" />
                            </span>
                            <span>Egresos del turno</span>
                        </div>
                        <Button
                            variant="secondary"
                            size="sm"
                            className="h-7 px-2.5 text-xs font-semibold text-sauna-danger hover:bg-sauna-danger hover:text-white transition-colors"
                            onClick={() => setMovimientoType('EGRESO')}
                            disabled={!isCajaAbierta}
                        >
                            <Minus className="w-3 h-3 mr-1" />
                            Gasto
                        </Button>
                    </div>
                    <p className="cifras relative mt-3 text-2xl font-bold text-sauna-danger">
                        − S/ {totalEgresos.toFixed(2)}
                    </p>
                    <p className="relative mt-1 text-xs text-sauna-ink-muted">
                        Pagos y salidas autorizadas
                    </p>
                </div>

                {/* 4. Efectivo esperado */}
                <div
                    style={{ animationDelay: '180ms' }}
                    className={`animar-subir group relative overflow-hidden rounded-card border p-4 transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg ${
                        isCajaAbierta
                            ? 'border-sauna-green bg-sauna-green text-sauna-on-accent hover:border-sauna-green-hover hover:shadow-sauna-green/25'
                            : 'border-sauna-border bg-sauna-surface text-sauna-ink hover:border-sauna-green/40'
                    }`}
                >
                    <Wallet
                        aria-hidden="true"
                        className={`pointer-events-none absolute -bottom-3 -right-2 h-24 w-24 transition-all duration-300 ease-out group-hover:scale-110 ${
                            isCajaAbierta ? 'text-white opacity-15 group-hover:opacity-25' : 'text-sauna-green opacity-10 group-hover:opacity-20'
                        }`}
                    />
                    <div className="relative flex items-center gap-2 text-sm font-semibold">
                        <span
                            className={`rounded-lg p-2 transition-transform duration-200 ease-out group-hover:scale-110 ${
                                isCajaAbierta ? 'bg-white/20 text-white' : 'bg-sauna-green-soft text-sauna-green'
                            }`}
                        >
                            <Wallet className="h-4 w-4" />
                        </span>
                        <span>Efectivo esperado</span>
                    </div>
                    <p className={`cifras relative mt-3 text-2xl font-bold ${isCajaAbierta ? 'text-white' : 'text-sauna-ink'}`}>
                        S/ {isCajaAbierta ? netoEfectivo.toFixed(2) : '0.00'}
                    </p>
                    <p className={`relative mt-1 text-xs ${isCajaAbierta ? 'text-white/90' : 'text-sauna-ink-muted'}`}>
                        Saldo físico calculado en cajón
                    </p>
                </div>
            </div>

            {/* Contenido Principal */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                {/* Lista de Movimientos */}
                <Card className="p-4 xl:col-span-2">
                    <div className="mb-3 flex items-center gap-2">
                        <h2 className="text-base font-bold text-sauna-ink">Movimientos del turno</h2>
                        <Badge variant="neutral" className="ml-auto">{movimientos?.length || 0} movimientos</Badge>
                    </div>

                    {isLoadingMovs ? (
                        <div className="h-64 flex items-center justify-center">
                            <Spinner size="lg" />
                        </div>
                    ) : movimientos && movimientos.length > 0 ? (
                        <div className="divide-y divide-sauna-border">
                            {movimientos.map((mov: any) => (
                                <div
                                    key={mov.id || mov.codigo}
                                    className="group flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                                >
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                            <Badge variant={mov.tipo_flujo === 'EGRESO' ? 'error' : 'neutral'} className="font-mono bg-sauna-surface">
                                                {mov.codigo || `EGR-${mov.id}`}
                                            </Badge>
                                            <span className="text-xs font-medium text-sauna-ink-muted">
                                                {(() => {
                                                    try {
                                                        return format(new Date(mov.fecha_hora || mov.created_at), "HH:mm", { locale: es });
                                                    } catch {
                                                        return "--:--";
                                                    }
                                                })()}
                                            </span>
                                            {mov.tipo_movimiento && mov.tipo_movimiento !== 'VENTA' && (
                                                <Badge variant={mov.tipo_movimiento === 'INGRESO' ? 'success' : 'error'} className="text-2xs">
                                                    {mov.tipo_movimiento}
                                                </Badge>
                                            )}
                                        </div>
                                        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-1">
                                            <p className="truncate text-sm font-semibold text-sauna-ink">{mov.descripcion || mov.cliente_nombre || mov.concepto || 'Movimiento'}</p>
                                            {mov.atendido_por && (
                                                <span className="text-2xs bg-sauna-border text-sauna-ink-secondary px-1.5 py-0.5 rounded-control font-bold ml-2">
                                                    {mov.atendido_por}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-4 sm:justify-end sm:text-right">
                                        <div>
                                            <p className={`cifras text-base font-bold ${mov.tipo_flujo === 'EGRESO' ? 'text-sauna-danger' : 'text-sauna-green'}`}>
                                                {mov.tipo_flujo === 'EGRESO' ? '-' : '+'} S/ {parseFloat(mov.monto || mov.total).toFixed(2)}
                                            </p>
                                            <span className="text-2xs font-bold text-sauna-ink-muted uppercase tracking-wider">
                                                {parseFloat(mov.monto_efectivo || '0') > 0 ? 'Efectivo' : parseFloat(mov.monto_yape || '0') > 0 ? 'Yape' : 'Movimiento'}
                                            </span>
                                        </div>
                                        {isAdmin && mov.tipo_movimiento === 'VENTA' && (
                                            <button
                                                onClick={() => handleAnular(mov.ingreso_id)}
                                                disabled={isAnulando === mov.ingreso_id}
                                                className="relative grid size-9 place-items-center rounded-control text-sauna-danger hover:bg-sauna-danger-soft focus-visible:outline-2 focus-visible:outline-sauna-danger sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                                                aria-label="Anular ingreso"
                                                title="Anular Ingreso"
                                            >
                                                {isAnulando === mov.ingreso_id ? <Spinner size="sm" /> : <Trash2 className="size-4" />}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-14 text-center">
                            <Receipt className="mx-auto size-6 text-sauna-ink-muted" />
                            <p className="mt-2 text-sm text-sauna-ink-muted">No hay movimientos en este turno</p>
                        </div>
                    )}
                </Card>

                {/* Sidebar del Turno */}
                <div className="space-y-5">
                    <Card className="p-4">
                        <h3 className="mb-3 text-base font-bold text-sauna-ink">
                            Desglose de pago
                        </h3>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-sauna-ink-secondary font-medium flex items-center gap-2">
                                    <DollarSign className="w-4 h-4" /> Efectivo (Ventas)
                                </span>
                                <span className="cifras font-semibold text-sauna-ink">
                                    S/ {(
                                        sesionActual?.resumen?.detalle?.ventas_efectivo !== undefined
                                            ? sesionActual.resumen.detalle.ventas_efectivo
                                            : movimientos?.filter((m: any) => m.tipo_movimiento === 'VENTA')
                                                .reduce((s: number, m: any) => s + parseFloat(m.monto_efectivo || 0), 0) ?? 0
                                    ).toFixed(2)}
                                </span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-sauna-ink-secondary font-medium flex items-center gap-2">
                                    <Smartphone className="w-4 h-4" /> Yape / Digital
                                </span>
                                <span className="cifras font-semibold text-sauna-ink">
                                    S/ {(
                                        sesionActual?.resumen?.detalle?.ventas_yape !== undefined
                                            ? sesionActual.resumen.detalle.ventas_yape
                                            : movimientos?.filter((m: any) => m.tipo_movimiento === 'VENTA')
                                                .reduce((s: number, m: any) => s + parseFloat(m.monto_yape || 0), 0) ?? 0
                                    ).toFixed(2)}
                                </span>
                            </div>
                            <div className="h-px bg-sauna-border" />
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-sauna-ink">Total recaudado</span>
                                <span className="cifras text-base font-bold text-sauna-green">S/ {totalIngresos.toFixed(2)}</span>
                            </div>
                        </div>
                    </Card>

                    {isCajaAbierta && (
                        <div className="rounded-card bg-sauna-green-soft p-4 ring-1 ring-sauna-green/15">
                            <h4 className="text-sm font-bold text-sauna-green">Turno operativo</h4>
                            <p className="mt-1 text-sm text-sauna-ink-secondary">
                                Recuerde que todos los ingresos de efectivo deben registrarse para el arqueo final.
                            </p>
                            <Button
                                variant="secondary"
                                className="mt-4 w-full"
                                onClick={() => setIsCierreOpen(true)}
                            >
                                Iniciar cierre de caja
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {/* Modales */}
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
