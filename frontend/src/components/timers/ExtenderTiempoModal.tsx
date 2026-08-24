// frontend/src/components/timers/ExtenderTiempoModal.tsx
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, Hourglass, X, CheckCircle2 } from 'lucide-react';
import { Button, Card, Spinner } from '../ui';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';

interface Props {
    consumoId: number;
    servicioNombre: string;
    onClose: () => void;
}

const OPCIONES = [
    { minutos: 30, etiqueta: '+30 min', costo: 15.00 },
    { minutos: 60, etiqueta: '+1 hora', costo: 25.00 },
    { minutos: 90, etiqueta: '+1h 30min', costo: 35.00 },
];

export function ExtenderTiempoModal({ consumoId, servicioNombre, onClose }: Props) {
    const [selectedOpcion, setSelectedOpcion] = useState<number | null>(null);
    const queryClient = useQueryClient();

    const mutation = useMutation({
        mutationFn: (data: any) => api.post('/consumos/extender', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['timers'] });
            queryClient.invalidateQueries({ queryKey: ['activos'] });
            toast.success('Tiempo extendido correctamente');
            onClose();
        },
        onError: () => {
            toast.error('Error al extender el tiempo');
        }
    });

    const handleConfirm = () => {
        if (selectedOpcion === null) return;

        mutation.mutate({
            consumo_id: consumoId,
            minutos: OPCIONES[selectedOpcion].minutos,
            costo: OPCIONES[selectedOpcion].costo
        });
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[var(--sauna-overlay)] p-4">
            <Card className="max-w-md w-full p-0 overflow-hidden animate-in zoom-in duration-200 bg-sauna-surface">
                <div className="p-4 border-b border-sauna-border flex items-center justify-between bg-sauna-control">
                    <div className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-sauna-green" />
                        <h2 className="text-lg font-bold text-sauna-ink">Extender Tiempo</h2>
                    </div>
                    <button onClick={onClose} className="p-1 hover:bg-sauna-border rounded-full transition-colors">
                        <X className="w-5 h-5 text-sauna-ink-secondary" />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    <div>
                        <p className="text-xs font-bold text-sauna-ink-muted uppercase tracking-widest mb-1">Servicio</p>
                        <h3 className="text-xl font-black text-sauna-ink">{servicioNombre}</h3>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                        {OPCIONES.map((opc, idx) => (
                            <button
                                key={idx}
                                onClick={() => setSelectedOpcion(idx)}
                                className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${selectedOpcion === idx
                                    ? "border-sauna-green bg-sauna-green-soft shadow-md transform scale-[1.02]"
                                    : "border-sauna-border hover:border-sauna-green/20 hover:bg-sauna-control"
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-lg ${selectedOpcion === idx ? "bg-sauna-green text-sauna-on-accent" : "bg-sauna-control text-sauna-ink-muted"}`}>
                                        <Hourglass className="w-5 h-5" />
                                    </div>
                                    <div className="text-left">
                                        <p className={`font-bold ${selectedOpcion === idx ? "text-sauna-green" : "text-sauna-ink-secondary"}`}>{opc.etiqueta}</p>
                                        <p className="text-xs text-sauna-ink-secondary">Costo adicional previsto</p>
                                    </div>
                                </div>
                                <span className={`text-lg font-black ${selectedOpcion === idx ? "text-sauna-green" : "text-sauna-ink-muted"}`}>
                                    S/ {opc.costo.toFixed(2)}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="pt-4 border-t border-sauna-border flex gap-3">
                        <Button variant="secondary" className="flex-1" onClick={onClose}>
                            Cancelar
                        </Button>
                        <Button
                            variant="primary"
                            className="flex-1"
                            disabled={selectedOpcion === null || mutation.isPending}
                            onClick={handleConfirm}
                            icon={mutation.isPending ? <Spinner size="sm" /> : <CheckCircle2 className="w-4 h-4" />}
                        >
                            Confirmar
                        </Button>
                    </div>
                </div>
            </Card>
        </div>
    );
}
