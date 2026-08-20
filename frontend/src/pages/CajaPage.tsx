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
    Trash2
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

export default function CajaPage() {
    const queryClient = useQueryClient();
    const isAdmin = useEsAdmin();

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
        // Abrir/cerrar caja, un movimiento manual y anular un ingreso mueven
        // total_caja (y, al anular, personas_dentro) en el dashboard.
        queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
    };

    const handleAnular = async (ingresoId: number) => {
        if (!isAdmin) return;
        if (!window.confirm('⚠️ ¿Anular este ingreso y sincronizar la caja? Se restaurará el stock y se descontará del total.')) return;

        setIsAnulando(ingresoId);
        try {
            await api.post('/ingresos/anular', { id: ingresoId });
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
        <div className="space-y-8 animate-in fade-in duration-500 pb-20">
            {/* Header con Estado de Caja */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-stone-900 tracking-tight">💰 Módulo de Caja</h1>
                    <p className="text-stone-500 font-medium">Control financiero y arqueo de caja</p>
                </div>

                <div className="flex items-center gap-3">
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
                            className="bg-stone-900 hover:bg-black text-white gap-2"
                            onClick={() => setIsCierreOpen(true)}
                        >
                            <Lock className="w-4 h-4" />
                            Cerrar Turno
                        </Button>
                    ) : (
                        <Button
                            variant="primary"
                            className="bg-emerald-600 hover:bg-emerald-700 gap-2 px-6"
                            onClick={() => setIsAperturaOpen(true)}
                        >
                            <Unlock className="w-4 h-4" />
                            Abrir Caja
                        </Button>
                    )}
                </div>
            </div>

            {!isCajaAbierta && (
                <div className="bg-amber-50 border-2 border-amber-200 p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 animate-bounce-subtle">
                    <div className="p-4 bg-amber-100 rounded-full">
                        <Lock className="w-8 h-8 text-amber-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-amber-900">La caja está cerrada</h3>
                        <p className="text-amber-700 font-medium">Debe abrir una sesión de caja para registrar ingresos y egresos de efectivo.</p>
                    </div>
                    <Button
                        variant="primary"
                        className="ml-auto bg-amber-600 hover:bg-amber-700 border-none px-8 py-6 text-lg"
                        onClick={() => setIsAperturaOpen(true)}
                    >
                        Abrir Ahora
                    </Button>
                </div>
            )}

            {/* Tarjetas de Resumen */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="p-4 md:p-6 bg-white border-stone-100 shadow-sm relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                        <DollarSign className="w-16 h-16 text-emerald-600" />
                    </div>
                    <p className="text-xs font-bold text-stone-400 uppercase tracking-widest mb-1">Monto Inicial</p>
                    <p className="text-2xl md:text-3xl font-black text-stone-900">
                        S/ {isCajaAbierta ? parseFloat(sesionActual.monto_inicial).toFixed(2) : '0.00'}
                    </p>
                    {isCajaAbierta && sesionActual.created_at && (
                        <div className="flex items-center gap-1 mt-2 text-stone-500">
                            <Calendar className="w-3 h-3" />
                            <span className="text-xs font-bold">
                                Iniciado {(() => {
                                    try {
                                        const dateStr = sesionActual.fecha_apertura || sesionActual.created_at;
                                        return format(new Date(dateStr), "HH:mm");
                                    } catch {
                                        return "--:--";
                                    }
                                })()}
                            </span>
                        </div>
                    )}
                </Card>

                <Card className="p-4 md:p-6 bg-white border-stone-100 shadow-sm">
                    <p className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-1 flex items-center gap-1">
                        <ArrowUpRight className="w-3 h-3" />
                        Ingresos (Ventas)
                    </p>
                    <div className="flex items-end justify-between">
                        <p className="text-2xl md:text-3xl font-black text-emerald-600">
                            S/ {totalIngresos.toFixed(2)}
                        </p>
                        <Button
                            variant="secondary"
                            size="sm"
                            className="h-8 px-2 text-[10px] bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-none"
                            onClick={() => setMovimientoType('INGRESO')}
                            disabled={!isCajaAbierta}
                        >
                            <Plus className="w-3 h-3 mr-1" />
                            Ingreso
                        </Button>
                    </div>
                    <p className="text-xs text-stone-500 mt-2 font-bold">Acumulado en el turno</p>
                </Card>

                <Card className="p-4 md:p-6 bg-white border-stone-100 shadow-sm">
                    <p className="text-xs font-bold text-red-500 uppercase tracking-widest mb-1 flex items-center gap-1">
                        <ArrowDownLeft className="w-3 h-3" />
                        Egresos (Gastos)
                    </p>
                    <div className="flex items-end justify-between">
                        <p className="text-2xl md:text-3xl font-black text-red-600">
                            - S/ {totalEgresos.toFixed(2)}
                        </p>
                        <Button
                            variant="secondary"
                            size="sm"
                            className="h-8 px-2 text-[10px] bg-red-50 text-red-700 hover:bg-red-100 border-none"
                            onClick={() => setMovimientoType('EGRESO')}
                            disabled={!isCajaAbierta}
                        >
                            <Minus className="w-3 h-3 mr-1" />
                            Gasto
                        </Button>
                    </div>
                    <p className="text-xs text-stone-500 mt-2 font-bold">Pagos y salidas</p>
                </Card>

                <Card className="p-4 md:p-6 bg-white border border-stone-100 shadow-xl">
                    <p className="text-xs font-bold text-stone-500 uppercase tracking-widest mb-1">Neto Esperado</p>
                    <p className="text-2xl md:text-3xl font-black text-stone-900">
                        S/ {isCajaAbierta ? netoEfectivo.toFixed(2) : '0.00'}
                    </p>
                    <div className="mt-2 flex items-center gap-1">
                        <Badge variant="success" className="bg-emerald-100 text-emerald-700 border-none text-[10px]">
                            Efectivo Real
                        </Badge>
                    </div>
                </Card>
            </div>

            {/* Contenido Principal */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Lista de Movimientos */}
                <Card className="lg:col-span-2 p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <History className="w-5 h-5 text-stone-400" />
                        <h2 className="text-xl font-bold text-stone-800">Caja del Turno</h2>
                        <Badge variant="neutral" className="ml-auto">{movimientos?.length || 0} movimientos</Badge>
                    </div>

                    {isLoadingMovs ? (
                        <div className="h-64 flex items-center justify-center">
                            <Spinner size="lg" />
                        </div>
                    ) : movimientos && movimientos.length > 0 ? (
                        <div className="space-y-3">
                            {movimientos.map((mov: any) => (
                                <div
                                    key={mov.id || mov.codigo}
                                    className="flex items-center justify-between p-4 bg-stone-50 rounded-2xl border border-stone-100 hover:border-emerald-200 transition-all group"
                                >
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                            <Badge variant={mov.tipo_flujo === 'EGRESO' ? 'error' : 'neutral'} className="font-mono bg-white">
                                                {mov.codigo || `EGR-${mov.id}`}
                                            </Badge>
                                            <span className="text-xs font-bold text-stone-400 uppercase">
                                                {(() => {
                                                    try {
                                                        return format(new Date(mov.fecha_hora || mov.created_at), "HH:mm", { locale: es });
                                                    } catch {
                                                        return "--:--";
                                                    }
                                                })()}
                                            </span>
                                            {mov.tipo_movimiento && mov.tipo_movimiento !== 'VENTA' && (
                                                <Badge variant={mov.tipo_movimiento === 'INGRESO' ? 'success' : 'error'} className="text-[10px]">
                                                    {mov.tipo_movimiento}
                                                </Badge>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-1 mt-1">
                                            <p className="font-bold text-stone-800">{mov.descripcion || mov.cliente_nombre || mov.concepto || 'Movimiento'}</p>
                                            {mov.atendido_por && (
                                                <span className="text-[10px] bg-stone-200 text-stone-600 px-1.5 py-0.5 rounded-md font-bold ml-2">
                                                    👤 {mov.atendido_por}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="text-right flex items-center gap-4">
                                        <div>
                                            <p className={`text-xl font-black ${mov.tipo_flujo === 'EGRESO' ? 'text-red-600' : 'text-emerald-600'}`}>
                                                {mov.tipo_flujo === 'EGRESO' ? '-' : '+'} S/ {parseFloat(mov.monto || mov.total).toFixed(2)}
                                            </p>
                                            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                                                {parseFloat(mov.monto_efectivo || '0') > 0 ? 'Efectivo' : parseFloat(mov.monto_yape || '0') > 0 ? 'Yape' : 'Movimiento'}
                                            </span>
                                        </div>
                                        {isAdmin && mov.tipo_movimiento === 'VENTA' && (
                                            <button
                                                onClick={() => handleAnular(mov.ingreso_id)}
                                                disabled={isAnulando === mov.ingreso_id}
                                                className="p-2 rounded-xl bg-red-50 text-red-500 hover:bg-red-100 transition-colors opacity-0 group-hover:opacity-100"
                                                title="Anular Ingreso"
                                            >
                                                {isAnulando === mov.ingreso_id ? <Spinner size="sm" /> : <Trash2 className="w-5 h-5" />}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-20 text-center">
                            <Receipt className="w-16 h-16 text-stone-200 mx-auto mb-4" />
                            <p className="text-stone-400 font-medium">No hay movimientos en este turno</p>
                        </div>
                    )}
                </Card>

                {/* Sidebar del Turno */}
                <div className="space-y-6">
                    <Card className="p-6">
                        <h3 className="text-lg font-bold text-stone-800 mb-4 flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-emerald-500" />
                            Desglose de Pago
                        </h3>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-stone-500 font-medium flex items-center gap-2">
                                    <DollarSign className="w-4 h-4" /> Efectivo (Ventas)
                                </span>
                                <span className="font-bold text-stone-800">
                                    S/ {(
                                        sesionActual?.resumen?.detalle?.ventas_efectivo !== undefined
                                            ? sesionActual.resumen.detalle.ventas_efectivo
                                            : movimientos?.filter((m: any) => m.tipo_movimiento === 'VENTA')
                                                .reduce((s: number, m: any) => s + parseFloat(m.monto_efectivo || 0), 0) ?? 0
                                    ).toFixed(2)}
                                </span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-stone-500 font-medium flex items-center gap-2">
                                    <Smartphone className="w-4 h-4" /> Yape / Digital
                                </span>
                                <span className="font-bold text-stone-800">
                                    S/ {(
                                        sesionActual?.resumen?.detalle?.ventas_yape !== undefined
                                            ? sesionActual.resumen.detalle.ventas_yape
                                            : movimientos?.filter((m: any) => m.tipo_movimiento === 'VENTA')
                                                .reduce((s: number, m: any) => s + parseFloat(m.monto_yape || 0), 0) ?? 0
                                    ).toFixed(2)}
                                </span>
                            </div>
                            <div className="h-px bg-stone-100 my-2" />
                            <div className="flex justify-between items-center">
                                <span className="text-stone-800 font-bold uppercase text-xs tracking-wider">Total Recaudado</span>
                                <span className="text-xl font-black text-emerald-600">S/ {totalIngresos.toFixed(2)}</span>
                            </div>
                        </div>
                    </Card>

                    {isCajaAbierta && (
                        <div className="bg-emerald-600 p-6 rounded-2xl shadow-lg shadow-emerald-200 text-white relative overflow-hidden group">
                            <DollarSign className="absolute -bottom-4 -right-4 w-32 h-32 opacity-10 group-hover:scale-110 transition-transform" />
                            <h4 className="font-bold text-emerald-100 uppercase text-[10px] tracking-widest mb-1">Turno Actual</h4>
                            <p className="text-2xl font-black mb-4">¡Caja Operativa!</p>
                            <p className="text-sm text-emerald-50 mb-6 opacity-90">
                                Recuerde que todos los ingresos de efectivo deben registrarse para el arqueo final.
                            </p>
                            <Button
                                variant="secondary"
                                className="w-full bg-white text-emerald-700 font-black border-none hover:bg-emerald-50"
                                onClick={() => setIsCierreOpen(true)}
                            >
                                Iniciar Cierre de Caja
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
