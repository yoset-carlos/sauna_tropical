// frontend/src/components/caja/RegistroMovimientoModal.tsx
import { useState, useEffect } from 'react';
import { Modal, Button, Input } from '../ui';
import { MinusCircle, PlusCircle, Tag, MessageSquare } from 'lucide-react';
import api from '../../api/axios.config';
import { useAuthStore } from '../../store/useAuthStore';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    tipo: 'INGRESO' | 'EGRESO';
}

const CATEGORIES_EGRESO = [
    { id: 'COMPRAS', label: 'Compras (Insumos)' },
    { id: 'SERVICIOS', label: 'Servicios de Local' },
    { id: 'SUELDOS', label: 'Pagos / Sueldos' },
    { id: 'MANTENIMIENTO', label: 'Mantenimiento' },
    { id: 'OTROS', label: 'Otros Gastos' },
];

const CATEGORIES_INGRESO = [
    { id: 'APORTE', label: 'Aporte de Capital' },
    { id: 'CAJA_CHICA', label: 'Reposición Caja Chica' },
    { id: 'OTROS', label: 'Otros Ingresos' },
];

export function RegistroMovimientoModal({ isOpen, onClose, onSuccess, tipo }: Props) {
    const [monto, setMonto] = useState('');
    const [concepto, setConcepto] = useState('');
    // Use clear default logic for categories
    const [categoria, setCategoria] = useState('OTROS');

    // When tipo changes, reset category if needed so it doesn't show a wrong one
    useEffect(() => {
        setCategoria('OTROS');
    }, [tipo]);

    const [notas, setNotas] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const user = useAuthStore(state => state.user);

    const isIngreso = tipo === 'INGRESO';
    const categories = isIngreso ? CATEGORIES_INGRESO : CATEGORIES_EGRESO;
    const colorClass = isIngreso ? 'text-emerald-600' : 'text-red-600';
    const bgClass = isIngreso ? 'bg-emerald-50' : 'bg-red-50';
    const ringClass = isIngreso ? 'focus:ring-emerald-500' : 'focus:ring-red-500';
    const btnClass = isIngreso ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700';

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const normalizedMonto = monto.replace(',', '.');
        if (!normalizedMonto || !concepto) return;

        setIsLoading(true);
        try {
            await api.post('/caja/movimiento', {
                tipo,
                monto: parseFloat(normalizedMonto),
                concepto: categoria !== 'OTROS' ? `${concepto} (${categoria})` : concepto, // Append category if not 'OTROS' for backward compat or clarity
                // We send category implicitly or explicitly. Backend expects 'concepto' but we can send explicit field if we updated backend.
                // My backend change in CajaController accepted 'concepto' and 'monto'. It didn't explicitly use 'categoria' column anymore (it put it into concepto if migrating).
                // Let's just concatenate category to concepto as "Concepto (Categoria)" to simplicity if backend doesn't store category column separately in the new table. 
                // Wait, my migration script removed category column? The migration script CREATED `caja_movimientos` WITHOUT `categoria` column.
                // So I should merge them here.
                notas,
                usuario_id: user?.id
            });
            onSuccess();
            onClose();
            // Reset form
            setMonto('');
            setConcepto('');
            setCategoria('OTROS');
            setNotas('');
        } catch (error: any) {
            console.error('Error al registrar movimiento:', error);
            alert(error.response?.data?.error || 'Error al registrar movimiento');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`💸 Registrar ${isIngreso ? 'Ingreso' : 'Egreso'} de Efectivo`}>
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className={`${bgClass} p-4 rounded-xl border ${isIngreso ? 'border-emerald-100' : 'border-red-100'} flex items-start gap-3`}>
                    {isIngreso ? <PlusCircle className={`w-5 h-5 ${colorClass} mt-0.5`} /> : <MinusCircle className={`w-5 h-5 ${colorClass} mt-0.5`} />}
                    <p className={`text-sm ${isIngreso ? 'text-emerald-800' : 'text-red-800'} font-medium`}>
                        {isIngreso
                            ? "Registre ingresos manuales de efectivo (ej. aportes, cambios, dinero encontrado)."
                            : "Registre salidas de efectivo de la caja (pagos a proveedores, gastos menores, etc)."
                        }
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-2">
                        <label className="text-sm font-bold text-stone-700">Concepto / Motivo</label>
                        <Input
                            placeholder={isIngreso ? "Ej. Aporte de socio, Dinero encontrado..." : "Ej. Pago de luz, Compra de agua..."}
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
                            className={`w-full p-2.5 rounded-xl border border-stone-200 focus:ring-2 ${ringClass} font-medium bg-white`}
                            value={categoria}
                            onChange={(e) => setCategoria(e.target.value)}
                        >
                            {categories.map(cat => (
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
                            className={`font-bold ${colorClass} ${ringClass}`}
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
                        className={`w-full p-3 rounded-xl border border-stone-200 focus:ring-2 ${ringClass} font-medium`}
                        rows={2}
                        placeholder="Detalles adicionales..."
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
                        className={`flex-1 ${btnClass}`}
                        isLoading={isLoading}
                    >
                        Registrar {isIngreso ? 'Ingreso' : 'Gasto'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
