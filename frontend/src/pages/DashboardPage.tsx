// frontend/src/pages/DashboardPage.tsx
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios.config';
import { Users, Ticket, Wallet, TrendingUp, AlertTriangle, ShoppingCart } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { useTemaGrafico } from '../theme/useTemaGrafico';
import { Button } from '../components/ui/Button';
import AjusteAdminModal from '../components/reportes/AjusteAdminModal';
import toast from 'react-hot-toast';

import { formatCurrency } from '../utils/exportUtils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { PanelTimersActivos } from '../components/timers/PanelTimersActivos';
import { CheckCircle2, XCircle, Clock, Bell, Pencil } from 'lucide-react';
import { format } from 'date-fns';
import { useAuthStore } from '../store/useAuthStore';
import { useConfirmacion } from '../components/ui';

export default function DashboardPage() {
    const g = useTemaGrafico();
    const confirmar = useConfirmacion();

    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { currentRole, user } = useAuthStore();
    const [ajusteAdminData, setAjusteAdminData] = useState<any | null>(null);

    const isAdmin = currentRole?.nombre === 'ADMIN' || currentRole?.nombre === 'ADMINISTRADOR' || Number(currentRole?.id) === 1;
    const isCocina = currentRole?.nombre === 'COCINA';
    const isRecepcionista = currentRole?.nombre === 'RECEPCIONISTA';
    const isStaff = isCocina || isRecepcionista;
    const canSeeCaja = isCocina || isRecepcionista;

    // Fetch dashboard metrics
    const { data: metrics, isLoading, error } = useQuery({
        queryKey: ['dashboard-metrics'],
        queryFn: async () => {
            const res = await api.get('/dashboard/metrics');
            // Backend returns { success, data: { metrics, chart_data } }
            // We want just the 'data' part
            return res.data.data;
        },
        refetchInterval: 30000 // Refresh every 30 seconds
    });

    // Fetch notifications for staff (only if isStaff)
    const { data: misNotificaciones, refetch: refetchNotif } = useQuery({
        queryKey: ['mis-notificaciones', user?.id],
        queryFn: async () => {
            const res = await api.get(`/solicitudes/mis-resueltas?usuario_id=${user?.id}`);
            return res.data.data;
        },
        enabled: !!user?.id && isStaff,
        refetchInterval: 15000
    });

    const handleAprobarSolicitud = async (solicitud: any) => {
        try {
            await api.post(`/solicitudes/aprobar`, { id: solicitud.id });
            toast.success('Solicitud confirmada');
            queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
        } catch (err) {
            toast.error('Error al aprobar solicitud');
        }
    };

    const handleRechazarSolicitud = async (id: number) => {
        const { ok } = await confirmar({
            titulo: 'Rechazar esta solicitud',
            descripcion: 'Quien la pidió tendrá que volver a plantearla si sigue haciendo falta.',
            textoConfirmar: 'Rechazar',
        });
        if (!ok) return;
        try {
            await api.post(`/solicitudes/rechazar`, { id });
            toast.success('Solicitud rechazada');
            queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
        } catch (err) {
            toast.error('Error al rechazar');
        }
    };

    const handleMarcarVista = async (id: number) => {
        try {
            await api.post(`/solicitudes/marcar-vista`, { id });
            refetchNotif();
        } catch (err) { }
    };

    // Debug logging
    useEffect(() => {
        if (metrics) {
            console.log('📊 Dashboard Data:', metrics);
            console.log('📊 Metrics:', metrics.metrics);
            if ((metrics as any)?.metrics?.solicitudes_pendientes) {
                console.log('📋 Solicitudes Pendientes:', (metrics as any).metrics.solicitudes_pendientes);
            }
        }
    }, [metrics]);



    const stats = [
        { label: 'Personas Dentro', value: metrics?.metrics?.personas_dentro || 0, icon: Users, color: 'text-cyan-600', bg: 'bg-cyan-100/50' },
        { label: 'Ingresos Hoy', value: formatCurrency(metrics?.metrics?.ingresos_hoy?.total || 0), icon: Ticket, color: 'text-sauna-green', bg: 'bg-sauna-green-soft/50' },
        { label: 'Ventas Productos', value: formatCurrency(metrics?.metrics?.ventas_productos || 0), icon: ShoppingCart, color: 'text-sauna-green', bg: 'bg-sauna-green-soft' },
        { label: 'Total Caja', value: formatCurrency(metrics?.metrics?.total_caja || 0), icon: Wallet, color: 'text-sauna-green', bg: 'bg-sauna-green-soft/50' },
    ];

    const chartData = [
        { name: 'Entradas', monto: metrics?.metrics?.ingresos_entradas || 0 },
        { name: 'Productos', monto: metrics?.metrics?.ventas_productos || 0 },
        { name: 'Servicios', monto: metrics?.metrics?.ingresos_servicios || 0 }, // Added Servicios
    ];




    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sauna-green" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center p-8 text-sauna-danger bg-sauna-danger-soft rounded-xl">
                Error al cargar el dashboard. Por favor intente nuevamente.
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-sauna-ink">
                        Panel de Control
                    </h1>
                    <p className={`text-sm font-medium text-sauna-ink-secondary`}>
                        Resumen de la operación del día
                    </p>
                </div>
                {/* Reservas está oculto (módulo 13) y su hueco lo ocupa la acción
                    que la ficha de Inicio sí pide: registrar una entrada. Era el
                    último camino que quedaba hacia el módulo oculto. */}
                <Button onClick={() => navigate('/ingresos/nuevo')}>
                    Nueva entrada
                </Button>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {stats.map((stat, i) => (
                    <Card
                        key={i}
                        hoverable
                        className="group flex items-center gap-4 md:gap-6 p-5 md:p-8 transition-all duration-500"
                    >
                        <div className={`p-5 rounded-modal ${stat.bg} ${stat.color} transition-all duration-500 group-hover:scale-110 group-hover:rotate-6 relative shadow-inner`}>
                            <div className={`absolute inset-0 blur-xl opacity-20 ${stat.bg}`}></div>
                            <stat.icon className="w-8 h-8 relative z-10" strokeWidth={2.5} />
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm font-black text-sauna-ink-muted uppercase tracking-widest">{stat.label}</p>
                            <p className="text-2xl font-semibold text-sauna-ink tracking-tight cifras">
                                {stat.value}
                            </p>
                        </div>
                    </Card>
                ))}
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column (2/3) */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Active Timers Panel */}
                    <PanelTimersActivos />

                    {/* Charts */}
                    <Card>
                        <div className="mb-6 flex items-center gap-2">
                            <div className={`p-2 rounded-control bg-sauna-green-soft`}>
                                <TrendingUp className={`w-5 h-5 text-sauna-green`} />
                            </div>
                            <h3 className="text-lg font-semibold text-sauna-ink">
                                Resumen de Ingresos
                            </h3>
                        </div>
                        <div className="h-80 w-full" style={{ minWidth: 0 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={g.rejilla} />
                                    <XAxis
                                        dataKey="name"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: g.eje, fontSize: 12, fontWeight: 600 }}
                                        dy={10}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: g.eje, fontSize: 12 }}
                                        tickFormatter={(value) => `S/ ${value}`}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: g.tooltipFondo,
                                            borderColor: g.tooltipBorde,
                                            color: g.tooltipTexto,
                                            borderRadius: 'var(--radius-card)',
                                            boxShadow: 'var(--sauna-sombra-menu)',
                                            fontWeight: 'bold'
                                        }}
                                        cursor={{ fill: g.cursor, opacity: 0.5 }}
                                    />
                                    <Bar
                                        dataKey="monto"
                                        fill={g.serie}
                                        radius={[8, 8, 0, 0]}
                                        maxBarSize={50}
                                        animationDuration={250}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </Card>
                </div>

                {/* Right Column (1/3) */}
                <div className="space-y-6">
                    {/* Caja Status */}
                    {canSeeCaja && (
                        <Card>
                            <div className="flex items-center justify-between mb-4">
                                <h3 className={`font-bold text-sauna-ink`}>Estado de Caja</h3>
                                <Badge variant={metrics?.metrics?.caja_abierta ? 'success' : 'error'} dots>
                                    {metrics?.metrics?.caja_abierta ? 'Abierta' : 'Cerrada'}
                                </Badge>
                            </div>
                            <div className="space-y-4">
                                <div className={`p-4 rounded-card border bg-sauna-control border-sauna-border`}>
                                    <div className="flex justify-between items-center mb-2">
                                        <span className={`text-sm font-medium text-sauna-ink-secondary`}>Monto Inicial</span>
                                        <span className={`font-bold text-sauna-ink`}>
                                            {formatCurrency(metrics?.metrics?.monto_inicial || 0)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className={`text-sm font-medium text-sauna-ink-secondary`}>Total Actual</span>
                                        <span className={`text-xl font-black text-sauna-green`}>
                                            {formatCurrency(metrics?.metrics?.total_caja || 0)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    )}


                    {/* Stock Alerts Small */}
                    {metrics?.metrics?.alertas_stock > 0 && (
                        <Card className={`border-l-4 border-l-red-500 overflow-hidden`}>
                            <div className="flex items-start gap-4 relative z-10">
                                <div className="p-2.5 bg-sauna-danger-soft rounded-xl shrink-0 text-sauna-danger">
                                    <AlertTriangle className="w-5 h-5" strokeWidth={2.5} />
                                </div>
                                <div>
                                    <h4 className={`font-bold text-sm text-sauna-ink`}>Atención Requerida</h4>
                                    <p className={`text-sm mt-1 font-medium text-sauna-ink-secondary`}>
                                        Hay <span className="text-sauna-danger font-bold">{metrics.metrics.alertas_stock}</span> productos con stock bajo.
                                    </p>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="mt-2 pl-0 hover:pl-2 transition-all text-sauna-danger hover:text-sauna-danger hover:bg-transparent font-bold"
                                        onClick={() => navigate('/productos')}
                                    >
                                        Ver productos →
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    )}

                    {/* Solicitudes Panel (Admin Only) */}
                    {isAdmin && metrics?.metrics?.solicitudes_pendientes?.length > 0 && (
                        <Card className="border-l-4 border-l-amber-500">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <Clock className="w-5 h-5 text-sauna-warning" />
                                    <h3 className="font-bold text-sauna-ink">Solicitudes de Ajuste</h3>
                                </div>
                                <span className="bg-sauna-warning-soft text-sauna-warning text-xs font-black px-2 py-0.5 rounded-full">
                                    {metrics.metrics.solicitudes_pendientes.length}
                                </span>
                            </div>
                            <div className="space-y-3">
                                {metrics.metrics.solicitudes_pendientes.map((sol: any) => (
                                    <div key={sol.id} className="p-3 bg-sauna-control rounded-xl border border-sauna-border text-sm">
                                        <div className="flex justify-between items-start mb-1">
                                            <span className="font-bold text-sauna-ink-secondary">{sol.cliente_nombre}</span>
                                            <span className="text-xs font-black text-sauna-green">S/ {parseFloat(sol.monto).toFixed(2)}</span>
                                        </div>
                                        <p className="text-xs text-sauna-ink-secondary mb-2 line-clamp-1 italic">"{sol.motivo}"</p>
                                        <div className="flex justify-between items-center mt-3">
                                            <span className="text-2xs font-bold text-sauna-ink-muted uppercase tracking-tighter">De: {sol.solicitante_nombre}</span>
                                            <div className="flex gap-1.5">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 px-2 text-2xs font-black uppercase text-sauna-danger hover:bg-sauna-danger-soft border-sauna-danger/20"
                                                    onClick={() => handleRechazarSolicitud(sol.id)}
                                                >
                                                    <XCircle className="w-3 h-3 mr-1" />
                                                    Rechazar
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    className="h-8 px-3 text-2xs font-black uppercase bg-sauna-green hover:bg-sauna-green-hover shadow-md"
                                                    onClick={() => handleAprobarSolicitud(sol)}
                                                >
                                                    <CheckCircle2 className="w-3 h-3 mr-1" />
                                                    Aprobar
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    )}

                    {/* Panel de Notificaciones (Staff Only: Recepcionista/Cocina) */}
                    {isStaff && misNotificaciones?.length > 0 && (
                        <Card className="border-l-4 border-l-emerald-500">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <Bell className="w-5 h-5 text-sauna-green" />
                                    <h3 className="font-bold text-sauna-ink">Mis Solicitudes</h3>
                                </div>
                            </div>
                            <div className="space-y-3">
                                {misNotificaciones.map((notif: any) => (
                                    <div key={notif.id} className="p-3 bg-sauna-control rounded-xl border border-sauna-border text-sm relative group">
                                        <div className="flex justify-between items-start mb-1">
                                            <span className="font-bold text-sauna-ink-secondary italic text-xs truncate max-w-[120px] leading-none">
                                                {notif.motivo}
                                            </span>
                                            <div className="flex gap-2 items-center">
                                                {notif.estado === 'APROBADA' && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-6 px-2 text-3xs font-black uppercase bg-sauna-green-soft text-sauna-green hover:bg-sauna-green-hover border-none"
                                                        onClick={() => setAjusteAdminData({
                                                            id: notif.ingreso_id,
                                                            boleta_id: notif.boleta_id,
                                                            comprobante: notif.comprobante || `SOL-${notif.id}`,
                                                            total: notif.total || 0
                                                        })}
                                                    >
                                                        <Pencil className="w-2.5 h-2.5 mr-1" />
                                                        Editar
                                                    </Button>
                                                )}
                                                <Badge variant={notif.estado === 'APROBADA' ? 'success' : 'error'} className="text-3xs py-0">
                                                    {notif.estado}
                                                </Badge>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleMarcarVista(notif.id)}
                                            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 bg-sauna-surface rounded-full shadow-sm text-sauna-ink-muted hover:text-sauna-ink-secondary"
                                        >
                                            <XCircle className="w-3 h-3" />
                                        </button>
                                        <p className="text-2xs text-sauna-ink-muted mt-2 font-medium">Resolución: {format(new Date(notif.resuelto_at), "HH:mm")}</p>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    )}

                </div>
            </div>


            {/* Modal Ajuste Admin */}
            {ajusteAdminData && (
                <AjusteAdminModal
                    isOpen={!!ajusteAdminData}
                    onClose={() => {
                        setAjusteAdminData(null);
                        queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
                    }}
                    boleta={ajusteAdminData}
                />
            )}


        </div>
    );
}
