// frontend/src/pages/PerdidasPage.tsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/useAuthStore';
import { AlertTriangle, Plus, Archive } from 'lucide-react';
import { Button, Card, Input, Spinner, DataTable } from '../components/ui';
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
        mutationFn: (data: any) => api.post('/perdidas', { ...data, usuario_id: user?.id }),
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
        <div className="space-y-8 animate-in fade-in duration-500 max-w-5xl mx-auto">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-sauna-ink tracking-tight">Registro de Pérdidas</h1>
                    <p className="text-sauna-ink-secondary font-medium">Gestiona mermas, productos dañados o penalidades de inventario</p>
                </div>
                <Button icon={<Plus className="w-5 h-5" />} onClick={() => setShowForm(!showForm)}>
                    Registrar Pérdida
                </Button>
            </div>

            {showForm && (
                <Card className="p-6 bg-sauna-danger-soft border-sauna-danger/20 animate-in slide-in-from-top-4">
                    <h3 className="font-bold text-sauna-danger mb-4 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" /> Nueva Entrada de Pérdida
                    </h3>
                    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                        <div className="md:col-span-1">
                            <label className="block text-sm font-medium text-sauna-danger mb-1">Producto</label>
                            <select
                                className="w-full rounded-xl border-sauna-border focus:ring-sauna-danger focus:border-sauna-danger text-sm font-medium py-3"
                                value={formData.producto_id}
                                onChange={e => setFormData({ ...formData, producto_id: e.target.value })}
                                required
                            >
                                <option value="">Seleccionar...</option>
                                {productos?.map((p: any) => (
                                    <option key={p.id} value={p.id}>{p.nombre} (Stock: {p.stock})</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-sauna-danger mb-1">Cantidad</label>
                            <Input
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
                            <label className="block text-sm font-medium text-sauna-danger mb-1">Motivo</label>
                            <Input
                                placeholder="Ej. Vencimiento, Rotura..."
                                value={formData.motivo}
                                onChange={e => setFormData({ ...formData, motivo: e.target.value })}
                                required
                            />
                        </div>
                        <div>
                            <Button
                                type="submit"
                                className="w-full bg-sauna-danger hover:bg-sauna-danger text-sauna-on-accent border-transparent"
                                disabled={mutation.isPending}
                            >
                                {mutation.isPending ? 'Guardando...' : 'Confirmar Baja'}
                            </Button>
                        </div>
                    </form>
                </Card>
            )}

            <Card className="overflow-hidden border-sauna-border shadow-sm">
                <DataTable
                    rows={perdidas}
                    rowKey={(item: any) => item.id}
                    minWidth="700px"
                    theadRowClassName="bg-sauna-control border-b border-sauna-border"
                    tbodyClassName="divide-y divide-sauna-border"
                    rowClassName="hover:bg-sauna-control/50 transition-colors"
                    headerCellClassName="px-6 py-4 text-xs font-bold text-sauna-ink-secondary uppercase tracking-wider"
                    bodyCellClassName="px-6 py-4 text-sm"
                    empty={
                        <div className="px-6 py-12 text-center text-sauna-ink-muted">
                            <Archive className="w-12 h-12 mx-auto mb-3 opacity-20" />
                            <p className="font-medium">No hay registros de pérdidas</p>
                        </div>
                    }
                    columns={[
                        {
                            key: 'fecha',
                            header: 'Fecha',
                            cellClassName: 'text-sauna-ink-secondary font-mono',
                            cell: (item: any) => new Date(item.created_at).toLocaleString(),
                        },
                        {
                            key: 'producto',
                            header: 'Producto',
                            mobile: 'title',
                            cellClassName: 'font-bold text-sauna-ink',
                            cell: (item: any) => item.producto,
                        },
                        {
                            key: 'cantidad',
                            header: 'Cantidad',
                            align: 'center',
                            mobile: 'meta',
                            cellClassName: 'font-bold text-sauna-danger',
                            cell: (item: any) => <span className="font-bold text-sauna-danger">-{item.cantidad}</span>,
                        },
                        {
                            key: 'motivo',
                            header: 'Motivo',
                            cellClassName: 'text-sauna-ink-secondary',
                            cell: (item: any) => item.motivo,
                        },
                        {
                            key: 'responsable',
                            header: 'Responsable',
                            cellClassName: 'text-sauna-ink-secondary',
                            cell: (item: any) => item.responsable,
                        },
                    ]}
                />
            </Card>
        </div>
    );
}
