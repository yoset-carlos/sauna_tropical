import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Modal, Spinner, Badge, DataTable } from '../ui';
import api from '../../api/axios.config';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ReporteSesionModal } from './ReporteSesionModal';

interface HistorialCajaModalProps {
    isOpen: boolean;
    onClose: () => void;
}

// Helper para validar fechas
const isValidDate = (dateString: string | null | undefined): boolean => {
    if (!dateString) return false;
    if (dateString.startsWith('0000-00-00')) return false; // MySQL zero date
    try {
        const date = new Date(dateString);
        return !isNaN(date.getTime());
    } catch {
        return false;
    }
};

export function HistorialCajaModal({ isOpen, onClose }: HistorialCajaModalProps) {
    const [selectedSesionId, setSelectedSesionId] = useState<number | null>(null);

    const { data: sesiones, isLoading } = useQuery({
        queryKey: ['caja-historial'],
        queryFn: async () => {
            const res = await api.get('/caja/sesiones');
            return res.data.data;
        },
        enabled: isOpen, // Ojo: solo cargar cuando se abre
    });

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title="Historial de Sesiones de Caja" size="xl">
                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <Spinner size="lg" />
                    </div>
                ) : (
                    <DataTable
                        rows={sesiones}
                        rowKey={(sesion: any) => sesion.id}
                        minWidth="900px"
                        theadRowClassName="bg-sauna-control text-sauna-ink-secondary uppercase font-bold text-xs"
                        tbodyClassName="divide-y divide-sauna-border"
                        rowClassName="hover:bg-sauna-control transition-colors"
                        headerCellClassName="px-4 py-3"
                        bodyCellClassName="px-4 py-3"
                        empty={<p className="text-sauna-ink-muted">No hay registros de sesiones de caja.</p>}
                        columns={[
                            {
                                key: 'id',
                                header: 'ID',
                                mobile: 'title',
                                headerClassName: 'rounded-l-control',
                                cellClassName: 'font-black text-sauna-green',
                                cell: (sesion: any) => `#${sesion.id.toString().padStart(5, '0')}`,
                            },
                            {
                                key: 'fecha',
                                header: 'Fecha',
                                mobile: 'meta',
                                cellClassName: 'font-bold text-sauna-ink-secondary',
                                cell: (sesion: any) => isValidDate(sesion.fecha_apertura) ? format(new Date(sesion.fecha_apertura), "dd/MM/yyyy", { locale: es }) : '--',
                            },
                            {
                                key: 'apertura',
                                header: 'Apertura',
                                cell: (sesion: any) => (
                                    <div className="flex flex-col md:items-start items-end">
                                        <span className="font-bold text-sauna-ink text-xs">
                                            {isValidDate(sesion.fecha_apertura) ? format(new Date(sesion.fecha_apertura), "HH:mm", { locale: es }) : '--'}
                                        </span>
                                        <span className="text-2xs text-sauna-ink-muted uppercase tracking-tighter">
                                            {sesion.username_apertura || 'ADMIN'}
                                        </span>
                                    </div>
                                ),
                            },
                            {
                                key: 'cierre',
                                header: 'Cierre',
                                cell: (sesion: any) => (
                                    <div className="flex flex-col md:items-start items-end">
                                        <span className="font-bold text-sauna-ink text-xs">
                                            {isValidDate(sesion.fecha_cierre) ? format(new Date(sesion.fecha_cierre), "HH:mm", { locale: es }) : '--'}
                                        </span>
                                        <span className="text-2xs text-sauna-ink-muted uppercase tracking-tighter">
                                            {sesion.username_cierre || (sesion.estado === 'CERRADA' ? 'ADMIN' : '--')}
                                        </span>
                                    </div>
                                ),
                            },
                            {
                                key: 'estado',
                                header: 'Estado',
                                cell: (sesion: any) => (
                                    <Badge variant={sesion.estado === 'ABIERTA' ? 'success' : 'neutral'} className="text-2xs">
                                        {sesion.estado}
                                    </Badge>
                                ),
                            },
                            {
                                key: 'ventas',
                                header: 'Ventas',
                                align: 'center',
                                cell: (sesion: any) => (
                                    <span className="bg-sauna-green-soft text-sauna-green px-2 py-0.5 rounded-control font-black text-xs">
                                        +{sesion.total_ventas_count || 0}
                                    </span>
                                ),
                            },
                            {
                                key: 'gastos',
                                header: 'Gastos',
                                align: 'center',
                                cell: (sesion: any) => (
                                    <span className="bg-sauna-danger-soft text-sauna-danger px-2 py-0.5 rounded-control font-black text-xs">
                                        -{sesion.total_egresos_count || 0}
                                    </span>
                                ),
                            },
                            {
                                key: 'saldo',
                                header: 'Saldo Final',
                                align: 'right',
                                cellClassName: 'font-black text-sauna-ink',
                                cell: (sesion: any) => `S/ ${sesion.monto_final ? parseFloat(sesion.monto_final).toLocaleString('es-PE', { minimumFractionDigits: 2 }) : '--'}`,
                            },
                            {
                                key: 'acciones',
                                header: 'Acciones',
                                align: 'center',
                                mobile: 'actions',
                                headerClassName: 'rounded-r-control',
                                cell: (sesion: any) => (
                                    <button
                                        onClick={() => setSelectedSesionId(sesion.id)}
                                        className="inline-flex w-full md:w-auto items-center justify-center gap-1.5 px-3 py-1.5 bg-sauna-surface border border-sauna-border rounded-xl text-xs font-bold text-sauna-green hover:bg-sauna-green-soft hover:border-sauna-green/20 transition-colors shadow-sm"
                                    >
                                        <span className="text-sm">🖨️</span> Reporte
                                    </button>
                                ),
                            },
                        ]}
                    />
                )}
            </Modal>

            {/* Modal de Reporte Detallado */}
            <ReporteSesionModal
                isOpen={!!selectedSesionId}
                onClose={() => setSelectedSesionId(null)}
                sesionId={selectedSesionId}
            />
        </>
    );
}
