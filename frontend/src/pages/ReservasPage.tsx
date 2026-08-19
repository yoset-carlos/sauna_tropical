// frontend/src/pages/ReservasPage.tsx
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
    Plus,
    ChevronLeft,
    ChevronRight,
    MoreVertical,
    LayoutGrid,
    List,
    AlertCircle,
    Trash2
} from 'lucide-react';
import { Card, Spinner, Badge, Button, DataTable } from '../components/ui';
import api from '../api/axios.config';
import toast from 'react-hot-toast';
import { format, addDays, subDays, startOfToday } from 'date-fns';
import { es } from 'date-fns/locale';

// Componentes
import { CalendarioReservas } from '../components/reservas/CalendarioReservas';
import { NuevaReservaModal } from '../components/reservas/NuevaReservaModal';
import { DetalleReservaModal } from '../components/reservas/DetalleReservaModal';

export default function ReservasPage() {
    const queryClient = useQueryClient();
    const [viewMode, setViewMode] = useState<'CALENDAR' | 'LIST'>('CALENDAR');
    const [selectedDate, setSelectedDate] = useState(startOfToday());
    const [isNewModalOpen, setIsNewModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [selectedReserva, setSelectedReserva] = useState<any>(null);
    const [preselectInfo, setPreselectInfo] = useState<{ recursoId?: string, hora?: string }>({});

    // 1. Obtener Reservas del día
    const { data: reservas, isLoading: isLoadingList, error: errorList, refetch } = useQuery({
        queryKey: ['reservas', format(selectedDate instanceof Date && !isNaN(selectedDate.getTime()) ? selectedDate : new Date(), 'yyyy-MM-dd')],
        queryFn: async () => {
            const res = await api.get(`/reservas?fecha=${format(selectedDate instanceof Date && !isNaN(selectedDate.getTime()) ? selectedDate : new Date(), 'yyyy-MM-dd')}`);
            return res.data.data;
        }
    });

    const handlePrevDay = () => setSelectedDate(subDays(selectedDate || new Date(), 1));
    const handleNextDay = () => setSelectedDate(addDays(selectedDate || new Date(), 1));
    const handleToday = () => setSelectedDate(startOfToday());

    const openDetails = (reserva: any) => {
        setSelectedReserva(reserva);
        setIsDetailModalOpen(true);
    };

    const handleSlotClick = (recursoId: number, hora: string) => {
        setPreselectInfo({ recursoId: String(recursoId), hora });
        setIsNewModalOpen(true);
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm('¿Estás seguro de que deseas eliminar esta reserva? Esta acción no se puede deshacer.')) return;

        try {
            await api.post(`/reservas/delete?id=${id}`);
            toast.success('Reserva eliminada');
            queryClient.invalidateQueries({ queryKey: ['reservas'] });
        } catch (err) {
            toast.error('Error al eliminar la reserva');
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500 pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-stone-900 leading-tight">Gestión de Reservas</h1>
                    <p className="text-stone-500 font-medium">Control de agendas y ocupación de recursos</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="bg-stone-100 p-1 rounded-2xl flex">
                        <button
                            onClick={() => setViewMode('CALENDAR')}
                            className={`p-2 px-4 rounded-xl flex items-center gap-2 transition-all ${viewMode === 'CALENDAR' ? 'bg-white shadow-sm text-emerald-600 font-bold' : 'text-stone-500 hover:text-stone-700'}`}
                        >
                            <LayoutGrid className="w-4 h-4" />
                            <span className="text-xs uppercase tracking-widest font-black">Calendario</span>
                        </button>
                        <button
                            onClick={() => setViewMode('LIST')}
                            className={`p-2 px-4 rounded-xl flex items-center gap-2 transition-all ${viewMode === 'LIST' ? 'bg-white shadow-sm text-emerald-600 font-bold' : 'text-stone-500 hover:text-stone-700'}`}
                        >
                            <List className="w-4 h-4" />
                            <span className="text-xs uppercase tracking-widest font-black">Lista</span>
                        </button>
                    </div>
                    <Button
                        variant="primary"
                        onClick={() => {
                            setPreselectInfo({});
                            setIsNewModalOpen(true);
                        }}
                        className="bg-emerald-600 hover:bg-emerald-700 gap-2 shadow-lg shadow-emerald-600/20"
                    >
                        <Plus className="w-4 h-4" />
                        Nueva Reserva
                    </Button>
                </div>
            </div>

            {(errorList) && (
                <Card className="p-8 border-red-100 bg-red-50 text-center space-y-3">
                    <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
                        <AlertCircle className="w-6 h-6" />
                    </div>
                    <h3 className="font-bold text-red-900">Error al cargar las reservas</h3>
                    <p className="text-sm text-red-600">Hubo un problema al conectar con el servidor. Por favor, intenta recargar la página.</p>
                    <Button variant="secondary" onClick={() => refetch()} size="sm">Reintentar</Button>
                </Card>
            )}

            {/* Date Selector */}
            <Card className="p-4 border-stone-100 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={handlePrevDay}>
                            <ChevronLeft className="w-4 h-4" />
                        </Button>
                        <Button variant="secondary" size="sm" onClick={handleToday} className="font-bold">
                            Hoy
                        </Button>
                        <Button variant="secondary" size="sm" onClick={handleNextDay}>
                            <ChevronRight className="w-4 h-4" />
                        </Button>
                    </div>

                    <h2 className="text-xl font-black text-stone-800 capitalize">
                        {selectedDate instanceof Date && !isNaN(selectedDate.getTime())
                            ? format(selectedDate, "EEEE, d 'de' MMMM", { locale: es })
                            : 'Fecha Inválida'}
                    </h2>

                    {/* Espaciador para centrar el título; en móvil sobra porque la barra envuelve */}
                    <div className="hidden sm:block w-24"></div>
                </div>
            </Card>

            {/* Main Content */}
            {isLoadingList ? (
                <div className="h-96 flex items-center justify-center">
                    <Spinner size="lg" />
                </div>
            ) : viewMode === 'CALENDAR' ? (
                <CalendarioReservas
                    fecha={selectedDate}
                    onReservaClick={openDetails}
                    onSlotClick={handleSlotClick}
                />
            ) : (
                <Card className="overflow-hidden border-stone-100">
                    <DataTable
                        rows={Array.isArray(reservas) ? reservas : []}
                        rowKey={(r: any, i: number) => r?.id ?? i}
                        minWidth="820px"
                        theadRowClassName="bg-stone-50 border-b border-stone-100"
                        tbodyClassName="divide-y divide-stone-50"
                        rowClassName="hover:bg-emerald-50/30 transition-colors group"
                        headerCellClassName="p-4 text-xs font-bold text-stone-400 uppercase tracking-widest"
                        bodyCellClassName="p-4"
                        empty={
                            <div className="p-12 text-center text-stone-400 font-medium">
                                {isLoadingList ? <Spinner size="sm" /> : 'No hay reservas registradas para este día.'}
                            </div>
                        }
                        columns={[
                            {
                                key: 'hora',
                                header: 'Hora',
                                align: 'center',
                                mobile: 'meta',
                                cell: (r: any) => (
                                    <div className="flex flex-col">
                                        <span className="font-black text-stone-900">{r?.hora_inicio?.substring(0, 5) || '--:--'}</span>
                                        <span className="text-[10px] text-stone-400 uppercase font-bold">{r?.duracion_minutos || 0} min</span>
                                    </div>
                                ),
                            },
                            {
                                key: 'cliente',
                                header: 'Cliente',
                                mobile: 'title',
                                cell: (r: any) => (
                                    <div>
                                        <p className="font-bold text-stone-900 leading-none">{r?.cliente_nombre || 'N/A'}</p>
                                        <p className="text-xs text-stone-400 mt-1">{r?.codigo || '-'}</p>
                                    </div>
                                ),
                            },
                            {
                                key: 'recurso',
                                header: 'Recurso',
                                cell: (r: any) => (
                                    <div className="flex items-center gap-2 flex-wrap justify-end md:justify-start">
                                        <Badge variant="neutral" className="bg-emerald-50 text-emerald-700 border-emerald-100">
                                            {r?.recurso_tipo || 'Servicio'}
                                        </Badge>
                                        <span className="text-sm font-semibold text-stone-600">{r?.recurso_nombre || '-'}</span>
                                    </div>
                                ),
                            },
                            {
                                key: 'estado',
                                header: 'Estado',
                                align: 'center',
                                cell: (r: any) => (
                                    <Badge
                                        variant={
                                            r?.estado === 'CONFIRMADA' ? 'success' :
                                                r?.estado === 'PENDIENTE' ? 'warning' :
                                                    r?.estado === 'CANCELADA' ? 'error' :
                                                        r?.estado === 'EN_USO' ? 'info' : 'neutral'
                                        }
                                    >
                                        {r?.estado || 'DESCONOCIDO'}
                                    </Badge>
                                ),
                            },
                            {
                                key: 'adelanto',
                                header: 'Adelanto',
                                align: 'right',
                                cell: (r: any) => parseFloat(r?.adelanto || '0') > 0 ? (
                                    <div className="flex flex-col items-end">
                                        <span className="font-bold text-emerald-600">S/ {parseFloat(r?.adelanto || '0').toFixed(2)}</span>
                                        <span className="text-[10px] text-stone-400 font-bold">{r?.adelanto_metodo || 'EFECTIVO'}</span>
                                    </div>
                                ) : (
                                    <span className="text-stone-300">S/ 0.00</span>
                                ),
                            },
                            {
                                key: 'acciones',
                                header: 'Acciones',
                                align: 'right',
                                mobile: 'actions',
                                cell: (r: any) => (
                                    <div className="flex items-center justify-end gap-2 px-2">
                                        {(r?.estado === 'CANCELADA' || r?.estado === 'NO_SHOW') && (
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDelete(r.id);
                                                }}
                                                className="text-red-500 hover:text-red-700 hover:bg-red-50 border-red-50 transition-all shadow-sm"
                                                title="Eliminar definitiva"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </Button>
                                        )}
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => openDetails(r)}
                                            className="opacity-100 md:opacity-0 md:group-hover:opacity-100"
                                        >
                                            <MoreVertical className="w-4 h-4" />
                                        </Button>
                                    </div>
                                ),
                            },
                        ]}
                    />
                </Card>
            )}

            {/* Modales */}
            {isNewModalOpen && (
                <NuevaReservaModal
                    isOpen={isNewModalOpen}
                    onClose={() => {
                        setIsNewModalOpen(false);
                        setPreselectInfo({});
                    }}
                    initialDate={selectedDate}
                    initialRecursoId={preselectInfo.recursoId}
                    initialHora={preselectInfo.hora}
                    onSuccess={() => {
                        // Reservar con el cliente ya dentro abre además su
                        // cuenta, así que Cuentas Activas también se queda vieja.
                        queryClient.invalidateQueries({ queryKey: ['reservas'] });
                        queryClient.invalidateQueries({ queryKey: ['activos'] });
                        queryClient.invalidateQueries({ queryKey: ['timers'] });
                        setIsNewModalOpen(false);
                        setPreselectInfo({});
                    }}
                />
            )}

            {isDetailModalOpen && selectedReserva && (
                <DetalleReservaModal
                    isOpen={isDetailModalOpen}
                    onClose={() => {
                        setIsDetailModalOpen(false);
                        setSelectedReserva(null);
                    }}
                    reserva={selectedReserva}
                    onSuccess={() => {
                        /*
                         * El check-in de una reserva ABRE UNA CUENTA
                         * (`POST /ingresos`). Sin invalidar `activos`, el card
                         * del cliente no salía en Cuentas Activas hasta que
                         * saltara el refresco de 15 segundos.
                         */
                        queryClient.invalidateQueries({ queryKey: ['reservas'] });
                        queryClient.invalidateQueries({ queryKey: ['activos'] });
                        queryClient.invalidateQueries({ queryKey: ['timers'] });
                        setIsDetailModalOpen(false);
                    }}
                />
            )}
        </div>
    );
}
