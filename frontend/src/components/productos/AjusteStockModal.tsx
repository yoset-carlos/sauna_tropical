// frontend/src/components/productos/AjusteStockModal.tsx
import { useState } from 'react';
import { Modal, Button, Input } from '../ui';
import { AlertCircle, Plus, Minus, MessageSquare } from 'lucide-react';
import api from '../../api/axios.config';
import { useAuthStore } from '../../store/useAuthStore';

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
            alert(error.response?.data?.error || 'Error al ajustar stock');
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
                <div className="bg-stone-50 p-4 rounded-xl border border-stone-100 flex items-center justify-between">
                    <div>
                        <p className="text-xs font-bold text-stone-400 uppercase">Producto</p>
                        <p className="font-bold text-stone-800">{producto.nombre}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs font-bold text-stone-400 uppercase">Stock Actual</p>
                        <p className="text-2xl font-black text-stone-900">{producto.stock}</p>
                    </div>
                </div>

                <div className="space-y-4">
                    <label className="text-sm font-bold text-stone-700">Acción a realizar</label>
                    <div className="grid grid-cols-2 gap-4">
                        <button
                            type="button"
                            onClick={() => setAccion('SUMAR')}
                            className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${accion === 'SUMAR' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-stone-100 bg-white text-stone-400 hover:border-stone-200'}`}
                        >
                            <Plus className="w-6 h-6" />
                            <span className="font-bold">Agregar Stock</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setAccion('RESTAR')}
                            className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${accion === 'RESTAR' ? 'border-red-500 bg-red-50 text-red-700' : 'border-stone-100 bg-white text-stone-400 hover:border-stone-200'}`}
                        >
                            <Minus className="w-6 h-6" />
                            <span className="font-bold">Retirar Stock</span>
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-stone-700">Cantidad</label>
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
                        <label className="text-sm font-bold text-stone-700">Stock Resultante</label>
                        <div className={`h-12 flex items-center justify-center rounded-xl font-black text-2xl ${stockResultante < 0 ? 'bg-red-100 text-red-600' : 'bg-stone-100 text-stone-800'}`}>
                            {stockResultante}
                        </div>
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700 flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-stone-400" />
                        Motivo del Ajuste
                    </label>
                    <textarea
                        className="w-full p-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 font-medium"
                        rows={2}
                        placeholder="Ej. Ingreso por compra, Rotura, Error de conteo..."
                        value={motivo}
                        onChange={(e) => setMotivo(e.target.value)}
                        required
                    />
                </div>

                {stockResultante < 0 && (
                    <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 text-xs font-bold animate-pulse">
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
                        className={`flex-1 ${accion === 'SUMAR' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'}`}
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
