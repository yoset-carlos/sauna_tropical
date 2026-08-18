import { useState, useEffect } from 'react';
import { UserPlus, Users } from 'lucide-react';
import { Button, Modal } from '../ui';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';
import { useQuery } from '@tanstack/react-query';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    ingresoId: number;
    onSuccess: () => void;
    currentData?: any;
}

// Map a tariff category to its DB column name
const tarifaToKey = (categoria: string): string => {
    const cat = categoria.toUpperCase().trim();
    if (cat.includes('ADULTO') && !cat.includes('MAYOR')) return 'cantidad_adultos';
    if (cat.includes('NI') && !cat.includes('NIVEL')) return 'cantidad_ninos';
    if (cat.includes('ADOLESC')) return 'cantidad_adolescentes';
    if (cat.includes('MAYOR')) return 'cantidad_adultos_mayores';
    if (cat.includes('ACADEMIA')) return 'cantidad_academia';
    return 'cantidad_' + categoria.toLowerCase().trim().replace(/[^a-z0-9_]+/g, '_');
};

export function AddPersonasModal({ isOpen, onClose, ingresoId, onSuccess, currentData }: Props) {
    const [counts, setCounts] = useState<Record<string, number>>({});
    const [isLoading, setIsLoading] = useState(false);

    const { data: tarifas } = useQuery({
        queryKey: ['tarifas'],
        queryFn: async () => {
            const res = await api.get('/tarifas');
            return (res.data.data || []).filter((t: any) => t.activo);
        }
    });

    // Reset and initialize with current values on open
    useEffect(() => {
        if (isOpen && currentData && tarifas) {
            const initial: Record<string, number> = {};
            tarifas.forEach((t: any) => {
                const key = tarifaToKey(t.categoria);
                initial[key] = parseInt(currentData[key] || 0);
            });
            initial['cantidad_candados'] = parseInt(currentData.llaves_entregadas || 0);
            setCounts(initial);
        }
    }, [isOpen, currentData, tarifas]);

    const handleIncrement = (key: string) => {
        setCounts(prev => ({ ...prev, [key]: (prev[key] || 0) + 1 }));
    };

    const handleDecrement = (key: string) => {
        setCounts(prev => ({ ...prev, [key]: Math.max(0, (prev[key] || 0) - 1) }));
    };

    const handleSubmit = async () => {
        if (!currentData || !tarifas) return;

        const deltas: Record<string, number> = {};
        tarifas.forEach((t: any) => {
            const key = tarifaToKey(t.categoria);
            const current = parseInt(currentData[key] || 0);
            const delta = (counts[key] || 0) - current;
            if (delta !== 0) deltas[key] = delta;
        });

        const candadosDelta = (counts['cantidad_candados'] || 0) - parseInt(currentData.llaves_entregadas || 0);
        if (candadosDelta !== 0) deltas['cantidad_candados'] = candadosDelta;

        if (Object.keys(deltas).length === 0) {
            toast.error('No se han detectado cambios en las cantidades');
            return;
        }

        setIsLoading(true);
        try {
            await api.post('/ingresos/agregar-personas', {
                ingreso_id: ingresoId,
                ...deltas
            });
            toast.success('Capacidad actualizada correctamente');
            onSuccess();
            onClose();
        } catch (error) {
            console.error(error);
            toast.error('Error al guardar los ajustes');
        } finally {
            setIsLoading(false);
        }
    };

    const dynamicCategories = (tarifas || []).map((t: any) => ({
        key: tarifaToKey(t.categoria),
        label: t.categoria,
        sub: `S/ ${Number(t.precio).toFixed(2)}`
    }));

    const allCategories = [
        ...dynamicCategories,
        { key: 'cantidad_candados', label: 'Candados', sub: 'Llaves/Accesorios' }
    ];

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="md">
            <div className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-emerald-50 rounded-2xl border border-emerald-100 shadow-sm">
                            <Users className="w-6 h-6 text-emerald-600" />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-stone-900 tracking-tight">Ajustar Capacidad</h2>
                            <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Modifica el total de personas o ítems</p>
                        </div>
                    </div>
                </div>

                <div className="space-y-3">
                    {allCategories.map((cat) => {
                        const val = counts[cat.key] || 0;
                        return (
                            <div key={cat.key} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-stone-100 shadow-sm hover:border-emerald-200 transition-all group">
                                <div className="flex-1">
                                    <p className="font-bold text-stone-800 leading-none group-hover:text-emerald-900 transition-colors">{cat.label}</p>
                                    <p className="text-[10px] text-stone-400 font-medium mt-1">{cat.sub}</p>
                                </div>

                                <div className="flex items-center gap-4 bg-stone-50 p-1.5 rounded-2xl border border-stone-200/60 shadow-inner">
                                    <button
                                        onClick={() => handleDecrement(cat.key)}
                                        disabled={val <= 0}
                                        className={`w-9 h-9 flex items-center justify-center rounded-xl font-bold transition-all
                                            ${val <= 0
                                                ? 'bg-transparent text-stone-300 cursor-not-allowed'
                                                : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100 hover:border-stone-300 shadow-sm'}`}
                                    >
                                        -
                                    </button>

                                    <div className="w-10 text-center">
                                        <span className="text-xl font-black text-stone-800 tabular-nums">
                                            {val}
                                        </span>
                                    </div>

                                    <button
                                        onClick={() => handleIncrement(cat.key)}
                                        className="w-9 h-9 flex items-center justify-center rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-200 font-bold transition-all active:scale-95"
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="flex gap-3 pt-2">
                    <Button variant="secondary" onClick={onClose} className="flex-1 border-stone-200 text-stone-500 font-bold uppercase tracking-widest text-[10px]" disabled={isLoading}>
                        Cancelar
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSubmit}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 font-bold uppercase tracking-widest text-[10px] shadow-lg shadow-emerald-100"
                        isLoading={isLoading}
                        icon={<UserPlus className="w-3.5 h-3.5" />}
                    >
                        Guardar Cambios
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
