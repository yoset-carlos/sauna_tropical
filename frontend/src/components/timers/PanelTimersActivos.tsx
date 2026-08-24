import { useState } from 'react';
import { Clock, Trash2 } from 'lucide-react';
import { Card } from '../ui';
import api from '../../api/axios.config';
import { ServicioTimer } from './ServicioTimer';
import { ExtenderTiempoModal } from './ExtenderTiempoModal';
import { AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useTimers, type TimerActivo } from '../../context/TimerContext';
import { useConfirmacion } from '../ui';

export function PanelTimersActivos() {
    const { timers, refreshTimers } = useTimers();
    const confirmar = useConfirmacion();
    const [extenderId, setExtenderId] = useState<number | null>(null);
    const [extenderNombre, setExtenderNombre] = useState<string>('');


    const handleExtender = (timer: TimerActivo) => {
        setExtenderId(timer.consumo_id);
        setExtenderNombre(timer.producto_nombre);
    };

    const handleIniciar = async (timer: TimerActivo) => {
        try {
            await api.post('/consumos/iniciar-servicio', { consumo_id: timer.consumo_id });
            toast.success('Servicio iniciado');
            refreshTimers();
        } catch (error: any) {
            console.error('Error starting timer', error);
            const msg = error.response?.data?.error?.message || 'Error al iniciar el servicio';
            toast.error(msg);
        }
    };

    const handleDelete = async (timer: TimerActivo) => {
        const { ok } = await confirmar({
            titulo: `Eliminar ${timer.producto_nombre}`,
            descripcion: 'El servicio deja de contar y se quita de la cuenta.',
            tono: 'peligro',
            textoConfirmar: 'Eliminar servicio',
        });
        if (!ok) return;

        try {
            await api.post('/consumos/delete', { id: timer.consumo_id });
            toast.success('Servicio eliminado correctamente');
            refreshTimers();
        } catch (error: any) {
            console.error('Error deleting timer', error);
            const msg = error.response?.data?.error?.message || 'Error al eliminar el servicio';
            toast.error(msg);
        }
    };

    if (timers.length === 0) return null;

    return (
        <Card
            className={`p-4 sombra-flotante transition-colors duration-200 bg-sauna-elevated border border-sauna-border`}
        >
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Clock className={`w-5 h-5 text-sauna-green`} />
                    <h3 className={`font-black uppercase tracking-tight text-base text-sauna-ink`}>Servicios Activos</h3>
                </div>
                <span className={`bg-sauna-green-soft text-sauna-green text-xs font-black px-2 py-0.5 rounded-full`}>
                    {timers.length} EN CURSO
                </span>
            </div>

            <div className="space-y-2">
                {timers.map((timer) => {
                    const isPendiente = timer.estado === 'PENDIENTE';
                    return (
                        <div
                            key={timer.id}
                            className={`group relative flex items-center justify-between p-3 rounded-card transition-all border
                                ${isPendiente ? 'bg-sauna-control border-sauna-border' :
                                    timer.vencido ? 'bg-sauna-danger-soft border-sauna-danger/20' :
                                        timer.minutos_restantes <= 5 ? 'bg-sauna-warning-soft border-sauna-warning/20' :
                                            timer.minutos_restantes <= 10 ? 'bg-sauna-warning-soft border-sauna-warning/20' :
                                                'bg-sauna-control border-sauna-border'
                                } hover:scale-[1.01]`}
                        >
                            <div className="flex items-center gap-3">
                                <div className={`w-2 h-2 rounded-full ${isPendiente ? 'bg-sauna-ink-muted' :
                                    timer.vencido ? 'bg-sauna-danger animate-pulse' :
                                        timer.minutos_restantes <= 5 ? 'bg-sauna-warning animate-bounce' :
                                            timer.minutos_restantes <= 10 ? 'bg-sauna-warning' : 'bg-sauna-green'
                                    }`} />
                                <div>
                                    <p className={`text-sm font-black leading-none mb-1 text-sauna-ink`}>
                                        {timer.producto_nombre}
                                        {isPendiente && <span className="text-2xs ml-2 text-sauna-ink-secondary font-normal uppercase bg-sauna-border px-1 rounded">No Iniciado</span>}
                                    </p>
                                    <p className={`text-xs font-black uppercase mb-0.5 text-sauna-green`}>{timer.cliente_nombre}</p>
                                    {!isPendiente && (
                                        <p className={`text-xs font-bold uppercase text-sauna-ink-muted`}>Fin: {timer.hora_fin_estimada.substring(11, 16)}</p>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                {isPendiente ? (
                                    <button
                                        onClick={() => handleIniciar(timer)}
                                        className="h-8 px-3 rounded-control bg-sauna-green hover:bg-sauna-green-hover text-sauna-on-accent text-xs font-bold uppercase shadow-sm transition-colors flex items-center gap-1"
                                    >
                                        <Clock className="w-3 h-3" /> Iniciar
                                    </button>
                                ) : (
                                    <ServicioTimer
                                        consumoId={timer.consumo_id}
                                        showLabel={false}
                                        className={`text-xs font-black`}
                                        onClick={() => handleExtender(timer)}
                                    />
                                )}

                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete(timer);
                                    }}
                                    className={`p-2 rounded-control transition-colors text-sauna-ink-muted hover:text-sauna-danger hover:bg-sauna-danger-soft`}
                                    title="Eliminar servicio"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            <AnimatePresence>
                {extenderId && (
                    <ExtenderTiempoModal
                        consumoId={extenderId}
                        servicioNombre={extenderNombre}
                        onClose={() => {
                            setExtenderId(null);
                            refreshTimers();
                        }}
                    />
                )}
            </AnimatePresence>
        </Card>
    );
}
