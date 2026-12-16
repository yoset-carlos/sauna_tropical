import type { ErrorApi } from '../../api/error';
// frontend/src/components/caja/RegistroMovimientoModal.tsx
import { useState, useEffect } from 'react';
import { Modal, Button, Input } from '../ui';
import { MinusCircle, PlusCircle, Tag, MessageSquare } from 'lucide-react';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';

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

    const isIngreso = tipo === 'INGRESO';
    const categories = isIngreso ? CATEGORIES_INGRESO : CATEGORIES_EGRESO;
    const colorClass = isIngreso ? 'text-sauna-green' : 'text-sauna-danger';
    const bgClass = isIngreso ? 'bg-sauna-green-soft' : 'bg-sauna-danger-soft';
    const ringClass = isIngreso ? 'focus:ring-sauna-green' : 'focus:ring-sauna-danger';
    const btnClass = isIngreso ? 'bg-sauna-green hover:bg-sauna-green-hover' : 'bg-sauna-danger-strong hover:bg-sauna-danger-strong/85';

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const normalizedMonto = monto.replace(',', '.');
        if (!normalizedMonto || !concepto) return;

        setIsLoading(true);
        try {
            await api.post('/caja/movimiento', {
                tipo,
                monto: normalizedMonto,
                // `caja_movimientos` no tiene columna `categoria`, así que la
                // categoría se incrusta en el concepto. Comprobado en el
                // esquema, no supuesto.
                concepto: categoria !== 'OTROS' ? `${concepto} (${categoria})` : concepto,
                notas,
                // Sin `usuario_id`: el servidor lo saca del token. Mandarlo
                // desde aquí permitía imputar una salida de efectivo a nombre
                // de otro cambiando un número en el JSON.
            });
            onSuccess();
            onClose();
            // Reset form
            setMonto('');
            setConcepto('');
            setCategoria('OTROS');
            setNotas('');
        } catch (cause) {
            const error = cause as ErrorApi;
            console.error('Error al registrar movimiento:', error);
            toast.error(
                error.response?.status === 400
                    ? error.response.data?.error?.message ?? 'Revisa los datos del movimiento y el estado de la caja.'
                    : 'No se pudo registrar el movimiento. Inténtalo de nuevo.'
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Registrar ${isIngreso ? 'ingreso' : 'egreso'} de efectivo`}>
            <form onSubmit={handleSubmit} className="space-y-5">
                <div className={`${bgClass} flex items-start gap-3 rounded-card p-3 ring-1 ${isIngreso ? 'ring-sauna-green/15' : 'ring-sauna-danger/15'}`}>
                    {isIngreso ? <PlusCircle className={`size-4 shrink-0 ${colorClass}`} /> : <MinusCircle className={`size-4 shrink-0 ${colorClass}`} />}
                    <p className={`text-sm ${isIngreso ? 'text-sauna-green' : 'text-sauna-danger'} font-medium`}>
                        {isIngreso
                            ? "Registre ingresos manuales de efectivo (ej. aportes, cambios, dinero encontrado)."
                            : "Registre salidas de efectivo de la caja (pagos a proveedores, gastos menores, etc)."
                        }
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2 sm:col-span-2">
                        <label className="text-sm font-bold text-sauna-ink-secondary">Concepto / Motivo</label>
                        <Input
                            placeholder={isIngreso ? "Ej. Aporte de socio, Dinero encontrado..." : "Ej. Pago de luz, Compra de agua..."}
                            value={concepto}
                            onChange={(e) => setConcepto(e.target.value)}
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-bold text-sauna-ink-secondary flex items-center gap-2">
                            <Tag className="w-4 h-4" />
                            Categoría
                        </label>
                        <select
                            className={`h-10 w-full rounded-control bg-sauna-control px-3 text-base font-medium text-sauna-ink ring-1 ring-sauna-border-strong outline-none focus:ring-2 ${ringClass} sm:text-sm`}
                            value={categoria}
                            onChange={(e) => setCategoria(e.target.value)}
                        >
                            {categories.map(cat => (
                                <option key={cat.id} value={cat.id}>{cat.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-bold text-sauna-ink-secondary">Monto (S/)</label>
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
                    <label className="text-sm font-bold text-sauna-ink-secondary flex items-center gap-2">
                        <MessageSquare className="w-4 h-4" />
                        Notas adicionales (Opcional)
                    </label>
                    <textarea
                        className={`w-full rounded-control bg-sauna-control p-3 text-base font-medium text-sauna-ink ring-1 ring-sauna-border-strong outline-none focus:ring-2 ${ringClass} sm:text-sm`}
                        rows={2}
                        placeholder="Detalles adicionales..."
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
                        className={`sm:min-w-36 ${btnClass}`}
                        isLoading={isLoading}
                    >
                        Registrar {isIngreso ? 'Ingreso' : 'Gasto'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
