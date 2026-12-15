// frontend/src/components/reservas/CalendarioReservas.tsx
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import api from '../../api/axios.config';
import { Spinner, Badge } from '../ui';
import { Clock, User } from 'lucide-react';

interface Props {
    fecha: Date;
    onReservaClick: (reserva: React.ComponentProps<typeof import('./DetalleReservaModal').DetalleReservaModal>['reserva'] & {duracion_minutos:number}) => void;
    onSlotClick: (recursoId: number, hora: string) => void;
}

const HOURS = Array.from({ length: 26 }, (_, i) => {
    const hour = Math.floor(i / 2) + 9;
    const minutes = (i % 2) * 30;
    return `${hour.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
});

// Tipos de recursos permitidos para reservas
const TIPOS_PERMITIDOS_RESERVA = ['JACUZZI', 'SAUNA_FAMILIAR', 'SAUNA_PAREJA', 'DUCHA', 'SILLON'];

export function CalendarioReservas({ fecha, onReservaClick, onSlotClick }: Props) {
    const { data: recursos, isLoading } = useQuery({
        queryKey: ['calendario', format(fecha instanceof Date && !isNaN(fecha.getTime()) ? fecha : new Date(), 'yyyy-MM-dd')],
        queryFn: async () => {
            const res = await api.get(`/reservas/calendario?fecha=${format(fecha instanceof Date && !isNaN(fecha.getTime()) ? fecha : new Date(), 'yyyy-MM-dd')}`);
            const allRecursos = Array.isArray(res.data.data) ? res.data.data : [];
            // Filtrar solo los recursos permitidos para reservas
            return allRecursos.filter((r: { tipo: string }) => TIPOS_PERMITIDOS_RESERVA.includes(r.tipo));
        }
    });

    if (isLoading) return <div className="h-96 flex items-center justify-center"><Spinner size="lg" /></div>;

    return (
        <div className="bg-sauna-surface rounded-modal border border-sauna-border shadow-sm overflow-hidden flex">
            {/* Timeline */}
            <div className="w-20 border-r border-sauna-border bg-sauna-control/50 pt-14">
                {HOURS.map((hour) => (
                    <div key={hour} className="h-16 border-b border-sauna-border/50 flex items-start justify-center pt-2">
                        <span className="text-xs font-bold text-sauna-ink-muted">{hour}</span>
                    </div>
                ))}
            </div>

            {/* Resources Columns */}
            <div className="flex-1 flex overflow-x-auto">
                {!Array.isArray(recursos) ? null : recursos.map((recurso: { id: number; nombre: string; tipo: string; reservas: string }) => (
                    <div key={recurso.id} className="min-w-[200px] flex-1 border-r border-sauna-border last:border-r-0">
                        {/* Resource Header */}
                        <div className="h-14 bg-sauna-control border-b border-sauna-border flex flex-col items-center justify-center p-2 sticky top-0 z-10">
                            <span className="text-sm font-black text-sauna-ink uppercase tracking-tight">{recurso.nombre}</span>
                            <Badge variant="neutral" className="text-xs py-0 px-1 mt-1">{recurso.tipo}</Badge>
                        </div>

                        {/* Slots */}
                        <div className="relative">
                            {HOURS.map((hour) => (
                                <div
                                    key={hour}
                                    className="h-16 border-b border-sauna-border hover:bg-sauna-green-soft/20 cursor-pointer transition-colors"
                                    onClick={() => onSlotClick(recurso.id, hour)}
                                />
                            ))}

                            {/* Reservas Overlay */}
                            {Array.isArray(recurso.reservas) && recurso.reservas.map((reserva: React.ComponentProps<typeof import('./DetalleReservaModal').DetalleReservaModal>['reserva'] & {duracion_minutos:number}) => {
                                // Calcular posición y altura
                                const startParts = reserva.hora_inicio?.split(':') || ['0', '0'];
                                const startHour = parseInt(String(startParts[0])) || 0;
                                const startMin = parseInt(String(startParts[1])) || 0;

                                // Asegurar que el cálculo sea válido
                                const relativeHour = Math.max(0, startHour - 9);
                                const top = (relativeHour * 2 + (startMin / 30)) * 64;
                                const height = (parseInt(String(reserva.duracion_minutos)) || 30) / 30 * 64;

                                return (
                                    <div
                                        key={reserva.id}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onReservaClick(reserva);
                                        }}
                                        className={`absolute left-1 right-1 rounded-xl p-2 border shadow-sm transition-transform hover:scale-[1.02] cursor-pointer z-20 flex flex-col justify-between overflow-hidden
 ${reserva.estado === 'PENDIENTE' ? 'bg-sauna-warning-soft border-sauna-warning/20 text-sauna-warning' :
 reserva.estado === 'CONFIRMADA' ? 'bg-sauna-green-soft border-sauna-green/20 text-sauna-green' :
 reserva.estado === 'EN_USO' ? 'bg-sauna-info-soft border-sauna-info/20 text-sauna-info' :
 'bg-sauna-control border-sauna-border text-sauna-ink-secondary'}`}
                                        style={{ top: `${top}px`, height: `${height}px` }}
                                    >
                                        <div className="space-y-0.5">
                                            <div className="flex items-center gap-1">
                                                <User className="w-3 h-3 opacity-50" />
                                                <span className="text-xs font-black uppercase truncate">{reserva.cliente_nombre || 'Cliente'}</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Clock className="w-3 h-3 opacity-50" />
                                                <span className="text-xs font-bold">{reserva.hora_inicio?.substring(0, 5) || '--:--'} - {reserva.hora_fin?.substring(0, 5) || '--:--'}</span>
                                            </div>
                                        </div>

                                        {height > 50 && (
                                            <div className="flex items-center justify-between mt-1">
                                                <Badge variant="neutral" className="text-xs py-0 px-1 border-current">
                                                    {reserva.estado}
                                                </Badge>
                                                {(parseFloat(String(reserva.adelanto)) > 0) && (
                                                    <span className="text-xs font-black text-sauna-green">S/ {parseFloat(String(reserva.adelanto)).toFixed(0)}</span>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
