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
            <form onSubmit={handleSubmit} className="space-y-8">
                <div className="bg-sauna-green-soft p-6 rounded-modal border border-sauna-green/20 flex gap-4 text-sauna-green group transition-colors duration-500 hover:shadow-xl">
                    <div className="bg-sauna-surface p-3 rounded-card shadow-sm h-fit group-hover:scale-110 transition-transform duration-500">
                        <AlertCircle className="w-6 h-6 text-sauna-green" />
                    </div>
                    <div className="space-y-2">
                        <p className="text-sm font-medium leading-relaxed opacity-90">
                            Para garantizar la integridad de la caja, las correcciones sobre ventas cerradas requieren aprobación del administrador.
                        </p>
                        <div className="flex items-center gap-2 pt-1">
                            <span className="text-2xs font-black uppercase tracking-wider text-sauna-green">Comprobante</span>
                            <span className="text-sm font-bold text-sauna-green bg-sauna-green-soft/50 px-2 py-0.5 rounded-control">{comprobante}</span>
                        </div>
                    </div>
                </div>

                <div className="space-y-3">
                    <label className="text-sm font-black uppercase tracking-widest text-sauna-ink-secondary ml-1">Motivo de la corrección</label>
                    <textarea
                        className="w-full p-5 rounded-modal border-2 border-sauna-border bg-sauna-control/50 focus:bg-sauna-surface focus:border-sauna-green focus:ring-4 focus:ring-sauna-green/10 min-h-[140px] text-sm font-bold text-sauna-ink-secondary transition-colors duration-300 placeholder:text-sauna-ink-muted outline-none"
                        placeholder="Describe el motivo del ajuste solicitado..."
                        value={motivo}
                        onChange={(e) => setMotivo(e.target.value)}
                        required
                    />
                </div>

                <div className="flex justify-end gap-3 pt-4">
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
                        className="min-w-[180px]"
                        disabled={!motivo.trim()}
                    >
                        Enviar Solicitud
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
