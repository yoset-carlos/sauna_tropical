type Reserva = React.ComponentProps<typeof DetalleReservaModal>['reserva'] & {
    id: number;
    hora_inicio: string;
    duracion_minutos: number;
    cliente_nombre: string;
    codigo: string;
    recurso_tipo: string;
    recurso_nombre: string;
    estado: string;
    adelanto: string;
    adelanto_metodo: string;
}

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
import { useConfirmacion } from '../components/ui';

export default function ReservasPage() {
    const queryClient = useQueryClient();
    const confirmar = useConfirmacion();
    const [viewMode, setViewMode] = useState<'CALENDAR' | 'LIST'>('CALENDAR');
    const [selectedDate, setSelectedDate] = useState(startOfToday());
    const [isNewModalOpen, setIsNewModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [selectedReserva, setSelectedReserva] = useState<Reserva | null>(null);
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

    const openDetails = (reserva: Reserva) => {
        setSelectedReserva(reserva);
        setIsDetailModalOpen(true);
    };

    const handleSlotClick = (recursoId: number, hora: string) => {
        setPreselectInfo({ recursoId: String(recursoId), hora });
        setIsNewModalOpen(true);
    };

    const handleDelete = async (id: number) => {
        const { ok } = await confirmar({
            titulo: 'Eliminar esta reserva',
            descripcion: 'No se puede deshacer.',
            tono: 'peligro',
            textoConfirmar: 'Eliminar reserva',
        });
        if (!ok) return;

        try {
            await api.post(`/reservas/delete?id=${id}`);
            toast.success('Reserva eliminada');
            queryClient.invalidateQueries({ queryKey: ['reservas'] });
        } catch {
            toast.error('Error al eliminar la reserva');
        }
    };

    return (
        <div className="space-y-6 pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:flex-wrap md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-sauna-ink leading-tight">Gestión de Reservas</h1>
                    <p className="text-sauna-ink-secondary font-medium">Control de agendas y ocupación de recursos</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <div className="bg-sauna-control p-1 rounded-card flex">
                        <button
                            onClick={() => setViewMode('CALENDAR')}
                            className={`p-2 px-4 rounded-xl flex items-center gap-2 transition-colors ${viewMode === 'CALENDAR' ? 'bg-sauna-accent-soft shadow-sm text-sauna-accent font-bold' : 'text-sauna-ink-secondary hover:text-sauna-ink-secondary'}`}
                        >
                            <LayoutGrid className="w-4 h-4" />
                            <span className="text-sm uppercase tracking-widest font-black">Calendario</span>
                        </button>
                        <button
                            onClick={() => setViewMode('LIST')}
                            className={`p-2 px-4 rounded-xl flex items-center gap-2 transition-colors ${viewMode === 'LIST' ? 'bg-sauna-accent-soft shadow-sm text-sauna-accent font-bold' : 'text-sauna-ink-secondary hover:text-sauna-ink-secondary'}`}
                        >
                            <List className="w-4 h-4" />
                            <span className="text-sm uppercase tracking-widest font-black">Lista</span>
                        </button>
                    </div>
                    <Button
                        variant="primary"
                        onClick={() => {
                            setPreselectInfo({});
                            setIsNewModalOpen(true);
                        }}
                        className="bg-sauna-green hover:bg-sauna-green-hover gap-2 shadow-lg"
                    >
                        <Plus className="w-4 h-4" />
                        Nueva Reserva
                    </Button>
                </div>
            </div>

            {(errorList) && (
                <Card className="p-8 border-sauna-danger/20 bg-sauna-danger-soft text-center space-y-3">
                    <div className="w-12 h-12 bg-sauna-danger-soft text-sauna-danger rounded-full flex items-center justify-center mx-auto">
                        <AlertCircle className="w-6 h-6" />
                    </div>
                    <h3 className="font-bold text-sauna-danger">Error al cargar las reservas</h3>
                    <p className="text-sm text-sauna-danger">Hubo un problema al conectar con el servidor. Por favor, intenta recargar la página.</p>
                    <Button variant="secondary" onClick={() => refetch()} size="sm">Reintentar</Button>
                </Card>
            )}

            {/* Date Selector */}
            <Card className="p-4 border-sauna-border shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={handlePrevDay}>
                            <ChevronLeft className="w-4 h-4" />
                        </Button>
                        <Button variant="accent" size="sm" onClick={handleToday} className="font-bold">
                            Hoy
                        </Button>
                        <Button variant="secondary" size="sm" onClick={handleNextDay}>
                            <ChevronRight className="w-4 h-4" />
                        </Button>
                    </div>

                    <h2 className="text-xl font-black text-sauna-ink capitalize">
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
                <Card className="overflow-hidden border-sauna-border">
                    <DataTable
                        rows={Array.isArray(reservas) ? reservas : []}
                        rowKey={(r: Reserva, i: number) => r?.id ?? i}
                        minWidth="820px"
                        tbodyClassName="divide-y divide-sauna-border"
                        empty={
                            <div className="p-12 text-center text-sauna-ink-muted font-medium">
                                {isLoadingList ? <Spinner size="sm" /> : 'No hay reservas registradas para este día.'}
                            </div>
                        }
                        columns={[
                            {
                                key: 'hora',
                                header: 'Hora',
                                align: 'center',
                                mobile: 'meta',
                                cell: (r: Reserva) => (
                                    <div className="flex flex-col">
                                        <span className="font-black text-sauna-ink">{r?.hora_inicio?.substring(0, 5) || '--:--'}</span>
                                        <span className="text-xs text-sauna-ink-muted uppercase font-bold">{r?.duracion_minutos || 0} min</span>
                                    </div>
                                ),
                            },
                            {
                                key: 'cliente',
                                header: 'Cliente',
                                mobile: 'title',
                                cell: (r: Reserva) => (
                                    <div>
                                        <p className="font-bold text-sauna-ink leading-none">{r?.cliente_nombre || 'N/A'}</p>
                                        <p className="text-sm text-sauna-ink-muted mt-1">{r?.codigo || '-'}</p>
                                    </div>
                                ),
                            },
                            {
                                key: 'recurso',
                                header: 'Recurso',
                                cell: (r: Reserva) => (
                                    <div className="flex items-center gap-2 flex-wrap justify-end md:justify-start">
                                        <Badge variant="neutral" className="bg-sauna-green-soft text-sauna-green border-sauna-green/20">
                                            {r?.recurso_tipo || 'Servicio'}
                                        </Badge>
                                        <span className="text-sm font-semibold text-sauna-ink-secondary">{r?.recurso_nombre || '-'}</span>
                                    </div>
                                ),
                            },
                            {
                                key: 'estado',
                                header: 'Estado',
                                align: 'center',
                                cell: (r: Reserva) => (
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
                                cell: (r: Reserva) => parseFloat(String(r?.adelanto || '0')) > 0 ? (
                                    <div className="flex flex-col items-end">
                                        <span className="font-bold text-sauna-green">S/ {parseFloat(String(r?.adelanto || '0')).toFixed(2)}</span>
                                        <span className="text-xs text-sauna-ink-muted font-bold">{r?.adelanto_metodo || 'EFECTIVO'}</span>
                                    </div>
                                ) : (
                                    <span className="text-sauna-ink-muted">S/ 0.00</span>
                                ),
                            },
                            {
                                key: 'acciones',
                                header: 'Acciones',
                                align: 'right',
                                mobile: 'actions',
                                cell: (r: Reserva) => (
                                    <div className="flex items-center justify-end gap-2 px-2">
                                        {(r?.estado === 'CANCELADA' || r?.estado === 'NO_SHOW') && (
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDelete(r.id);
                                                }}
                                                className="text-sauna-danger hover:text-sauna-danger hover:bg-sauna-danger-soft border-sauna-danger/20 transition-colors shadow-sm"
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
                        queryClient.invalidateQueries({ queryKey: ['reservas'] });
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
                        queryClient.invalidateQueries({ queryKey: ['reservas'] });
                        setIsDetailModalOpen(false);
                    }}
                />
            )}
        </div>
    );
}
