// frontend/src/components/caja/RegistroEgresoModal.tsx
import { useState } from 'react';
import { Modal, Button, Input } from '../ui';
import { MinusCircle, Tag, MessageSquare } from 'lucide-react';
import api from '../../api/axios.config';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

const CATEGORIES = [
    { id: 'COMPRAS', label: 'Compras (Insumos)' },
    { id: 'SERVICIOS', label: 'Servicios de Local' },
    { id: 'SUELDOS', label: 'Pagos / Sueldos' },
    { id: 'MANTENIMIENTO', label: 'Mantenimiento' },
    { id: 'OTROS', label: 'Otros Gastos' },
];

export function RegistroEgresoModal({ isOpen, onClose, onSuccess }: Props) {
    const [monto, setMonto] = useState('');
    const [concepto, setConcepto] = useState('');
    const [categoria, setCategoria] = useState('OTROS');
    const [notas, setNotas] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!monto || !concepto) return;

        setIsLoading(true);
        try {
            await api.post('/caja/egreso', {
                monto: parseFloat(monto.replace(',', '.')),
                concepto,
                categoria,
                notas
            });
            onSuccess();
            onClose();
            // Reset form
            setMonto('');
            setConcepto('');
            setCategoria('OTROS');
            setNotas('');
        } catch (error: any) {
            console.error('Error al registrar egreso:', error);
            alert(error.response?.data?.error || 'Error al registrar egreso');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="💸 Registrar Egreso de Efectivo">
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="bg-red-50 p-4 rounded-xl border border-red-100 flex items-start gap-3">
                    <MinusCircle className="w-5 h-5 text-red-600 mt-0.5" />
                    <p className="text-sm text-red-800 font-medium">
                        Use este formulario para registrar cualquier salida de efectivo de la caja (pagos a proveedores, gastos menores, etc).
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-2">
                        <label className="text-sm font-bold text-stone-700">Concepto / Motivo</label>
                        <Input
                            placeholder="Ej. Pago de luz, Compra de botellones de agua..."
                            value={concepto}
                            onChange={(e) => setConcepto(e.target.value)}
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-bold text-stone-700 flex items-center gap-2">
                            <Tag className="w-4 h-4" />
                            Categoría
                        </label>
                        <select
                            className="w-full p-2.5 rounded-xl border border-stone-200 focus:ring-2 focus:ring-red-500 font-medium bg-white"
                            value={categoria}
                            onChange={(e) => setCategoria(e.target.value)}
                        >
                            {CATEGORIES.map(cat => (
                                <option key={cat.id} value={cat.id}>{cat.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-bold text-stone-700">Monto (S/)</label>
                        <Input
                            type="text"
                            inputMode="decimal"
                            placeholder="0.00"
                            value={monto}
                            onChange={(e) => {
                                const val = e.target.value;
                                if (/^[0-9.,]*$/.test(val)) setMonto(val);
                            }}
                            className="font-bold text-red-600 focus:ring-red-500"
                            required
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700 flex items-center gap-2">
                        <MessageSquare className="w-4 h-4" />
                        Notas adicionales (Opcional)
                    </label>
                    <textarea
                        className="w-full p-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-red-500 font-medium"
                        rows={2}
                        placeholder="Nro de recibo, nombre de proveedor..."
                        value={notas}
                        onChange={(e) => setNotas(e.target.value)}
                    />
                </div>

                <div className="flex gap-3 pt-4">
                    <Button
                        type="button"
                        variant="secondary"
                        className="flex-1"
                        onClick={onClose}
                        disabled={isLoading}
                    >
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        className="flex-1 bg-red-600 hover:bg-red-700"
                        isLoading={isLoading}
                    >
                        Registrar Gasto
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
