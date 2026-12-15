interface Perdida {
    id: number;
    created_at: string;
    producto: string;
    cantidad: number;
    motivo: string;
    responsable: string;
}

// frontend/src/pages/PerdidasPage.tsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/useAuthStore';
import { Plus } from 'lucide-react';
import { Button, Card, Input, Spinner, DataTable, CabeceraPagina } from '../components/ui';
import api from '../api/axios.config';
import toast from 'react-hot-toast';

export default function PerdidasPage() {
    const { user } = useAuthStore();
    const queryClient = useQueryClient();
    const [showForm, setShowForm] = useState(false);

    // Form state
    const [formData, setFormData] = useState({
        producto_id: '',
        cantidad: 1,
        motivo: ''
    });

    // Data fetching
    const { data: perdidas, isLoading } = useQuery({
        queryKey: ['perdidas'],
        queryFn: async () => {
            const res = await api.get('/perdidas');
            return res.data.data;
        }
    });

    const { data: productos } = useQuery({
        queryKey: ['productos-list'],
        queryFn: async () => {
            const res = await api.get('/productos');
            return res.data.data;
        }
    });

    const mutation = useMutation({
        mutationFn: (data: Record<string, unknown>) => api.post('/perdidas', { ...data, usuario_id: user?.id }),
        onSuccess: () => {
            toast.success('Pérdida registrada y stock actualizado');
            setShowForm(false);
            setFormData({ producto_id: '', cantidad: 1, motivo: '' });
            queryClient.invalidateQueries({ queryKey: ['perdidas'] });
            queryClient.invalidateQueries({ queryKey: ['productos'] }); // Refresh inventory too
        },
        onError: () => toast.error('Error al registrar pérdida')
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        mutation.mutate(formData);
    };

    if (isLoading) return <div className="flex h-96 items-center justify-center"><Spinner size="lg" /></div>;

    return (
        <div className="mx-auto max-w-5xl space-y-5">
            <CabeceraPagina
                titulo="Registro de pérdidas"
                descripcion="Gestiona mermas, productos dañados y bajas de inventario."
                acciones={(
                    <Button variant="accent" icon={<Plus className="size-4" />} onClick={() => setShowForm(!showForm)}>
                        Registrar pérdida
                    </Button>
                )}
            />

            {showForm && (
                <Card className="border-sauna-danger/20 bg-sauna-danger-soft p-4 sm:p-5">
                    <div className="mb-4 space-y-1">
                        <h2 className="text-base font-bold text-sauna-danger">Nueva pérdida</h2>
                        <p className="text-sm text-sauna-ink-secondary">La cantidad indicada se descontará del inventario.</p>
                    </div>
                    <form onSubmit={handleSubmit} className="grid grid-cols-1 items-end gap-3 md:grid-cols-[minmax(0,1.4fr)_minmax(8rem,.55fr)_minmax(0,1fr)_auto]">
                        <div className="md:col-span-1">
                            <label htmlFor="perdida-producto" className="mb-1.5 block text-sm font-semibold text-sauna-ink">Producto</label>
                            <select
                                id="perdida-producto"
                                name="producto_id"
                                className="h-12 w-full rounded-control bg-sauna-control px-3 text-base font-medium text-sauna-ink ring-1 ring-sauna-border-strong outline-none focus:ring-2 focus:ring-sauna-green sm:h-10 sm:text-sm"
                                value={formData.producto_id}
                                onChange={e => setFormData({ ...formData, producto_id: e.target.value })}
                                required
                            >
                                <option value="">Seleccionar…</option>
                                {productos?.filter((p: { controla_stock: number }) => Boolean(Number(p.controla_stock))).map((p: { id: number; nombre: string; stock: number }) => (
                                    <option key={p.id} value={p.id}>{p.nombre} (Stock: {p.stock})</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="perdida-cantidad" className="mb-1.5 block text-sm font-semibold text-sauna-ink">Cantidad</label>
                            <Input
                                id="perdida-cantidad"
                                name="cantidad"
                                type="text"
                                inputMode="numeric"
                                placeholder="0"
                                value={formData.cantidad}
                                onChange={e => {
                                    const val = e.target.value;
                                    if (/^[0-9]*$/.test(val)) setFormData({ ...formData, cantidad: Number(val) });
                                }}
                                required
                            />
                        </div>
                        <div className="md:col-span-1">
                            <label htmlFor="perdida-motivo" className="mb-1.5 block text-sm font-semibold text-sauna-ink">Motivo</label>
                            <Input
                                id="perdida-motivo"
                                name="motivo"
                                placeholder="Ej. Vencimiento o rotura"
                                value={formData.motivo}
                                onChange={e => setFormData({ ...formData, motivo: e.target.value })}
                                required
                            />
                        </div>
                        <div>
                            <Button
                                type="submit"
                                className="w-full border-transparent bg-sauna-danger-strong text-sauna-on-accent hover:bg-sauna-danger-strong/85 md:w-auto"
                                disabled={mutation.isPending}
                            >
                                {mutation.isPending ? 'Guardando…' : 'Confirmar baja'}
                            </Button>
                        </div>
                    </form>
                </Card>
            )}

            <section aria-labelledby="historial-perdidas" className="space-y-3">
                <div className="flex items-baseline justify-between gap-3">
                    <h2 id="historial-perdidas" className="text-base font-bold text-sauna-ink">Historial</h2>
                    <p className="text-sm text-sauna-ink-muted">{perdidas?.length ?? 0} registros</p>
                </div>
                <DataTable
                    rows={perdidas}
                    rowKey={(item: Perdida) => item.id}
                    minWidth="700px"
                    tbodyClassName="divide-y divide-sauna-border"
                    empty={
                        <div className="px-6 py-12 text-center">
                            <p className="font-semibold text-sauna-ink">No hay pérdidas registradas</p>
                            <p className="mt-1 text-sm text-sauna-ink-muted">Las bajas de inventario aparecerán aquí.</p>
                        </div>
                    }
                    columns={[
                        {
                            key: 'fecha',
                            header: 'Fecha',
                            cellClassName: 'text-sauna-ink-secondary font-mono tabular-nums',
                            cell: (item: Perdida) => new Date(item.created_at).toLocaleString(),
                        },
                        {
                            key: 'producto',
                            header: 'Producto',
                            mobile: 'title',
                            cellClassName: 'font-bold text-sauna-ink',
                            cell: (item: Perdida) => item.producto,
                        },
                        {
                            key: 'cantidad',
                            header: 'Cantidad',
                            align: 'center',
                            mobile: 'meta',
                            cellClassName: 'font-bold text-sauna-danger tabular-nums',
                            cell: (item: Perdida) => <span className="font-bold text-sauna-danger">-{item.cantidad}</span>,
                        },
                        {
                            key: 'motivo',
                            header: 'Motivo',
                            cellClassName: 'text-sauna-ink-secondary',
                            cell: (item: Perdida) => item.motivo,
                        },
                        {
                            key: 'responsable',
                            header: 'Responsable',
                            cellClassName: 'text-sauna-ink-secondary',
                            cell: (item: Perdida) => item.responsable,
                        },
                    ]}
                />
            </section>
        </div>
    );
}
