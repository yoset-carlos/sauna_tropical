import type { ErrorApi } from '../../api/error';
// frontend/src/components/reportes/SolicitarAjusteModal.tsx
import { useState } from 'react';
import { Modal, Button } from '../ui';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';
import { ShieldAlert, FileText } from 'lucide-react';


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
                motivo: motivo.trim(),
            });
            toast.success('Solicitud de ajuste enviada al administrador');
            onClose();
        } catch (cause) {
            const error = cause as ErrorApi;
            toast.error(error.response?.data?.error?.message || 'Error al enviar la solicitud');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Modal
            isOpen={!!ingresoId}
            onClose={onClose}
            title="Solicitud de Ajuste de Venta"
            size="md"
        >
            <form onSubmit={handleSubmit} className="space-y-5">
                {/* Banner de información de control */}
                <div className="flex gap-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-700 dark:text-amber-300">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20">
                        <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div className="space-y-1.5 text-xs sm:text-sm">
                        <p className="font-semibold leading-relaxed">
                            Para garantizar la cuadratura y seguridad de caja, toda corrección sobre ventas cerradas debe ser revisada y autorizada por la administración.
                        </p>
                        <div className="flex items-center gap-2 pt-1 font-mono text-xs font-bold">
                            <span className="text-sauna-ink-muted uppercase">Comprobante:</span>
                            <span className="rounded-lg bg-sauna-surface px-2.5 py-1 text-sauna-ink shadow-sm ring-1 ring-amber-500/30">
                                {comprobante || 'Sin código'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Campo de motivo */}
                <div className="space-y-2">
                    <label htmlFor="motivo-ajuste" className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sauna-ink-secondary">
                        <FileText className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Motivo o justificación del ajuste</span>
                    </label>
                    <textarea
                        id="motivo-ajuste"
                        name="motivo"
                        className="min-h-28 w-full rounded-xl border border-sauna-border bg-sauna-control p-3.5 text-sm font-medium text-sauna-ink outline-none transition-all placeholder:text-sauna-ink-muted focus:border-emerald-500 focus:bg-sauna-surface focus:ring-2 focus:ring-emerald-500/20"
                        placeholder="Detalla la razón del cambio (ej. error en medio de pago, producto marcado por equivocación, descuento omitido)..."
                        value={motivo}
                        onChange={(e) => setMotivo(e.target.value)}
                        required
                        autoFocus
                    />
                </div>

                {/* Acciones */}
                <div className="flex flex-col-reverse gap-2.5 border-t border-sauna-border pt-4 sm:flex-row sm:justify-end">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={onClose}
                        disabled={isLoading}
                    >
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        isLoading={isLoading}
                        disabled={!motivo.trim()}
                        className="sm:min-w-44"
                    >
                        Enviar al Administrador
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
