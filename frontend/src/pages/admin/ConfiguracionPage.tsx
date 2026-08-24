// frontend/src/pages/admin/ConfiguracionPage.tsx
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Settings, Save, Printer, Building2, Coins, Plus, Trash2 } from 'lucide-react';
import { Button, Card, Input, Spinner, Modal } from '../../components/ui';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';
import { useConfirmacion } from '../../components/ui';

export default function ConfiguracionPage() {
    const queryClient = useQueryClient();
    const confirmar = useConfirmacion();
    const [formValues, setFormValues] = useState<Record<string, string>>({});

    const [isTarifaModalOpen, setIsTarifaModalOpen] = useState(false);
    const [editingTarifa, setEditingTarifa] = useState<any>(null);
    const [tarifaForm, setTarifaForm] = useState({
        categoria: '',
        descripcion: '',
        precio: '',
        edad_minima: '',
        edad_maxima: ''
    });

    const { data: tarifas, isLoading: loadingTarifas } = useQuery({
        queryKey: ['tarifas'],
        queryFn: async () => {
            const res = await api.get('/tarifas');
            return res.data.data;
        }
    });

    const saveTarifaMutation = useMutation({
        mutationFn: (data: any) => {
            if (data.id) return api.post(`/tarifas/update`, data);
            return api.post('/tarifas', data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tarifas'] });
            toast.success('Tarifa guardada correctamente');
            setIsTarifaModalOpen(false);
        },
        onError: (err: any) => toast.error(err.response?.data?.message || 'Error al guardar tarifa')
    });

    const deleteTarifaMutation = useMutation({
        mutationFn: (id: number) => api.post('/tarifas/delete', { id }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tarifas'] });
            toast.success('Tarifa eliminada');
        },
        onError: (err: any) => toast.error(err.response?.data?.message || 'Error al eliminar')
    });

    const handleDeleteTarifa = async (id: number, nombre: string) => {
        const { ok } = await confirmar({
            titulo: `Eliminar la tarifa «${nombre}»`,
            descripcion: 'Deja de ofrecerse en nuevas entradas. No se puede deshacer.',
            tono: 'peligro',
            textoConfirmar: 'Eliminar tarifa',
        });
        if (!ok) return;

        deleteTarifaMutation.mutate(id);
    };

    const handleOpenTarifaModal = (tarifa?: any) => {
        if (tarifa) {
            setEditingTarifa(tarifa);
            setTarifaForm({
                categoria: tarifa.categoria || '',
                descripcion: tarifa.descripcion || '',
                precio: tarifa.precio?.toString() || '',
                edad_minima: tarifa.edad_minima?.toString() || '',
                edad_maxima: tarifa.edad_maxima?.toString() || ''
            });
        } else {
            setEditingTarifa(null);
            setTarifaForm({
                categoria: '',
                descripcion: '',
                precio: '',
                edad_minima: '',
                edad_maxima: ''
            });
        }
        setIsTarifaModalOpen(true);
    };

    const handleSaveTarifa = () => {
        if (!tarifaForm.categoria || !tarifaForm.precio) {
            toast.error("La categoría y el precio son obligatorios");
            return;
        }
        saveTarifaMutation.mutate({
            ...(editingTarifa ? { id: editingTarifa.id } : {}),
            ...tarifaForm
        });
    };

    const { data: configs, isLoading } = useQuery({
        queryKey: ['config'],
        queryFn: async () => {
            // Updated route to match backend implementation
            const res = await api.get('/admin/config');
            return res.data.data;
        }
    });

    useEffect(() => {
        if (configs) {
            const initial: Record<string, string> = {};
            configs.forEach((c: any) => {
                initial[c.codigo] = c.valor;
            });
            setFormValues(initial);
        }
    }, [configs]);

    const mutation = useMutation({
        mutationFn: (data: any) => api.post('/admin/config', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['config'] });
            toast.success('Configuración actualizada correctamente');
        },
        onError: () => toast.error('Error al guardar configuración')
    });

    const handleChange = (codigo: string, valor: string) => {
        setFormValues(prev => ({ ...prev, [codigo]: valor }));
    };

    const handleSave = () => {
        mutation.mutate(formValues);
    };

    if (isLoading) return <div className="flex h-96 items-center justify-center"><Spinner size="lg" /></div>;

    // Agrupar por categoría
    const grouped = configs?.reduce((acc: any, curr: any) => {
        const cat = curr.categoria || 'OTROS';
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(curr);
        return acc;
    }, {});

    const getIcon = (cat: string) => {
        switch (cat) {
            case 'EMPRESA': return <Building2 className="w-5 h-5 text-sauna-green" />;
            case 'SISTEMA': return <Coins className="w-5 h-5 text-sauna-info" />;
            case 'IMPRESION': return <Printer className="w-5 h-5 text-sauna-green" />;
            default: return <Settings className="w-5 h-5 text-sauna-ink-secondary" />;
        }
    };

    return (
        <div className="space-y-8 max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-sauna-ink tracking-tight">Configuración Global</h1>
                    <p className="text-sauna-ink-secondary font-medium">Personaliza los parámetros del sistema</p>
                </div>
                <Button
                    icon={<Save className="w-4 h-4" />}
                    onClick={handleSave}
                    disabled={mutation.isPending}
                >
                    {mutation.isPending ? 'Guardando...' : 'Guardar Cambios'}
                </Button>
            </div>

            <div className="grid grid-cols-1 gap-6">
                <Card className="p-0 overflow-hidden">
                    <div className="px-6 py-4 bg-sauna-control border-b border-sauna-border flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-sauna-surface rounded-control shadow-sm border border-sauna-border">
                                <Coins className="w-5 h-5 text-sauna-info" />
                            </div>
                            <h3 className="font-bold text-sauna-ink-secondary tracking-wide">GESTIÓN DE TARIFAS</h3>
                        </div>
                        <Button size="sm" onClick={() => handleOpenTarifaModal()} icon={<Plus className="w-4 h-4" />}>
                            Nueva Tarifa
                        </Button>
                    </div>
                    <div className="p-6">
                        {loadingTarifas ? (
                            <div className="flex justify-center"><Spinner /></div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {tarifas?.map((t: any) => (
                                    <div key={t.id} className="p-4 rounded-xl border border-sauna-border bg-sauna-surface shadow-sm flex flex-col justify-between">
                                        <div>
                                            <h4 className="font-bold text-sauna-ink">{t.categoria}</h4>
                                            <p className="text-xs text-sauna-ink-secondary mt-1 line-clamp-2">{t.descripcion || 'Sin descripción'}</p>
                                        </div>
                                            <div className="mt-4 flex items-center justify-between gap-2">
                                                <span className="font-extrabold text-sauna-green text-lg">S/ {Number(t.precio).toFixed(2)}</span>
                                                <div className="flex gap-2">
                                                    <Button size="sm" variant="outline" onClick={() => handleOpenTarifaModal(t)}>Editar</Button>
                                                    <Button size="sm" variant="outline" onClick={() => handleDeleteTarifa(t.id, t.categoria)} className="border-sauna-danger/20 text-sauna-danger hover:bg-sauna-danger-soft">
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </Button>
                                                </div>
                                            </div>
                                    </div>
                                ))}
                                {(!tarifas || tarifas.length === 0) && (
                                    <p className="text-sauna-ink-secondary col-span-full">No hay tarifas registradas.</p>
                                )}
                            </div>
                        )}
                    </div>
                </Card>

                {grouped && Object.keys(grouped).map((categoria: string) => (
                    <Card key={categoria} className="p-0 overflow-hidden">
                        <div className="px-6 py-4 bg-sauna-control border-b border-sauna-border flex items-center gap-3">
                            <div className="p-2 bg-sauna-surface rounded-control shadow-sm border border-sauna-border">
                                {getIcon(categoria)}
                            </div>
                            <h3 className="font-bold text-sauna-ink-secondary tracking-wide">{categoria}</h3>
                        </div>
                        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                            {grouped[categoria].map((conf: any) => (
                                <div key={conf.codigo} className="space-y-1">
                                    <label className="text-xs font-bold text-sauna-ink-secondary uppercase tracking-wider block ml-1">
                                        {conf.descripcion}
                                    </label>
                                    <Input
                                        value={formValues[conf.codigo] || ''}
                                        onChange={(e) => handleChange(conf.codigo, e.target.value)}
                                        className="font-medium text-sauna-ink"
                                    />
                                    <p className="text-2xs text-sauna-ink-muted font-mono ml-1">{conf.codigo}</p>
                                </div>
                            ))}
                        </div>
                    </Card>
                ))}
            </div>

            <Modal
                isOpen={isTarifaModalOpen}
                onClose={() => setIsTarifaModalOpen(false)}
                title={editingTarifa ? 'Editar Tarifa' : 'Nueva Tarifa'}
            >
                <div className="space-y-4">
                    <div>
                        <label className="text-xs font-bold text-sauna-ink-secondary uppercase tracking-wider block mb-1">
                            Categoría *
                        </label>
                        <Input
                            value={tarifaForm.categoria}
                            onChange={(e) => setTarifaForm(p => ({ ...p, categoria: e.target.value }))}
                            placeholder="Ej. ADULTO, DE PROMOCIÓN"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-sauna-ink-secondary uppercase tracking-wider block mb-1">
                            Precio (S/) *
                        </label>
                        <Input
                            type="number"
                            step="0.01"
                            value={tarifaForm.precio}
                            onChange={(e) => setTarifaForm(p => ({ ...p, precio: e.target.value }))}
                            placeholder="0.00"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-sauna-ink-secondary uppercase tracking-wider block mb-1">
                            Descripción
                        </label>
                        <Input
                            value={tarifaForm.descripcion}
                            onChange={(e) => setTarifaForm(p => ({ ...p, descripcion: e.target.value }))}
                            placeholder="Breve descripción..."
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-bold text-sauna-ink-secondary uppercase tracking-wider block mb-1">
                                Edad Mínima
                            </label>
                            <Input
                                type="number"
                                value={tarifaForm.edad_minima}
                                onChange={(e) => setTarifaForm(p => ({ ...p, edad_minima: e.target.value }))}
                                placeholder="0"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-sauna-ink-secondary uppercase tracking-wider block mb-1">
                                Edad Máxima
                            </label>
                            <Input
                                type="number"
                                value={tarifaForm.edad_maxima}
                                onChange={(e) => setTarifaForm(p => ({ ...p, edad_maxima: e.target.value }))}
                                placeholder="99"
                            />
                        </div>
                    </div>
                    <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-sauna-border">
                        <Button variant="ghost" onClick={() => setIsTarifaModalOpen(false)}>Cancelar</Button>
                        <Button 
                            onClick={handleSaveTarifa}
                            disabled={saveTarifaMutation.isPending}
                        >
                            {saveTarifaMutation.isPending ? 'Guardando...' : 'Guardar'}
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
