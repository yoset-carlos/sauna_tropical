import { useState } from 'react';
import { Modal, Button } from '../ui';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';
import { AlertCircle } from 'lucide-react';

interface Props {
    ingresoId: number | null;
    comprobante: string;
    onClose: () => void;
}

export function SolicitarAjusteModal({ ingresoId, comprobante, onClose }: Props) {
    const [motivo, setMotivo] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    if (!ingresoId) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!motivo.trim()) return;

        setIsLoading(true);
        try {
            await api.post('/solicitudes/crear', {
                ingreso_id: ingresoId,
                motivo: motivo
            });
            toast.success('Solicitud enviada al administrador');
            onClose();
        } catch (error: any) {
            toast.error(error.response?.data?.error?.message || 'Error al enviar solicitud');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Modal
            isOpen={!!ingresoId}
            onClose={onClose}
            title="Solicitar Ajuste"
        >
            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="flex gap-3 rounded-card bg-sauna-green-soft p-4 text-sauna-green">
                    <AlertCircle className="size-4 shrink-0" />
                    <div className="space-y-2">
                        <p className="text-sm font-medium">
                            Para garantizar la integridad de la caja, las correcciones sobre ventas cerradas requieren aprobación del administrador.
                        </p>
                        <div className="flex items-center gap-2 pt-1">
                            <span className="text-sm font-semibold text-sauna-green">Comprobante</span>
                            <span className="font-mono text-sm font-semibold text-sauna-green">{comprobante}</span>
                        </div>
                    </div>
                </div>

                <div className="space-y-2">
                    <label htmlFor="motivo-ajuste" className="text-sm font-semibold text-sauna-ink-secondary">Motivo de la corrección</label>
                    <textarea
                        id="motivo-ajuste"
                        name="motivo"
                        className="min-h-32 w-full rounded-control bg-sauna-control p-3 text-base text-sauna-ink ring-1 ring-sauna-border outline-none placeholder:text-sauna-ink-muted focus:ring-2 focus:ring-sauna-green sm:text-sm"
                        placeholder="Describe el motivo del ajuste solicitado..."
                        value={motivo}
                        onChange={(e) => setMotivo(e.target.value)}
                        required
                    />
                </div>

                <div className="flex flex-col-reverse gap-2 border-t border-sauna-border pt-4 sm:flex-row sm:justify-end">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={onClose}
                        disabled={isLoading}
                        className="text-sauna-ink-muted hover:text-sauna-ink-secondary"
                    >
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        isLoading={isLoading}
                        className="sm:min-w-44"
                        disabled={!motivo.trim()}
                    >
                        Enviar Solicitud
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
