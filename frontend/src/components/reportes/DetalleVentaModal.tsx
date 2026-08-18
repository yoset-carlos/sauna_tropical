import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Printer } from 'lucide-react';
import { Modal, Button, Spinner, DataTable } from '../ui';
import api from '../../api/axios.config';

interface Props {
    boletaId: number | null;
    onClose: () => void;
}

export function DetalleVentaModal({ boletaId, onClose }: Props) {
    const { data, isLoading, isError } = useQuery({
        queryKey: ['boleta', boletaId],
        queryFn: async () => {
            if (!boletaId) return null;
            const res = await api.get(`/boletas/detalle?id=${boletaId}`);
            return res.data.data;
        },
        enabled: !!boletaId
    });

    if (!boletaId) return null;

    const handlePrint = () => {
        // Abrir la página de impresión en nueva pestaña
        window.open(`/boleta/${boletaId}`, '_blank');
    };

    return (
        <Modal
            isOpen={!!boletaId}
            onClose={onClose}
            title="Detalle del Comprobante"
        >
            {isLoading ? (
                <div className="p-8 flex justify-center"><Spinner size="lg" /></div>
            ) : isError || !data ? (
                <div className="p-8 text-center text-stone-500">
                    <p className="font-bold">Error al cargar el detalle</p>
                    <p className="text-sm">No se pudo obtener la información de la boleta.</p>
                    <Button variant="secondary" onClick={onClose} className="mt-4">Cerrar</Button>
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4 text-sm bg-stone-50 p-4 rounded-xl border border-stone-100">
                        <div>
                            <span className="text-stone-400 font-bold text-xs uppercase block">Comprobante</span>
                            <span className="font-mono font-bold text-stone-800">{data.cabecera.serie}-{data.cabecera.numero_boleta}</span>
                        </div>
                        <div>
                            <span className="text-stone-400 font-bold text-xs uppercase block">Fecha</span>
                            <span className="font-bold text-stone-800">
                                {(() => {
                                    if (!data.cabecera.creado_at) return '-';
                                    const d = new Date(data.cabecera.creado_at);
                                    return isNaN(d.getTime()) ? '-' : format(d, "dd/MM/yyyy HH:mm", { locale: es });
                                })()}
                            </span>
                        </div>
                        <div>
                            <span className="text-stone-400 font-bold text-xs uppercase block">Cliente</span>
                            <span className="font-bold text-stone-800">{data.cabecera.cliente_nombre || 'VARIOS'}</span>
                        </div>
                        <div>
                            <span className="text-stone-400 font-bold text-xs uppercase block">Método Pago</span>
                            <span className="font-bold text-stone-800">{data.cabecera.metodo_pago}</span>
                        </div>
                    </div>

                    <div className="border rounded-xl overflow-hidden">
                        <DataTable
                            rows={data.items}
                            rowKey={(_item: any, idx: number) => idx}
                            minWidth="460px"
                            theadRowClassName="bg-stone-100 text-stone-500 font-bold text-xs uppercase"
                            tbodyClassName="divide-y divide-stone-100"
                            rowClassName=""
                            headerCellClassName="py-2 px-4"
                            bodyCellClassName="py-3 px-4"
                            empty={<p className="text-stone-400 text-sm">Esta boleta no tiene items</p>}
                            footer={{
                                className: 'bg-stone-50',
                                tableRow: (
                                    <tr>
                                        <td colSpan={2} className="py-3 px-4 text-right font-black text-stone-600 uppercase">Total</td>
                                        <td className="py-3 px-4 text-right font-black text-emerald-600 text-lg">S/ {(parseFloat(data.cabecera.total || '0') || 0).toFixed(2)}</td>
                                    </tr>
                                ),
                                card: (
                                    <div className="flex items-center justify-between py-3 px-4">
                                        <span className="font-black text-stone-600 uppercase text-xs">Total</span>
                                        <span className="font-black text-emerald-600 text-lg">S/ {(parseFloat(data.cabecera.total || '0') || 0).toFixed(2)}</span>
                                    </div>
                                ),
                            }}
                            columns={[
                                {
                                    key: 'descripcion',
                                    header: 'Producto / Servicio',
                                    mobile: 'title',
                                    cellClassName: 'text-stone-800 font-medium',
                                    cell: (item: any) => item.descripcion,
                                },
                                {
                                    key: 'cantidad',
                                    header: 'Cant',
                                    align: 'right',
                                    cellClassName: 'text-stone-600',
                                    cell: (item: any) => item.cantidad,
                                },
                                {
                                    key: 'importe',
                                    header: 'Importe',
                                    align: 'right',
                                    mobile: 'meta',
                                    cellClassName: 'text-stone-800 font-bold',
                                    cell: (item: any) => <span className="font-bold text-stone-800">S/ {(item.cantidad * item.precio).toFixed(2)}</span>,
                                },
                            ]}
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-stone-100">
                        <Button variant="secondary" onClick={onClose} >
                            Cerrar
                        </Button>
                        <Button variant="primary" onClick={handlePrint} icon={<Printer className="w-4 h-4" />}>
                            Imprimir Ticket
                        </Button>
                    </div>
                </div>
            )}
        </Modal>
    );
}
