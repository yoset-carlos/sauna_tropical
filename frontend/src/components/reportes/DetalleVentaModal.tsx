interface DetalleVenta {
    descripcion: string;
    cantidad: number;
    precio: number;
}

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
                <div className="space-y-5">
                    <dl className="grid grid-cols-1 gap-x-5 gap-y-3 rounded-card bg-sauna-control p-4 text-sm sm:grid-cols-2">
                        <div>
                            <dt className="text-sm font-semibold text-sauna-ink-muted">Comprobante</dt>
                            <dd className="font-mono font-semibold text-sauna-ink">{data.cabecera.serie}-{data.cabecera.numero_boleta}</dd>
                        </div>
                        <div>
                            <dt className="text-sm font-semibold text-sauna-ink-muted">Fecha</dt>
                            <dd className="font-semibold text-sauna-ink">
                                {(() => {
                                    if (!data.cabecera.creado_at) return '-';
                                    const d = new Date(data.cabecera.creado_at);
                                    return isNaN(d.getTime()) ? '-' : format(d, "dd/MM/yyyy HH:mm", { locale: es });
                                })()}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-sm font-semibold text-sauna-ink-muted">Cliente</dt>
                            <dd className="font-semibold text-sauna-ink">{data.cabecera.cliente_nombre || 'VARIOS'}</dd>
                        </div>
                        <div>
                            <dt className="text-sm font-semibold text-sauna-ink-muted">Método de pago</dt>
                            <dd className="font-semibold text-sauna-ink">{data.cabecera.metodo_pago}</dd>
                        </div>
                    </dl>

                    <div>
                        <DataTable
                            rows={data.items}
                            rowKey={(_item: DetalleVenta, idx: number) => idx}
                            minWidth="460px"
                            tbodyClassName="divide-y divide-sauna-border"
                            empty={<p className="text-sauna-ink-muted text-sm">Esta boleta no tiene items</p>}
                            footer={{
                                className: 'bg-sauna-control',
                                tableRow: (
                                    <tr>
                                        <td colSpan={2} className="px-4 py-3 text-right font-semibold text-sauna-ink-secondary">Total</td>
                                        <td className="cifras px-4 py-3 text-right text-lg font-bold text-sauna-green">S/ {(parseFloat(String(data.cabecera.total || '0')) || 0).toFixed(2)}</td>
                                    </tr>
                                ),
                                card: (
                                    <div className="flex items-center justify-between py-3 px-4">
                                        <span className="text-sm font-semibold text-sauna-ink-secondary">Total</span>
                                        <span className="cifras text-lg font-bold text-sauna-green">S/ {(parseFloat(String(data.cabecera.total || '0')) || 0).toFixed(2)}</span>
                                    </div>
                                ),
                            }}
                            columns={[
                                {
                                    key: 'descripcion',
                                    header: 'Producto / Servicio',
                                    mobile: 'title',
                                    cellClassName: 'text-sauna-ink font-medium',
                                    cell: (item: DetalleVenta) => item.descripcion,
                                },
                                {
                                    key: 'cantidad',
                                    header: 'Cant',
                                    align: 'right',
                                    cellClassName: 'text-sauna-ink-secondary',
                                    cell: (item: DetalleVenta) => item.cantidad,
                                },
                                {
                                    key: 'importe',
                                    header: 'Importe',
                                    align: 'right',
                                    mobile: 'meta',
                                    cellClassName: 'text-sauna-ink font-bold',
                                    cell: (item: DetalleVenta) => <span className="cifras font-semibold text-sauna-ink">S/ {(item.cantidad * item.precio).toFixed(2)}</span>,
                                },
                            ]}
                        />
                    </div>

                    <div className="flex flex-col-reverse gap-2 border-t border-sauna-border pt-4 sm:flex-row sm:justify-end">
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
