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
                <div className="text-center py-16 text-stone-400">No se encontraron datos.</div>
            ) : (
                <div>
                    {/* Print Button */}
                    <div className="flex justify-end mb-4">
                        <button
                            onClick={handlePrint}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-stone-900 text-white rounded-xl text-sm font-bold hover:bg-black transition-all"
                        >
                            <Printer className="w-4 h-4" />
                            Imprimir
                        </button>
                    </div>

                    <div id="reporte-sesion-print">
                        {/* Header */}
                        <div className="flex justify-between items-start mb-6 pb-4 border-b-2 border-stone-200">
                            <div>
                                <h2 className="text-xl font-black text-stone-900 tracking-tight">SAUNA TROPICAL</h2>
                                <p className="text-[11px] text-stone-400 mt-1">Sistema de Gestión</p>
                            </div>
                            <div className="text-right">
                                <p className="text-[10px] text-stone-400 uppercase tracking-widest font-bold">Acta de Cierre</p>
                                <p className="text-2xl font-black text-stone-900">#{String(sesion.id).padStart(6, '0')}</p>
                            </div>
                        </div>

                        {/* Datos de Operación */}
                        <div className="mb-6">
                            <h3 className="text-sm font-black text-stone-800 uppercase tracking-wider border-l-4 border-emerald-500 pl-3 mb-3">
                                Datos de Operación
                            </h3>
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div className="flex gap-2">
                                    <span className="font-bold text-stone-400 text-xs uppercase w-20">Fecha:</span>
                                    <span className="font-bold text-stone-800 text-xs">
                                        {isValidDate(sesion.fecha_apertura) ? format(new Date(sesion.fecha_apertura), "dd/MM/yyyy", { locale: es }) : '--'}
                                    </span>
                                </div>
                                <div className="flex gap-2">
                                    <span className="font-bold text-stone-400 text-xs uppercase w-20">Apertura:</span>
                                    <span className="font-bold text-stone-800 text-xs">
                                        {isValidDate(sesion.fecha_apertura) ? format(new Date(sesion.fecha_apertura), "HH:mm", { locale: es }) : '--'}
                                        {' '}
                                        <span className="text-stone-400">({sesion.username_apertura})</span>
                                    </span>
                                </div>
                                <div className="flex gap-2">
                                    <span className="font-bold text-stone-400 text-xs uppercase w-20">Estado:</span>
                                    <Badge variant={sesion.estado === 'ABIERTA' ? 'success' : 'neutral'} className="text-[10px]">
                                        {sesion.estado}
                                    </Badge>
                                </div>
                                <div className="flex gap-2">
                                    <span className="font-bold text-stone-400 text-xs uppercase w-20">Cierre:</span>
                                    <span className="font-bold text-stone-800 text-xs">
                                        {isValidDate(sesion.fecha_cierre) ? format(new Date(sesion.fecha_cierre), "HH:mm", { locale: es }) : '--'}
                                        {' '}
                                        <span className="text-stone-400">({sesion.username_apertura})</span>
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Resumen Financiero */}
                        <div className="mb-6">
                            <h3 className="text-sm font-black text-stone-800 uppercase tracking-wider border-l-4 border-emerald-500 pl-3 mb-3">
                                Resumen Financiero (Cuadre)
                            </h3>
                            {/* min-w: sin él la tabla se encoge al contenedor y el scroll nunca se activa */}
                            <div className="overflow-x-auto">
                            <table className="w-full min-w-[560px] text-sm border-collapse">
                                <thead>
                                    <tr className="bg-stone-50">
                                        <th className="text-left px-4 py-2.5 text-[11px] font-bold text-stone-500 uppercase">Concepto</th>
                                        <th className="text-right px-4 py-2.5 text-[11px] font-bold text-emerald-600 uppercase">Ingresos (+)</th>
                                        <th className="text-right px-4 py-2.5 text-[11px] font-bold text-red-500 uppercase">Egresos (-)</th>
                                        <th className="text-right px-4 py-2.5 text-[11px] font-bold text-stone-600 uppercase">Saldo</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="border-b border-stone-100">
                                        <td className="px-4 py-2.5 font-semibold text-stone-700">Saldo Inicial (Base)</td>
                                        <td className="px-4 py-2.5 text-right font-bold text-stone-600">{formatMoney(resumen.monto_inicial)}</td>
                                        <td className="px-4 py-2.5 text-right text-stone-300">-</td>
                                        <td className="px-4 py-2.5 text-right font-black text-stone-800">{formatMoney(resumen.monto_inicial)}</td>
                                    </tr>
                                    <tr className="border-b border-stone-100">
                                        <td className="px-4 py-2.5 font-semibold text-stone-700">
                                            Ventas ({resumen.cantidad_ventas})
                                        </td>
                                        <td className="px-4 py-2.5 text-right font-bold text-emerald-600">
                                            {formatMoney(resumen.ventas_efectivo + resumen.ventas_yape)}
                                        </td>
                                        <td className="px-4 py-2.5 text-right text-stone-300">-</td>
                                        <td className="px-4 py-2.5 text-right font-bold text-stone-700">
                                            {formatMoney(resumen.ventas_efectivo + resumen.ventas_yape)}
                                        </td>
                                    </tr>
                                    {resumen.ingresos_manuales > 0 && (
                                        <tr className="border-b border-stone-100">
                                            <td className="px-4 py-2.5 font-semibold text-stone-700">Ingresos Manuales</td>
                                            <td className="px-4 py-2.5 text-right font-bold text-blue-600">{formatMoney(resumen.ingresos_manuales)}</td>
                                            <td className="px-4 py-2.5 text-right text-stone-300">-</td>
                                            <td className="px-4 py-2.5 text-right font-bold text-stone-700">{formatMoney(resumen.ingresos_manuales)}</td>
                                        </tr>
                                    )}
                                    {resumen.total_egresos > 0 && (
                                        <tr className="border-b border-stone-100">
                                            <td className="px-4 py-2.5 font-semibold text-stone-700">Egresos</td>
                                            <td className="px-4 py-2.5 text-right text-stone-300">-</td>
                                            <td className="px-4 py-2.5 text-right font-bold text-red-600">{formatMoney(resumen.total_egresos)}</td>
                                            <td className="px-4 py-2.5 text-right font-bold text-red-600">-{formatMoney(resumen.total_egresos)}</td>
                                        </tr>
                                    )}
                                    {/* Saldo Teórico */}
                                    <tr className="bg-stone-900 text-white">
                                        <td className="px-4 py-3 font-black uppercase text-sm" colSpan={3}>Saldo Teórico (Sistema)</td>
                                        <td className="px-4 py-3 text-right font-black text-lg">{formatMoney(resumen.saldo_teorico)}</td>
                                    </tr>
                                    {/* Saldo Físico */}
                                    {sesion.estado === 'CERRADA' && (
                                        <>
                                            <tr className="border-b border-stone-200">
                                                <td className="px-4 py-3 font-black text-stone-800 uppercase text-sm" colSpan={3}>Saldo Físico (Conteo Real)</td>
                                                <td className="px-4 py-3 text-right font-black text-lg text-stone-900">{formatMoney(resumen.saldo_fisico)}</td>
                                            </tr>
                                            <tr>
                                                <td className="px-4 py-3 font-bold text-stone-500 uppercase text-xs" colSpan={3}>Diferencia (Faltante/Sobrante)</td>
                                                <td className={`px-4 py-3 text-right font-black text-base ${resumen.diferencia >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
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
                            <h3 className="text-sm font-black text-stone-800 uppercase tracking-wider border-l-4 border-emerald-500 pl-3 mb-3">
                                Desglose por Método de Pago
                            </h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                <div className="bg-emerald-50 rounded-xl p-3 text-center">
                                    <p className="text-[10px] font-bold text-emerald-500 uppercase">Efectivo</p>
                                    <p className="text-lg font-black text-emerald-700">{formatMoney(resumen.ventas_efectivo)}</p>
                                </div>
                                <div className="bg-purple-50 rounded-xl p-3 text-center">
                                    <p className="text-[10px] font-bold text-purple-500 uppercase">Yape</p>
                                    <p className="text-lg font-black text-purple-700">{formatMoney(resumen.ventas_yape)}</p>
                                </div>
                                {resumen.ventas_plin > 0 && (
                                    <div className="bg-sky-50 rounded-xl p-3 text-center">
                                        <p className="text-[10px] font-bold text-sky-500 uppercase">Plin</p>
                                        <p className="text-lg font-black text-sky-700">{formatMoney(resumen.ventas_plin)}</p>
                                    </div>
                                )}
                                {resumen.ventas_tarjeta > 0 && (
                                    <div className="bg-amber-50 rounded-xl p-3 text-center">
                                        <p className="text-[10px] font-bold text-amber-500 uppercase">Tarjeta</p>
                                        <p className="text-lg font-black text-amber-700">{formatMoney(resumen.ventas_tarjeta)}</p>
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
                                    <h3 className="text-sm font-black text-stone-800 uppercase tracking-wider border-l-4 border-emerald-500 pl-3 mb-3">
                                        Detalle de Ventas del Turno ({ventas.length})
                                    </h3>
                                    <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                                        <table className="w-full min-w-[720px] text-xs">
                                            <thead className="bg-emerald-50 sticky top-0">
                                                <tr>
                                                    <th className="text-left px-3 py-2 font-bold text-emerald-600 uppercase text-[10px]">#</th>
                                                    <th className="text-left px-3 py-2 font-bold text-emerald-600 uppercase text-[10px]">Hora</th>
                                                    <th className="text-left px-3 py-2 font-bold text-emerald-600 uppercase text-[10px]">Código</th>
                                                    <th className="text-left px-3 py-2 font-bold text-emerald-600 uppercase text-[10px]">Cliente / Concepto</th>
                                                    <th className="text-right px-3 py-2 font-bold text-emerald-600 uppercase text-[10px]">Efectivo</th>
                                                    <th className="text-right px-3 py-2 font-bold text-emerald-600 uppercase text-[10px]">Yape</th>
                                                    <th className="text-right px-3 py-2 font-bold text-emerald-600 uppercase text-[10px]">Total</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-stone-50">
                                                {ventas.map((mov: any, idx: number) => (
                                                    <tr key={idx} className="hover:bg-stone-50 transition-colors">
                                                        <td className="px-3 py-2 text-stone-400 font-mono">{idx + 1}</td>
                                                        <td className="px-3 py-2 font-mono text-stone-500">
                                                            {isValidDate(mov.fecha_hora) ? format(new Date(mov.fecha_hora), "HH:mm") : '--'}
                                                        </td>
                                                        <td className="px-3 py-2 font-bold text-stone-600">{mov.codigo}</td>
                                                        <td className="px-3 py-2 text-stone-700 max-w-[180px] truncate">{mov.descripcion}</td>
                                                        <td className="px-3 py-2 text-right font-semibold text-stone-600">
                                                            {parseFloat(mov.monto_efectivo || 0) > 0 ? formatMoney(parseFloat(mov.monto_efectivo)) : '-'}
                                                        </td>
                                                        <td className="px-3 py-2 text-right font-semibold text-purple-600">
                                                            {parseFloat(mov.monto_yape || 0) > 0 ? formatMoney(parseFloat(mov.monto_yape)) : '-'}
                                                        </td>
                                                        <td className="px-3 py-2 text-right font-black text-emerald-700">
                                                            {formatMoney(parseFloat(mov.monto))}
                                                        </td>
                                                    </tr>
                                                ))}
                                                {/* Subtotal */}
                                                <tr className="bg-emerald-50 border-t-2 border-emerald-200">
                                                    <td colSpan={6} className="px-3 py-2.5 font-black text-emerald-800 text-xs uppercase">
                                                        Total Ventas del Turno
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right font-black text-emerald-700 text-sm">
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
                                    <h3 className="text-sm font-black text-stone-800 uppercase tracking-wider border-l-4 border-red-500 pl-3 mb-3">
                                        Detalle de Gastos ({gastos.length})
                                    </h3>
                                    <div className="overflow-x-auto max-h-[250px] overflow-y-auto">
                                        <table className="w-full min-w-[720px] text-xs">
                                            <thead className="bg-red-50 sticky top-0">
                                                <tr>
                                                    <th className="text-left px-3 py-2 font-bold text-red-500 uppercase text-[10px]">#</th>
                                                    <th className="text-left px-3 py-2 font-bold text-red-500 uppercase text-[10px]">Hora</th>
                                                    <th className="text-left px-3 py-2 font-bold text-red-500 uppercase text-[10px]">Código</th>
                                                    <th className="text-left px-3 py-2 font-bold text-red-500 uppercase text-[10px]">Concepto</th>
                                                    <th className="text-right px-3 py-2 font-bold text-red-500 uppercase text-[10px]">Monto</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-stone-50">
                                                {gastos.map((mov: any, idx: number) => (
                                                    <tr key={idx} className="hover:bg-red-50/30 transition-colors">
                                                        <td className="px-3 py-2 text-stone-400 font-mono">{idx + 1}</td>
                                                        <td className="px-3 py-2 font-mono text-stone-500">
                                                            {isValidDate(mov.fecha_hora) ? format(new Date(mov.fecha_hora), "HH:mm") : '--'}
                                                        </td>
                                                        <td className="px-3 py-2 font-bold text-stone-600">{mov.codigo}</td>
                                                        <td className="px-3 py-2 text-stone-700 max-w-[200px] truncate">{mov.descripcion}</td>
                                                        <td className="px-3 py-2 text-right font-black text-red-600">
                                                            - {formatMoney(parseFloat(mov.monto))}
                                                        </td>
                                                    </tr>
                                                ))}
                                                {/* Subtotal */}
                                                <tr className="bg-red-50 border-t-2 border-red-200">
                                                    <td colSpan={4} className="px-3 py-2.5 font-black text-red-800 text-xs uppercase">
                                                        Total Gastos del Turno
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right font-black text-red-700 text-sm">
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
                            <div className="mt-4 p-4 bg-stone-50 rounded-xl">
                                <h3 className="text-xs font-black text-stone-500 uppercase mb-2">Notas</h3>
                                {sesion.notas_apertura && (
                                    <p className="text-xs text-stone-600"><strong>Apertura:</strong> {sesion.notas_apertura}</p>
                                )}
                                {sesion.notas_cierre && (
                                    <p className="text-xs text-stone-600 mt-1"><strong>Cierre:</strong> {sesion.notas_cierre}</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </Modal>
    );
}
