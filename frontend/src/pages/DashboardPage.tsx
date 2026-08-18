// frontend/src/pages/DashboardPage.tsx
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios.config';
import { Users, Ticket, Wallet, TrendingUp, AlertTriangle, ShoppingCart } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import AjusteAdminModal from '../components/reportes/AjusteAdminModal';
import toast from 'react-hot-toast';

import { formatCurrency } from '../utils/exportUtils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { PanelTimersActivos } from '../components/timers/PanelTimersActivos';
import { NuevaReservaModal } from '../components/reservas/NuevaReservaModal';
import { CheckCircle2, XCircle, Clock, Bell, Pencil } from 'lucide-react';
import { format } from 'date-fns';
import { useAuthStore } from '../store/useAuthStore';

export default function DashboardPage() {

    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { currentRole, user } = useAuthStore();
    const [isReservaModalOpen, setIsReservaModalOpen] = useState(false);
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
        if (!confirm('¿Rechazar esta solicitud de ajuste?')) return;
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
        { label: 'Ingresos Hoy', value: formatCurrency(metrics?.metrics?.ingresos_hoy?.total || 0), icon: Ticket, color: 'text-emerald-600', bg: 'bg-emerald-100/50' },
        { label: 'Ventas Productos', value: formatCurrency(metrics?.metrics?.ventas_productos || 0), icon: ShoppingCart, color: 'text-teal-600', bg: 'bg-teal-100/50' },
        { label: 'Total Caja', value: formatCurrency(metrics?.metrics?.total_caja || 0), icon: Wallet, color: 'text-emerald-600', bg: 'bg-emerald-100/50' },
    ];

    const chartData = [
        { name: 'Entradas', monto: metrics?.metrics?.ingresos_entradas || 0 },
        { name: 'Productos', monto: metrics?.metrics?.ventas_productos || 0 },
        { name: 'Servicios', monto: metrics?.metrics?.ingresos_servicios || 0 }, // Added Servicios
    ];




    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center p-8 text-red-500 bg-red-50 rounded-xl">
                Error al cargar el dashboard. Por favor intente nuevamente.
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-in fade-in duration-500 pb-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className={`text-2xl md:text-3xl font-display font-black tracking-tight text-slate-800`}>
                        Panel de Control
                    </h1>
                    <p className={`text-sm font-medium text-slate-500`}>
                        Resumen de la operación del día
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button onClick={() => setIsReservaModalOpen(true)}>
                        + Nueva Reserva
                    </Button>
                    <Button variant="secondary" onClick={() => navigate('/reservas')}>
                        Ver Agenda
                    </Button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {stats.map((stat, i) => (
                    <Card
                        key={i}
                        hoverable
                        className="group flex items-center gap-4 md:gap-6 p-5 md:p-8 transition-all duration-500"
                    >
                        <div className={`p-5 rounded-[2rem] ${stat.bg} ${stat.color} transition-all duration-500 group-hover:scale-110 group-hover:rotate-6 relative shadow-inner`}>
                            <div className={`absolute inset-0 blur-xl opacity-20 ${stat.bg}`}></div>
                            <stat.icon className="w-8 h-8 relative z-10" strokeWidth={2.5} />
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm font-black text-slate-400 uppercase tracking-widest">{stat.label}</p>
                            <p className="text-2xl md:text-3xl font-display font-black text-slate-800 tracking-tight">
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
                            <div className={`p-2 rounded-lg bg-emerald-50`}>
                                <TrendingUp className={`w-5 h-5 text-emerald-600`} />
                            </div>
                            <h3 className={`text-lg font-bold font-display text-slate-800`}>
                                Resumen de Ingresos
                            </h3>
                        </div>
                        <div className="h-80 w-full" style={{ minWidth: 0 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={'#f1f5f9'} />
                                    <XAxis
                                        dataKey="name"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }}
                                        dy={10}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#64748b', fontSize: 12 }}
                                        tickFormatter={(value) => `S/ ${value}`}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: '#fff',
                                            borderColor: '#e2e8f0',
                                            borderRadius: '16px',
                                            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                                            fontWeight: 'bold'
                                        }}
                                        cursor={{ fill: 'rgba(16, 185, 129, 0.05)' }}
                                    />
                                    <Bar
                                        dataKey="monto"
                                        fill="url(#colorMonto)"
                                        radius={[8, 8, 0, 0]}
                                        maxBarSize={50}
                                    />
                                    <defs>
                                        <linearGradient id="colorMonto" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#10b981" stopOpacity={1} />
                                            <stop offset="100%" stopColor="#059669" stopOpacity={1} />
                                        </linearGradient>
                                    </defs>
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
                                <h3 className={`font-bold text-slate-800`}>Estado de Caja</h3>
                                <Badge variant={metrics?.metrics?.caja_abierta ? 'success' : 'error'} dots>
                                    {metrics?.metrics?.caja_abierta ? 'Abierta' : 'Cerrada'}
                                </Badge>
                            </div>
                            <div className="space-y-4">
                                <div className={`p-4 rounded-2xl border bg-slate-50 border-slate-100`}>
                                    <div className="flex justify-between items-center mb-2">
                                        <span className={`text-sm font-medium text-slate-500`}>Monto Inicial</span>
                                        <span className={`font-bold text-slate-900`}>
                                            {formatCurrency(metrics?.metrics?.monto_inicial || 0)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className={`text-sm font-medium text-slate-500`}>Total Actual</span>
                                        <span className={`text-xl font-black text-emerald-600`}>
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
                                <div className="p-2.5 bg-red-100 rounded-xl shrink-0 text-red-600">
                                    <AlertTriangle className="w-5 h-5" strokeWidth={2.5} />
                                </div>
                                <div>
                                    <h4 className={`font-bold text-sm text-slate-900`}>Atención Requerida</h4>
                                    <p className={`text-sm mt-1 font-medium text-slate-600`}>
                                        Hay <span className="text-red-500 font-bold">{metrics.metrics.alertas_stock}</span> productos con stock bajo.
                                    </p>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="mt-2 pl-0 hover:pl-2 transition-all text-red-500 hover:text-red-600 hover:bg-transparent font-bold"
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
                                    <Clock className="w-5 h-5 text-amber-500" />
                                    <h3 className="font-bold text-slate-800">Solicitudes de Ajuste</h3>
                                </div>
                                <span className="bg-amber-100 text-amber-600 text-xs font-black px-2 py-0.5 rounded-full">
                                    {metrics.metrics.solicitudes_pendientes.length}
                                </span>
                            </div>
                            <div className="space-y-3">
                                {metrics.metrics.solicitudes_pendientes.map((sol: any) => (
                                    <div key={sol.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-sm">
                                        <div className="flex justify-between items-start mb-1">
                                            <span className="font-bold text-slate-700">{sol.cliente_nombre}</span>
                                            <span className="text-xs font-black text-emerald-600">S/ {parseFloat(sol.monto).toFixed(2)}</span>
                                        </div>
                                        <p className="text-xs text-slate-500 mb-2 line-clamp-1 italic">"{sol.motivo}"</p>
                                        <div className="flex justify-between items-center mt-3">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">De: {sol.solicitante_nombre}</span>
                                            <div className="flex gap-1.5">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 px-2 text-[10px] font-black uppercase text-red-500 hover:bg-red-50 border-red-100"
                                                    onClick={() => handleRechazarSolicitud(sol.id)}
                                                >
                                                    <XCircle className="w-3 h-3 mr-1" />
                                                    Rechazar
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    className="h-8 px-3 text-[10px] font-black uppercase bg-emerald-500 hover:bg-emerald-600 shadow-md shadow-emerald-500/10"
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
                                    <Bell className="w-5 h-5 text-emerald-500" />
                                    <h3 className="font-bold text-slate-800">Mis Solicitudes</h3>
                                </div>
                            </div>
                            <div className="space-y-3">
                                {misNotificaciones.map((notif: any) => (
                                    <div key={notif.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-sm relative group">
                                        <div className="flex justify-between items-start mb-1">
                                            <span className="font-bold text-slate-700 italic text-xs truncate max-w-[120px] leading-none">
                                                {notif.motivo}
                                            </span>
                                            <div className="flex gap-2 items-center">
                                                {notif.estado === 'APROBADA' && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-6 px-2 text-[8px] font-black uppercase bg-emerald-100 text-emerald-600 hover:bg-emerald-200 border-none"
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
                                                <Badge variant={notif.estado === 'APROBADA' ? 'success' : 'error'} className="text-[9px] py-0">
                                                    {notif.estado}
                                                </Badge>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleMarcarVista(notif.id)}
                                            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 bg-white rounded-full shadow-sm text-slate-400 hover:text-slate-600"
                                        >
                                            <XCircle className="w-3 h-3" />
                                        </button>
                                        <p className="text-[10px] text-slate-400 mt-2 font-medium">Resolución: {format(new Date(notif.resuelto_at), "HH:mm")}</p>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    )}

                </div>
            </div>

            {/* Modal Nueva Reserva */}
            {isReservaModalOpen && (
                <NuevaReservaModal
                    isOpen={isReservaModalOpen}
                    onClose={() => setIsReservaModalOpen(false)}
                    onSuccess={() => {
                        setIsReservaModalOpen(false);
                        queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
                    }}
                />
            )}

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
