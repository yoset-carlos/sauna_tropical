import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Printer } from 'lucide-react';
import { Modal, Button, Spinner, DataTable } from '../ui';
import api from '../../api/axios.config';
import { BoletaModal } from '../boletas/BoletaModal';

interface Props {
    boletaId: number | null;
    onClose: () => void;
}

export function DetalleVentaModal({ boletaId, onClose }: Props) {
    /*
     * El ticket se enseña ENCIMA de este detalle, no en una pestaña nueva. Aquí
     * sí se apilan dos diálogos, y es lo correcto: se ha entrado a ver el
     * detalle y el ticket es un paso más adentro; al cerrarlo se vuelve al
     * detalle en vez de perderlo.
     */
    const [verTicket, setVerTicket] = useState(false);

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

    const handlePrint = () => setVerTicket(true);

    if (verTicket) {
        return <BoletaModal boletaId={boletaId} onClose={() => setVerTicket(false)} />;
    }

    return (
        <Modal
            isOpen={!!boletaId}
            onClose={onClose}
            title="Detalle del Comprobante"
        >
            {isLoading ? (
                <div className="p-8 flex justify-center"><Spinner size="lg" /></div>
            ) : isError || !data ? (
                <div className="p-8 text-center text-sauna-ink-secondary">
                    <p className="font-bold">Error al cargar el detalle</p>
                    <p className="text-sm">No se pudo obtener la información de la boleta.</p>
                    <Button variant="secondary" onClick={onClose} className="mt-4">Cerrar</Button>
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4 text-sm bg-sauna-control p-4 rounded-xl border border-sauna-border">
                        <div>
                            <span className="text-sauna-ink-muted font-bold text-xs uppercase block">Comprobante</span>
                            <span className="font-mono font-bold text-sauna-ink">{data.cabecera.serie}-{data.cabecera.numero_boleta}</span>
                        </div>
                        <div>
                            <span className="text-sauna-ink-muted font-bold text-xs uppercase block">Fecha</span>
                            <span className="font-bold text-sauna-ink">
                                {(() => {
                                    if (!data.cabecera.creado_at) return '-';
                                    const d = new Date(data.cabecera.creado_at);
                                    return isNaN(d.getTime()) ? '-' : format(d, "dd/MM/yyyy HH:mm", { locale: es });
                                })()}
                            </span>
                        </div>
                        <div>
                            <span className="text-sauna-ink-muted font-bold text-xs uppercase block">Cliente</span>
                            <span className="font-bold text-sauna-ink">{data.cabecera.cliente_nombre || 'VARIOS'}</span>
                        </div>
                        <div>
                            <span className="text-sauna-ink-muted font-bold text-xs uppercase block">Método Pago</span>
                            <span className="font-bold text-sauna-ink">{data.cabecera.metodo_pago}</span>
                        </div>
                    </div>

                    <div className="border rounded-xl overflow-hidden">
                        <DataTable
                            rows={data.items}
                            rowKey={(_item: any, idx: number) => idx}
                            minWidth="460px"
                            theadRowClassName="bg-sauna-control text-sauna-ink-secondary font-bold text-xs uppercase"
                            tbodyClassName="divide-y divide-sauna-border"
                            rowClassName=""
                            headerCellClassName="py-2 px-4"
                            bodyCellClassName="py-3 px-4"
                            empty={<p className="text-sauna-ink-muted text-sm">Esta boleta no tiene items</p>}
                            footer={{
                                className: 'bg-sauna-control',
                                tableRow: (
                                    <tr>
                                        <td colSpan={2} className="py-3 px-4 text-right font-black text-sauna-ink-secondary uppercase">Total</td>
                                        <td className="py-3 px-4 text-right font-black text-sauna-green text-lg">S/ {(parseFloat(data.cabecera.total || '0') || 0).toFixed(2)}</td>
                                    </tr>
                                ),
                                card: (
                                    <div className="flex items-center justify-between py-3 px-4">
                                        <span className="font-black text-sauna-ink-secondary uppercase text-xs">Total</span>
                                        <span className="font-black text-sauna-green text-lg">S/ {(parseFloat(data.cabecera.total || '0') || 0).toFixed(2)}</span>
                                    </div>
                                ),
                            }}
                            columns={[
                                {
                                    key: 'descripcion',
                                    header: 'Producto / Servicio',
                                    mobile: 'title',
                                    cellClassName: 'text-sauna-ink font-medium',
                                    cell: (item: any) => item.descripcion,
                                },
                                {
                                    key: 'cantidad',
                                    header: 'Cant',
                                    align: 'right',
                                    cellClassName: 'text-sauna-ink-secondary',
                                    cell: (item: any) => item.cantidad,
                                },
                                {
                                    key: 'importe',
                                    header: 'Importe',
                                    align: 'right',
                                    mobile: 'meta',
                                    cellClassName: 'text-sauna-ink font-bold',
                                    cell: (item: any) => <span className="font-bold text-sauna-ink">S/ {(item.cantidad * item.precio).toFixed(2)}</span>,
                                },
                            ]}
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-sauna-border">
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
