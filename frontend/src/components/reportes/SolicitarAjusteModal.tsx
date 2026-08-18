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
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 p-6 rounded-[2rem] border border-emerald-100/50 flex gap-4 text-emerald-900 group transition-all duration-500 hover:shadow-xl hover:shadow-emerald-500/5">
                    <div className="bg-white p-3 rounded-2xl shadow-sm h-fit group-hover:scale-110 transition-transform duration-500">
                        <AlertCircle className="w-6 h-6 text-emerald-600" />
                    </div>
                    <div className="space-y-2">
                        <p className="text-sm font-medium leading-relaxed opacity-90">
                            Para garantizar la integridad de la caja, las correcciones sobre ventas cerradas requieren aprobación del administrador.
                        </p>
                        <div className="flex items-center gap-2 pt-1">
                            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400">Comprobante</span>
                            <span className="text-sm font-bold text-emerald-700 bg-emerald-100/50 px-2 py-0.5 rounded-lg">{comprobante}</span>
                        </div>
                    </div>
                </div>

                <div className="space-y-3">
                    <label className="text-sm font-black uppercase tracking-widest text-slate-500 ml-1">Motivo de la corrección</label>
                    <textarea
                        className="w-full p-5 rounded-[2rem] border-2 border-slate-100 bg-slate-50/50 focus:bg-white focus:border-emerald-400 focus:ring-4 focus:ring-emerald-500/10 min-h-[140px] text-sm font-bold text-slate-700 transition-all duration-300 placeholder:text-slate-300 outline-none"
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
                        className="text-slate-400 hover:text-slate-600"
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
