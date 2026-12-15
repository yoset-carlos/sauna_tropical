import type { ErrorApi } from '../../api/error';
// frontend/src/components/productos/AjusteStockModal.tsx
import { useState } from 'react';
import { Modal, Button, Input } from '../ui';
import { AlertCircle, Plus, Minus } from 'lucide-react';
import api from '../../api/axios.config';
import { useAuthStore } from '../../store/useAuthStore';
import toast from 'react-hot-toast';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    producto: { id: number; stock: number; nombre: string };
    onSuccess: () => void;
}

export function AjusteStockModal({ isOpen, onClose, producto, onSuccess }: Props) {
    const [cantidad, setCantidad] = useState('');
    const [accion, setAccion] = useState<'SUMAR' | 'RESTAR'>('SUMAR');
    const [motivo, setMotivo] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!cantidad || parseFloat(String(cantidad)) <= 0) return;

        setIsLoading(true);
        try {
            const userId = useAuthStore.getState().user?.id || 1;
            await api.post('/productos/ajuste-stock', {
                producto_id: producto.id,
                tipo_movimiento: accion === 'SUMAR' ? 'INGRESO' : 'SALIDA',
                cantidad: parseInt(String(cantidad)),
                motivo,
                usuario_id: userId
            });
            onSuccess();
            onClose();
        } catch (cause) {
            const error = cause as ErrorApi;
            console.error('Error al ajustar stock:', error);
            toast.error((typeof error.response?.data?.error === 'string' ? error.response.data.error : error.response?.data?.error?.message) || 'No se pudo ajustar el stock');
        } finally {
            setIsLoading(false);
        }
    };

    const stockResultante = accion === 'SUMAR'
        ? (parseInt(String(producto.stock)) + (parseInt(String(cantidad)) || 0))
        : (parseInt(String(producto.stock)) - (parseInt(String(cantidad)) || 0));

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Ajuste de inventario"
        >
            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="flex items-center justify-between rounded-[10px] bg-sauna-control p-4 ring-1 ring-sauna-border">
                    <div>
                        <p className="text-xs font-bold text-sauna-ink-muted uppercase">Producto</p>
                        <p className="font-bold text-sauna-ink">{producto.nombre}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs font-bold text-sauna-ink-muted uppercase">Stock Actual</p>
                        <p className="cifras text-2xl font-semibold text-sauna-ink">{producto.stock}</p>
                    </div>
                </div>

                <div className="space-y-4">
                    <p className="text-sm font-semibold text-sauna-ink-secondary">Acción a realizar</p>
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={() => setAccion('SUMAR')}
                            aria-pressed={accion === 'SUMAR'}
                            className={`flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-sauna-green ${accion === 'SUMAR' ? 'bg-sauna-green-soft text-sauna-green ring-1 ring-sauna-green/30' : 'bg-sauna-control text-sauna-ink-secondary hover:bg-sauna-border'}`}
                        >
                            <Plus className="size-4 shrink-0" />
                            <span>Agregar</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setAccion('RESTAR')}
                            aria-pressed={accion === 'RESTAR'}
                            className={`flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-sauna-danger ${accion === 'RESTAR' ? 'bg-sauna-danger-soft text-sauna-danger ring-1 ring-sauna-danger/30' : 'bg-sauna-control text-sauna-ink-secondary hover:bg-sauna-border'}`}
                        >
                            <Minus className="size-4 shrink-0" />
                            <span>Retirar</span>
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-sauna-ink-secondary">Cantidad</label>
                        <Input
                            type="text"
                            inputMode="numeric"
                            placeholder="0"
                            value={cantidad}
                            onChange={(e) => {
                                const val = e.target.value;
                                if (/^[0-9]*$/.test(val)) setCantidad(val);
                            }}
                            className="cifras text-center text-xl font-semibold"
                            required
                            autoFocus
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-sauna-ink-secondary">Stock Resultante</label>
                        <div className={`cifras flex min-h-10 items-center justify-center rounded-[10px] text-xl font-semibold ring-1 ring-sauna-border ${stockResultante < 0 ? 'bg-sauna-danger-soft text-sauna-danger' : 'bg-sauna-control text-sauna-ink'}`}>
                            {stockResultante}
                        </div>
                    </div>
                </div>

                <div className="space-y-2">
                    <label htmlFor="motivo-ajuste" className="text-sm font-semibold text-sauna-ink-secondary">Motivo del ajuste</label>
                    <textarea
                        id="motivo-ajuste"
                        name="motivo"
                        className="w-full rounded-[10px] border border-sauna-border-strong bg-sauna-control p-3 text-base text-sauna-ink outline-none placeholder:text-sauna-ink-muted focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/30 sm:text-sm"
                        rows={2}
                        placeholder="Ej. Ingreso por compra, Rotura, Error de conteo..."
                        value={motivo}
                        onChange={(e) => setMotivo(e.target.value)}
                        required
                    />
                </div>

                {stockResultante < 0 && (
                    <div role="alert" className="flex items-center gap-2 rounded-[10px] bg-sauna-danger-soft p-3 text-sm font-semibold text-sauna-danger ring-1 ring-sauna-danger/20">
                        <AlertCircle className="w-4 h-4" />
                        No se puede tener stock negativo
                    </div>
                )}

                <div className="flex flex-col-reverse gap-2 border-t border-sauna-border pt-4 sm:flex-row sm:justify-end">
                    <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={onClose} disabled={isLoading}>
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        className="w-full sm:w-auto"
                        variant={accion === 'SUMAR' ? 'primary' : 'danger'}
                        isLoading={isLoading}
                        disabled={stockResultante < 0 || !cantidad || !motivo}
                    >
                        Confirmar Ajuste
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
