import { useQuery } from '@tanstack/react-query';
import { Modal, Spinner, Badge } from '../ui';
import api from '../../api/axios.config';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Printer } from 'lucide-react';

interface ReporteSesionModalProps {
    isOpen: boolean;
    onClose: () => void;
    sesionId: number | null;
}

const isValidDate = (dateString: string | null | undefined): boolean => {
    if (!dateString) return false;
    if (dateString.startsWith('0000-00-00')) return false;
    try {
        return !isNaN(new Date(dateString).getTime());
    } catch { return false; }
};

const formatMoney = (val: number) => `S/ ${val.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function ReporteSesionModal({ isOpen, onClose, sesionId }: ReporteSesionModalProps) {
    const { data, isLoading } = useQuery({
        queryKey: ['caja-sesion-detalle', sesionId],
        queryFn: async () => {
            const res = await api.get(`/caja/sesion-detalle?id=${sesionId}`);
            return res.data.data;
        },
        enabled: isOpen && !!sesionId,
    });

    const handlePrint = () => {
        const printContent = document.getElementById('reporte-sesion-print');
        if (!printContent) return;
        const win = window.open('', '_blank');
        if (!win) return;
        win.document.write(`
            <html><head><title>Acta de Cierre #${String(data?.sesion?.id || '').padStart(6, '0')}</title>
            <style>
                * { margin: 0; padding: 0; box-sizing: border-box; }
                body { font-family: 'Segoe UI', Arial, sans-serif; padding: 24px; color: #1a1a1a; font-size: 13px; }
                .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 2px solid #e5e5e5; }
                .titulo { font-size: 18px; font-weight: 800; color: #0f172a; }
                .subtitulo { font-size: 11px; color: #64748b; margin-top: 4px; }
                .acta-num { font-size: 24px; font-weight: 900; color: #0f172a; text-align: right; }
                .acta-label { font-size: 10px; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; text-align: right; }
                .seccion { margin-bottom: 20px; }
                .seccion-titulo { font-size: 13px; font-weight: 800; color: #0f172a; border-left: 3px solid #059669; padding-left: 10px; margin-bottom: 12px; text-transform: uppercase; }
                .datos-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
                .dato { display: flex; gap: 8px; }
                .dato-label { font-weight: 700; color: #64748b; min-width: 80px; font-size: 12px; }
                .dato-valor { font-weight: 600; color: #1e293b; font-size: 12px; }
                table { width: 100%; border-collapse: collapse; margin-top: 8px; }
                th { background: #f1f5f9; padding: 8px 12px; text-align: left; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; border-bottom: 2px solid #e2e8f0; }
                td { padding: 8px 12px; border-bottom: 1px solid #f1f5f9; font-size: 12px; }
                .text-right { text-align: right; }
                .text-center { text-align: center; }
                .total-row { background: #f8fafc; font-weight: 800; }
                .total-row td { border-top: 2px solid #e2e8f0; font-size: 13px; }
                .saldo-teorico { background: #0f172a; color: white; }
                .saldo-teorico td { color: white; font-weight: 800; font-size: 14px; }
                .saldo-fisico td { font-weight: 800; font-size: 14px; }
                .diferencia td { font-weight: 800; font-size: 13px; }
                .positivo { color: #059669; }
                .negativo { color: #dc2626; }
                .mov-table th { font-size: 10px; }
                .mov-table td { font-size: 11px; padding: 6px 10px; }
                .badge { display: inline-block; padding: 2px 8px; border-radius: 8px; font-size: 10px; font-weight: 700; }
                .badge-venta { background: #ecfdf5; color: #059669; }
                .badge-egreso { background: #fef2f2; color: #dc2626; }
                .badge-ingreso { background: #eff6ff; color: #2563eb; }
                @media print { body { padding: 12px; } }
            </style></head><body>${printContent.innerHTML}</body></html>
        `);
        win.document.close();
        win.print();
    };

    const sesion = data?.sesion;
    const resumen = data?.resumen;
    const movimientos = data?.movimientos;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="" size="xl">
            {isLoading ? (
                <div className="flex justify-center py-16">
                    <Spinner size="lg" />
                </div>
            ) : !data ? (
                <div className="text-center py-16 text-sauna-ink-muted">No se encontraron datos.</div>
            ) : (
                <div>
                    {/* Print Button */}
                    <div className="flex justify-end mb-4">
                        <button
                            onClick={handlePrint}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-sauna-ink text-sauna-canvas rounded-xl text-sm font-bold hover:opacity-90 transition-opacity"
                        >
                            <Printer className="w-4 h-4" />
                            Imprimir
                        </button>
                    </div>

                    <div id="reporte-sesion-print">
                        {/* Header */}
                        <div className="flex justify-between items-start mb-6 pb-4 border-b-2 border-sauna-border">
                            <div>
                                <h2 className="text-xl font-black text-sauna-ink tracking-tight">SAUNA TROPICAL</h2>
                                <p className="text-[11px] text-sauna-ink-muted mt-1">Sistema de Gestión</p>
                            </div>
                            <div className="text-right">
                                <p className="text-[10px] text-sauna-ink-muted uppercase tracking-widest font-bold">Acta de Cierre</p>
                                <p className="text-2xl font-black text-sauna-ink">#{String(sesion.id).padStart(6, '0')}</p>
                            </div>
                        </div>

                        {/* Datos de Operación */}
                        <div className="mb-6">
                            <h3 className="text-sm font-black text-sauna-ink uppercase tracking-wider border-l-4 border-sauna-green pl-3 mb-3">
                                Datos de Operación
                            </h3>
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div className="flex gap-2">
                                    <span className="font-bold text-sauna-ink-muted text-xs uppercase w-20">Fecha:</span>
                                    <span className="font-bold text-sauna-ink text-xs">
                                        {isValidDate(sesion.fecha_apertura) ? format(new Date(sesion.fecha_apertura), "dd/MM/yyyy", { locale: es }) : '--'}
                                    </span>
                                </div>
                                <div className="flex gap-2">
                                    <span className="font-bold text-sauna-ink-muted text-xs uppercase w-20">Apertura:</span>
                                    <span className="font-bold text-sauna-ink text-xs">
                                        {isValidDate(sesion.fecha_apertura) ? format(new Date(sesion.fecha_apertura), "HH:mm", { locale: es }) : '--'}
                                        {' '}
                                        <span className="text-sauna-ink-muted">({sesion.username_apertura})</span>
                                    </span>
                                </div>
                                <div className="flex gap-2">
                                    <span className="font-bold text-sauna-ink-muted text-xs uppercase w-20">Estado:</span>
                                    <Badge variant={sesion.estado === 'ABIERTA' ? 'success' : 'neutral'} className="text-[10px]">
                                        {sesion.estado}
                                    </Badge>
                                </div>
                                <div className="flex gap-2">
                                    <span className="font-bold text-sauna-ink-muted text-xs uppercase w-20">Cierre:</span>
                                    <span className="font-bold text-sauna-ink text-xs">
                                        {isValidDate(sesion.fecha_cierre) ? format(new Date(sesion.fecha_cierre), "HH:mm", { locale: es }) : '--'}
                                        {' '}
                                        <span className="text-sauna-ink-muted">({sesion.username_apertura})</span>
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Resumen Financiero */}
                        <div className="mb-6">
                            <h3 className="text-sm font-black text-sauna-ink uppercase tracking-wider border-l-4 border-sauna-green pl-3 mb-3">
                                Resumen Financiero (Cuadre)
                            </h3>
                            {/* min-w: sin él la tabla se encoge al contenedor y el scroll nunca se activa */}
                            <div className="overflow-x-auto">
                            <table className="w-full min-w-[560px] text-sm border-collapse">
                                <thead>
                                    <tr className="bg-sauna-control">
                                        <th className="text-left px-4 py-2.5 text-[11px] font-bold text-sauna-ink-secondary uppercase">Concepto</th>
                                        <th className="text-right px-4 py-2.5 text-[11px] font-bold text-sauna-green uppercase">Ingresos (+)</th>
                                        <th className="text-right px-4 py-2.5 text-[11px] font-bold text-sauna-danger uppercase">Egresos (-)</th>
                                        <th className="text-right px-4 py-2.5 text-[11px] font-bold text-sauna-ink-secondary uppercase">Saldo</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="border-b border-sauna-border">
                                        <td className="px-4 py-2.5 font-semibold text-sauna-ink-secondary">Saldo Inicial (Base)</td>
                                        <td className="px-4 py-2.5 text-right font-bold text-sauna-ink-secondary">{formatMoney(resumen.monto_inicial)}</td>
                                        <td className="px-4 py-2.5 text-right text-sauna-ink-muted">-</td>
                                        <td className="px-4 py-2.5 text-right font-black text-sauna-ink">{formatMoney(resumen.monto_inicial)}</td>
                                    </tr>
                                    <tr className="border-b border-sauna-border">
                                        <td className="px-4 py-2.5 font-semibold text-sauna-ink-secondary">
                                            Ventas ({resumen.cantidad_ventas})
                                        </td>
                                        <td className="px-4 py-2.5 text-right font-bold text-sauna-green">
                                            {formatMoney(resumen.ventas_efectivo + resumen.ventas_yape)}
                                        </td>
                                        <td className="px-4 py-2.5 text-right text-sauna-ink-muted">-</td>
                                        <td className="px-4 py-2.5 text-right font-bold text-sauna-ink-secondary">
                                            {formatMoney(resumen.ventas_efectivo + resumen.ventas_yape)}
                                        </td>
                                    </tr>
                                    {resumen.ingresos_manuales > 0 && (
                                        <tr className="border-b border-sauna-border">
                                            <td className="px-4 py-2.5 font-semibold text-sauna-ink-secondary">Ingresos Manuales</td>
                                            <td className="px-4 py-2.5 text-right font-bold text-sauna-info">{formatMoney(resumen.ingresos_manuales)}</td>
                                            <td className="px-4 py-2.5 text-right text-sauna-ink-muted">-</td>
                                            <td className="px-4 py-2.5 text-right font-bold text-sauna-ink-secondary">{formatMoney(resumen.ingresos_manuales)}</td>
                                        </tr>
                                    )}
                                    {resumen.total_egresos > 0 && (
                                        <tr className="border-b border-sauna-border">
                                            <td className="px-4 py-2.5 font-semibold text-sauna-ink-secondary">Egresos</td>
                                            <td className="px-4 py-2.5 text-right text-sauna-ink-muted">-</td>
                                            <td className="px-4 py-2.5 text-right font-bold text-sauna-danger">{formatMoney(resumen.total_egresos)}</td>
                                            <td className="px-4 py-2.5 text-right font-bold text-sauna-danger">-{formatMoney(resumen.total_egresos)}</td>
                                        </tr>
                                    )}
                                    {/* Saldo Teórico */}
                                    <tr className="bg-sauna-ink text-sauna-canvas">
                                        <td className="px-4 py-3 font-black uppercase text-sm" colSpan={3}>Saldo Teórico (Sistema)</td>
                                        <td className="px-4 py-3 text-right font-black text-lg">{formatMoney(resumen.saldo_teorico)}</td>
                                    </tr>
                                    {/* Saldo Físico */}
                                    {sesion.estado === 'CERRADA' && (
                                        <>
                                            <tr className="border-b border-sauna-border">
                                                <td className="px-4 py-3 font-black text-sauna-ink uppercase text-sm" colSpan={3}>Saldo Físico (Conteo Real)</td>
                                                <td className="px-4 py-3 text-right font-black text-lg text-sauna-ink">{formatMoney(resumen.saldo_fisico)}</td>
                                            </tr>
                                            <tr>
                                                <td className="px-4 py-3 font-bold text-sauna-ink-secondary uppercase text-xs" colSpan={3}>Diferencia (Faltante/Sobrante)</td>
                                                <td className={`px-4 py-3 text-right font-black text-base ${resumen.diferencia >= 0 ? 'text-sauna-green' : 'text-sauna-danger'}`}>
                                                    {formatMoney(resumen.diferencia)}
                                                </td>
                                            </tr>
                                        </>
                                    )}
                                </tbody>
                            </table>
                            </div>
                        </div>

                        {/* Desglose por Método */}
                        <div className="mb-6">
                            <h3 className="text-sm font-black text-sauna-ink uppercase tracking-wider border-l-4 border-sauna-green pl-3 mb-3">
                                Desglose por Método de Pago
                            </h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                <div className="bg-sauna-green-soft rounded-xl p-3 text-center">
                                    <p className="text-[10px] font-bold text-sauna-green uppercase">Efectivo</p>
                                    <p className="text-lg font-black text-sauna-green">{formatMoney(resumen.ventas_efectivo)}</p>
                                </div>
                                <div className="bg-sauna-info-soft rounded-xl p-3 text-center">
                                    <p className="text-[10px] font-bold text-sauna-info uppercase">Yape</p>
                                    <p className="text-lg font-black text-sauna-info">{formatMoney(resumen.ventas_yape)}</p>
                                </div>
                                {resumen.ventas_plin > 0 && (
                                    <div className="bg-sauna-info-soft rounded-xl p-3 text-center">
                                        <p className="text-[10px] font-bold text-sauna-info uppercase">Plin</p>
                                        <p className="text-lg font-black text-sauna-info">{formatMoney(resumen.ventas_plin)}</p>
                                    </div>
                                )}
                                {resumen.ventas_tarjeta > 0 && (
                                    <div className="bg-sauna-warning-soft rounded-xl p-3 text-center">
                                        <p className="text-[10px] font-bold text-sauna-warning uppercase">Tarjeta</p>
                                        <p className="text-lg font-black text-sauna-warning">{formatMoney(resumen.ventas_tarjeta)}</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Detalle de Ventas del Turno */}
                        {(() => {
                            const ventas = movimientos?.filter((m: any) => m.tipo_movimiento === 'VENTA' || (m.tipo_movimiento === 'INGRESO' && m.tipo_flujo === 'INGRESO')) || [];
                            if (ventas.length === 0) return null;
                            const totalVentas = ventas.reduce((sum: number, m: any) => sum + parseFloat(m.monto || 0), 0);
                            return (
                                <div className="mb-6">
                                    <h3 className="text-sm font-black text-sauna-ink uppercase tracking-wider border-l-4 border-sauna-green pl-3 mb-3">
                                        Detalle de Ventas del Turno ({ventas.length})
                                    </h3>
                                    <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                                        <table className="w-full min-w-[720px] text-xs">
                                            <thead className="bg-sauna-green-soft sticky top-0">
                                                <tr>
                                                    <th className="text-left px-3 py-2 font-bold text-sauna-green uppercase text-[10px]">#</th>
                                                    <th className="text-left px-3 py-2 font-bold text-sauna-green uppercase text-[10px]">Hora</th>
                                                    <th className="text-left px-3 py-2 font-bold text-sauna-green uppercase text-[10px]">Código</th>
                                                    <th className="text-left px-3 py-2 font-bold text-sauna-green uppercase text-[10px]">Cliente / Concepto</th>
                                                    <th className="text-right px-3 py-2 font-bold text-sauna-green uppercase text-[10px]">Efectivo</th>
                                                    <th className="text-right px-3 py-2 font-bold text-sauna-green uppercase text-[10px]">Yape</th>
                                                    <th className="text-right px-3 py-2 font-bold text-sauna-green uppercase text-[10px]">Total</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-sauna-border">
                                                {ventas.map((mov: any, idx: number) => (
                                                    <tr key={idx} className="hover:bg-sauna-control transition-colors">
                                                        <td className="px-3 py-2 text-sauna-ink-muted font-mono">{idx + 1}</td>
                                                        <td className="px-3 py-2 font-mono text-sauna-ink-secondary">
                                                            {isValidDate(mov.fecha_hora) ? format(new Date(mov.fecha_hora), "HH:mm") : '--'}
                                                        </td>
                                                        <td className="px-3 py-2 font-bold text-sauna-ink-secondary">{mov.codigo}</td>
                                                        <td className="px-3 py-2 text-sauna-ink-secondary max-w-[180px] truncate">{mov.descripcion}</td>
                                                        <td className="px-3 py-2 text-right font-semibold text-sauna-ink-secondary">
                                                            {parseFloat(mov.monto_efectivo || 0) > 0 ? formatMoney(parseFloat(mov.monto_efectivo)) : '-'}
                                                        </td>
                                                        <td className="px-3 py-2 text-right font-semibold text-sauna-info">
                                                            {parseFloat(mov.monto_yape || 0) > 0 ? formatMoney(parseFloat(mov.monto_yape)) : '-'}
                                                        </td>
                                                        <td className="px-3 py-2 text-right font-black text-sauna-green">
                                                            {formatMoney(parseFloat(mov.monto))}
                                                        </td>
                                                    </tr>
                                                ))}
                                                {/* Subtotal */}
                                                <tr className="bg-sauna-green-soft border-t-2 border-sauna-green/20">
                                                    <td colSpan={6} className="px-3 py-2.5 font-black text-sauna-green text-xs uppercase">
                                                        Total Ventas del Turno
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right font-black text-sauna-green text-sm">
                                                        {formatMoney(totalVentas)}
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Detalle de Gastos */}
                        {(() => {
                            const gastos = movimientos?.filter((m: any) => m.tipo_flujo === 'EGRESO') || [];
                            if (gastos.length === 0) return null;
                            const totalGastos = gastos.reduce((sum: number, m: any) => sum + parseFloat(m.monto || 0), 0);
                            return (
                                <div className="mb-6">
                                    <h3 className="text-sm font-black text-sauna-ink uppercase tracking-wider border-l-4 border-sauna-danger pl-3 mb-3">
                                        Detalle de Gastos ({gastos.length})
                                    </h3>
                                    <div className="overflow-x-auto max-h-[250px] overflow-y-auto">
                                        <table className="w-full min-w-[720px] text-xs">
                                            <thead className="bg-sauna-danger-soft sticky top-0">
                                                <tr>
                                                    <th className="text-left px-3 py-2 font-bold text-sauna-danger uppercase text-[10px]">#</th>
                                                    <th className="text-left px-3 py-2 font-bold text-sauna-danger uppercase text-[10px]">Hora</th>
                                                    <th className="text-left px-3 py-2 font-bold text-sauna-danger uppercase text-[10px]">Código</th>
                                                    <th className="text-left px-3 py-2 font-bold text-sauna-danger uppercase text-[10px]">Concepto</th>
                                                    <th className="text-right px-3 py-2 font-bold text-sauna-danger uppercase text-[10px]">Monto</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-sauna-border">
                                                {gastos.map((mov: any, idx: number) => (
                                                    <tr key={idx} className="hover:bg-sauna-danger-soft/30 transition-colors">
                                                        <td className="px-3 py-2 text-sauna-ink-muted font-mono">{idx + 1}</td>
                                                        <td className="px-3 py-2 font-mono text-sauna-ink-secondary">
                                                            {isValidDate(mov.fecha_hora) ? format(new Date(mov.fecha_hora), "HH:mm") : '--'}
                                                        </td>
                                                        <td className="px-3 py-2 font-bold text-sauna-ink-secondary">{mov.codigo}</td>
                                                        <td className="px-3 py-2 text-sauna-ink-secondary max-w-[200px] truncate">{mov.descripcion}</td>
                                                        <td className="px-3 py-2 text-right font-black text-sauna-danger">
                                                            - {formatMoney(parseFloat(mov.monto))}
                                                        </td>
                                                    </tr>
                                                ))}
                                                {/* Subtotal */}
                                                <tr className="bg-sauna-danger-soft border-t-2 border-sauna-danger/20">
                                                    <td colSpan={4} className="px-3 py-2.5 font-black text-sauna-danger text-xs uppercase">
                                                        Total Gastos del Turno
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right font-black text-sauna-danger text-sm">
                                                        - {formatMoney(totalGastos)}
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Notas */}
                        {(sesion.notas_apertura || sesion.notas_cierre) && (
                            <div className="mt-4 p-4 bg-sauna-control rounded-xl">
                                <h3 className="text-xs font-black text-sauna-ink-secondary uppercase mb-2">Notas</h3>
                                {sesion.notas_apertura && (
                                    <p className="text-xs text-sauna-ink-secondary"><strong>Apertura:</strong> {sesion.notas_apertura}</p>
                                )}
                                {sesion.notas_cierre && (
                                    <p className="text-xs text-sauna-ink-secondary mt-1"><strong>Cierre:</strong> {sesion.notas_cierre}</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </Modal>
    );
}
