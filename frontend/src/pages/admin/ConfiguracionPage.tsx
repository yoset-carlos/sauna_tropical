// frontend/src/pages/admin/ConfiguracionPage.tsx
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Settings, Save, Printer, Building2, Coins, Plus, Trash2 } from 'lucide-react';
import { Button, Card, Input, Spinner, Modal, CabeceraPagina } from '../../components/ui';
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
            case 'EMPRESA': return <Building2 className="size-4 shrink-0 text-sauna-green" />;
            case 'SISTEMA': return <Coins className="size-4 shrink-0 text-sauna-info" />;
            case 'IMPRESION': return <Printer className="size-4 shrink-0 text-sauna-green" />;
            default: return <Settings className="size-4 shrink-0 text-sauna-ink-secondary" />;
        }
    };

    return (
        <div className="mx-auto max-w-5xl space-y-5">
            <CabeceraPagina
                titulo="Configuración global"
                descripcion="Administra tarifas y parámetros operativos del sistema."
                acciones={
                <Button
                    icon={<Save className="size-4" />}
                    onClick={handleSave}
                    disabled={mutation.isPending}
                >
                    {mutation.isPending ? 'Guardando…' : 'Guardar cambios'}
                </Button>
                }
            />

            <div className="grid grid-cols-1 gap-5">
                <Card className="p-0 overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sauna-border px-4 py-3 sm:px-5">
                        <div className="min-w-0">
                            <h2 className="text-base font-bold text-sauna-ink">Tarifas de ingreso</h2>
                            <p className="text-sm text-sauna-ink-secondary">Precios disponibles al registrar una nueva entrada.</p>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => handleOpenTarifaModal()} icon={<Plus className="size-4" />}>
                            Nueva tarifa
                        </Button>
                    </div>
                    <div className="px-4 py-2 sm:px-5">
                        {loadingTarifas ? (
                            <div className="flex min-h-24 items-center justify-center"><Spinner /></div>
                        ) : (
                            <div className="divide-y divide-sauna-border">
                                {tarifas?.map((t: any) => (
                                    <div key={t.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="min-w-0">
                                            <h3 className="truncate text-sm font-bold text-sauna-ink">{t.categoria}</h3>
                                            <p className="line-clamp-2 text-sm text-sauna-ink-secondary">{t.descripcion || 'Sin descripción'}</p>
                                        </div>
                                        <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
                                            <p className="cifras min-w-24 text-right text-lg font-bold text-sauna-green">S/ {Number(t.precio).toFixed(2)}</p>
                                            <div className="flex gap-1.5">
                                                <Button size="sm" variant="outline" onClick={() => handleOpenTarifaModal(t)}>Editar</Button>
                                                <Button aria-label={`Eliminar tarifa ${t.categoria}`} size="sm" variant="ghost" onClick={() => handleDeleteTarifa(t.id, t.categoria)} className="text-sauna-danger hover:bg-sauna-danger-soft">
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {(!tarifas || tarifas.length === 0) && (
                                    <p className="py-8 text-center text-sm text-sauna-ink-secondary">No hay tarifas registradas.</p>
                                )}
                            </div>
                        )}
                    </div>
                </Card>

                {grouped && Object.keys(grouped).map((categoria: string) => (
                    <Card key={categoria} className="overflow-hidden p-0">
                        <div className="flex items-center gap-2 border-b border-sauna-border px-4 py-3 sm:px-5">
                            {getIcon(categoria)}
                            <h2 className="text-sm font-bold text-sauna-ink">{categoria.charAt(0) + categoria.slice(1).toLowerCase()}</h2>
                        </div>
                        <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-2">
                            {grouped[categoria].map((conf: any) => (
                                <div key={conf.codigo} className="space-y-1.5">
                                    <label htmlFor={`config-${conf.codigo}`} className="text-sm font-semibold text-sauna-ink">
                                        {conf.descripcion}
                                    </label>
                                    <Input
                                        id={`config-${conf.codigo}`}
                                        name={conf.codigo}
                                        value={formValues[conf.codigo] || ''}
                                        onChange={(e) => handleChange(conf.codigo, e.target.value)}
                                        className="text-sauna-ink"
                                    />
                                    <p className="font-mono text-xs text-sauna-ink-muted">{conf.codigo}</p>
                                </div>
                            ))}
                        </div>
                    </Card>
                ))}
            </div>

            <Modal
                isOpen={isTarifaModalOpen}
                onClose={() => setIsTarifaModalOpen(false)}
                title={editingTarifa ? 'Editar tarifa' : 'Nueva tarifa'}
            >
                <div className="space-y-4">
                    <div>
                        <label htmlFor="tarifa-categoria" className="mb-1.5 text-sm font-semibold text-sauna-ink">
                            Categoría *
                        </label>
                        <Input
                            id="tarifa-categoria"
                            name="categoria"
                            value={tarifaForm.categoria}
                            onChange={(e) => setTarifaForm(p => ({ ...p, categoria: e.target.value }))}
                            placeholder="Ej. ADULTO, DE PROMOCIÓN"
                        />
                    </div>
                    <div>
                        <label htmlFor="tarifa-precio" className="mb-1.5 text-sm font-semibold text-sauna-ink">
                            Precio (S/) *
                        </label>
                        <Input
                            id="tarifa-precio"
                            name="precio"
                            type="number"
                            step="0.01"
                            value={tarifaForm.precio}
                            onChange={(e) => setTarifaForm(p => ({ ...p, precio: e.target.value }))}
                            placeholder="0.00"
                        />
                    </div>
                    <div>
                        <label htmlFor="tarifa-descripcion" className="mb-1.5 text-sm font-semibold text-sauna-ink">
                            Descripción
                        </label>
                        <Input
                            id="tarifa-descripcion"
                            name="descripcion"
                            value={tarifaForm.descripcion}
                            onChange={(e) => setTarifaForm(p => ({ ...p, descripcion: e.target.value }))}
                            placeholder="Breve descripción…"
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="tarifa-edad-minima" className="mb-1.5 text-sm font-semibold text-sauna-ink">
                                Edad mínima
                            </label>
                            <Input
                                id="tarifa-edad-minima"
                                name="edad_minima"
                                type="number"
                                value={tarifaForm.edad_minima}
                                onChange={(e) => setTarifaForm(p => ({ ...p, edad_minima: e.target.value }))}
                                placeholder="0"
                            />
                        </div>
                        <div>
                            <label htmlFor="tarifa-edad-maxima" className="mb-1.5 text-sm font-semibold text-sauna-ink">
                                Edad máxima
                            </label>
                            <Input
                                id="tarifa-edad-maxima"
                                name="edad_maxima"
                                type="number"
                                value={tarifaForm.edad_maxima}
                                onChange={(e) => setTarifaForm(p => ({ ...p, edad_maxima: e.target.value }))}
                                placeholder="99"
                            />
                        </div>
                    </div>
                    <div className="flex flex-col-reverse gap-2 border-t border-sauna-border pt-4 sm:flex-row sm:justify-end">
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
