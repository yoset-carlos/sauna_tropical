// frontend/src/components/productos/AjusteStockModal.tsx
import { useState } from 'react';
import { Modal, Button, Input } from '../ui';
import { AlertCircle, Plus, Minus, MessageSquare } from 'lucide-react';
import api from '../../api/axios.config';
import { useAuthStore } from '../../store/useAuthStore';
import toast from 'react-hot-toast';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    producto: any;
    onSuccess: () => void;
}

export function AjusteStockModal({ isOpen, onClose, producto, onSuccess }: Props) {
    const [cantidad, setCantidad] = useState('');
    const [accion, setAccion] = useState<'SUMAR' | 'RESTAR'>('SUMAR');
    const [motivo, setMotivo] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!cantidad || parseFloat(cantidad) <= 0) return;

        setIsLoading(true);
        try {
            const userId = useAuthStore.getState().user?.id || 1;
            await api.post('/productos/ajuste-stock', {
                producto_id: producto.id,
                tipo_movimiento: accion === 'SUMAR' ? 'INGRESO' : 'SALIDA',
                cantidad: parseInt(cantidad),
                motivo,
                usuario_id: userId
            });
            onSuccess();
            onClose();
        } catch (error: any) {
            console.error('Error al ajustar stock:', error);
            toast.error(error.response?.data?.error || 'No se pudo ajustar el stock');
        } finally {
            setIsLoading(false);
        }
    };

    const stockResultante = accion === 'SUMAR'
        ? (parseInt(producto.stock) + (parseInt(cantidad) || 0))
        : (parseInt(producto.stock) - (parseInt(cantidad) || 0));

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="⚖️ Ajuste Manual de Inventario"
        >
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="bg-sauna-control p-4 rounded-xl border border-sauna-border flex items-center justify-between">
                    <div>
                        <p className="text-xs font-bold text-sauna-ink-muted uppercase">Producto</p>
                        <p className="font-bold text-sauna-ink">{producto.nombre}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs font-bold text-sauna-ink-muted uppercase">Stock Actual</p>
                        <p className="text-2xl font-black text-sauna-ink">{producto.stock}</p>
                    </div>
                </div>

                <div className="space-y-4">
                    <label className="text-sm font-bold text-sauna-ink-secondary">Acción a realizar</label>
                    <div className="grid grid-cols-2 gap-4">
                        <button
                            type="button"
                            onClick={() => setAccion('SUMAR')}
                            className={`p-4 rounded-card border-2 transition-colors flex flex-col items-center gap-2 ${accion === 'SUMAR' ? 'border-sauna-green bg-sauna-green-soft text-sauna-green' : 'border-sauna-border bg-sauna-surface text-sauna-ink-muted hover:border-sauna-border'}`}
                        >
                            <Plus className="w-6 h-6" />
                            <span className="font-bold">Agregar Stock</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setAccion('RESTAR')}
                            className={`p-4 rounded-card border-2 transition-colors flex flex-col items-center gap-2 ${accion === 'RESTAR' ? 'border-sauna-danger bg-sauna-danger-soft text-sauna-danger' : 'border-sauna-border bg-sauna-surface text-sauna-ink-muted hover:border-sauna-border'}`}
                        >
                            <Minus className="w-6 h-6" />
                            <span className="font-bold">Retirar Stock</span>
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
                            className="text-2xl font-black text-center"
                            required
                            autoFocus
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-sauna-ink-secondary">Stock Resultante</label>
                        <div className={`h-12 flex items-center justify-center rounded-xl font-black text-2xl ${stockResultante < 0 ? 'bg-sauna-danger-soft text-sauna-danger' : 'bg-sauna-control text-sauna-ink'}`}>
                            {stockResultante}
                        </div>
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-bold text-sauna-ink-secondary flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-sauna-ink-muted" />
                        Motivo del Ajuste
                    </label>
                    <textarea
                        className="w-full p-3 rounded-xl border border-sauna-border focus:ring-2 focus:ring-sauna-green font-medium"
                        rows={2}
                        placeholder="Ej. Ingreso por compra, Rotura, Error de conteo..."
                        value={motivo}
                        onChange={(e) => setMotivo(e.target.value)}
                        required
                    />
                </div>

                {stockResultante < 0 && (
                    <div className="flex items-center gap-2 p-3 bg-sauna-danger-soft border border-sauna-danger/20 rounded-control text-sauna-danger text-xs font-bold animate-pulse">
                        <AlertCircle className="w-4 h-4" />
                        No se puede tener stock negativo
                    </div>
                )}

                <div className="flex gap-3 pt-4">
                    <Button type="button" variant="secondary" className="flex-1" onClick={onClose} disabled={isLoading}>
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        className={`flex-1 ${accion === 'SUMAR' ? 'bg-sauna-green hover:bg-sauna-green-hover' : 'bg-sauna-danger hover:bg-sauna-danger'}`}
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
