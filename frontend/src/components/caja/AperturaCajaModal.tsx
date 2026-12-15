// frontend/src/components/caja/AperturaCajaModal.tsx
import { useState } from 'react';
import { Modal, Button, Input } from '../ui';
import { DollarSign, MessageSquare } from 'lucide-react';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export function AperturaCajaModal({ isOpen, onClose, onSuccess }: Props) {
    const [monto, setMonto] = useState('');
    const [notas, setNotas] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const normalizedMonto = monto.replace(',', '.');
        if (!normalizedMonto || parseFloat(String(normalizedMonto)) < 0) return;

        setIsLoading(true);
        try {
            await api.post('/caja/abrir', {
                monto_inicial: parseFloat(String(normalizedMonto)),
                notas_apertura: notas
            });
            onSuccess();
            onClose();
        } catch (error) {
            console.error('Error al abrir caja:', error);
            const msg = (error as import('axios').AxiosError<{error?: {message?: string}}>).response?.data?.error?.message || (error as import('axios').AxiosError<{error?: {message?: string}}>).message || 'Error desconocido';
            toast.error(`No se pudo abrir la caja. ${msg}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Abrir sesión de caja">
            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="rounded-card bg-sauna-green-soft p-3 ring-1 ring-sauna-green/15">
                    <p className="text-sm text-sauna-green font-medium">
                        Ingrese el monto de efectivo inicial con el que comienza su turno (fondo de caja).
                    </p>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-bold text-sauna-ink-secondary flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        Monto Inicial (S/)
                    </label>
                    <Input
                        type="text"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={monto}
                        onChange={(e) => {
                            const val = e.target.value;
                            if (/^[0-9.,]*$/.test(val)) setMonto(val);
                        }}
                        className="cifras text-xl font-bold"
                        required
                        autoFocus
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-bold text-sauna-ink-secondary flex items-center gap-2">
                        <MessageSquare className="w-4 h-4" />
                        Notas (Opcional)
                    </label>
                    <textarea
                        className="w-full rounded-control bg-sauna-control p-3 text-base font-medium text-sauna-ink ring-1 ring-sauna-border-strong outline-none focus:ring-2 focus:ring-sauna-green sm:text-sm"
                        rows={3}
                        placeholder="Ej. Cambio de turno, fondo estándar..."
                        value={notas}
                        onChange={(e) => setNotas(e.target.value)}
                    />
                </div>

                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                    <Button
                        type="button"
                        variant="secondary"
                        className="sm:min-w-28"
                        onClick={onClose}
                        disabled={isLoading}
                    >
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        className="sm:min-w-28"
                        isLoading={isLoading}
                        disabled={!monto}
                    >
                        Abrir caja
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
