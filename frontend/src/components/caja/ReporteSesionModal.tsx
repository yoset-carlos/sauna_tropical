import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
    AlertTriangle,
    CheckCircle2,
    Coins,
    CreditCard,
    FileCheck2,
    Printer,
    QrCode,
    Receipt,
    TrendingDown,
} from 'lucide-react';
import api from '../../api/axios.config';
import { useEmpresa } from '../../hooks/useEmpresa';
import { Badge, Modal, Spinner } from '../ui';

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
    } catch {
        return false;
    }
};

const formatMoney = (val: number) =>
    `S/ ${val.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function ReporteSesionModal({ isOpen, onClose, sesionId }: ReporteSesionModalProps) {
    const { data: empresa } = useEmpresa();
    const { data, isLoading } = useQuery({
        queryKey: ['caja-sesion-detalle', sesionId],
        queryFn: async () => {
            const res = await api.get(`/caja/sesion-detalle?id=${sesionId}`);
            return res.data.data;
        },
        enabled: isOpen && !!sesionId,
    });

    const sesion = data?.sesion;
    const resumen = data?.resumen;
    const movimientos = data?.movimientos;
    const nombreEmpresa = empresa?.nombre || 'Sauna Tropical';
    const rucEmpresa = empresa?.ruc || '';
    const direccionEmpresa = empresa?.direccion || '';

    const handlePrint = () => {
        const printContent = document.getElementById('reporte-sesion-print');
        if (!printContent) return;
        const win = window.open('', '_blank');
        if (!win) return;
        win.document.write(`
            <html><head><title>Acta de Cierre #${String(sesion?.id || '').padStart(6, '0')}</title>
            <style>
                * { margin: 0; padding: 0; box-sizing: border-box; }
                body { font-family: 'Segoe UI', Arial, sans-serif; padding: 24px; color: #0f172a; font-size: 12px; }
                .print-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; padding-bottom: 14px; border-bottom: 2px solid #cbd5e1; }
                .print-brand { font-size: 18px; font-weight: 800; color: #0f172a; text-transform: uppercase; }
                .print-meta { font-size: 11px; color: #475569; margin-top: 2px; }
                .print-num { font-size: 22px; font-weight: 900; color: #047857; text-align: right; font-variant-numeric: tabular-nums; }
                .print-label { font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; text-align: right; }
                h3 { font-size: 12px; font-weight: 800; color: #0f172a; border-left: 3px solid #047857; padding-left: 8px; margin: 16px 0 8px; text-transform: uppercase; }
                table { width: 100%; border-collapse: collapse; margin-top: 6px; }
                th { background: #f1f5f9; padding: 7px 10px; text-align: left; font-size: 10px; font-weight: 700; text-transform: uppercase; color: #475569; border-bottom: 1px solid #cbd5e1; }
                td { padding: 7px 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; }
                .text-right { text-align: right; }
                .grid-datos { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; background: #f8fafc; padding: 10px; border: 1px solid #e2e8f0; border-radius: 6px; }
                .grid-pagos { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 8px; }
                .pago-box { border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px; text-align: center; }
                .firmas { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 42px; padding-top: 10px; }
                .firma-linea { border-top: 1px solid #334155; padding-top: 6px; text-align: center; font-size: 11px; color: #334155; }
                @media print { body { padding: 10px; } }
            </style></head><body>${printContent.innerHTML}</body></html>
        `);
        win.document.close();
        win.print();
    };

    const diferencia = Number(resumen?.diferencia ?? 0);
    const estadoCuadre =
        Math.abs(diferencia) < 0.01 ? 'Cuadrado' : diferencia > 0 ? 'Sobrante' : 'Faltante';

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Acta de Arqueo y Cierre #${String(sesionId ?? '').padStart(6, '0')}`}
            size="xl"
        >
            {isLoading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-16">
                    <Spinner size="lg" />
                    <p className="text-xs font-semibold text-sauna-ink-secondary">Generando acta de cierre…</p>
                </div>
            ) : !data ? (
                <div className="py-16 text-center text-sm text-sauna-ink-muted">
                    No se encontraron datos para esta sesión de caja.
                </div>
            ) : (
                <div className="space-y-5">
                    {/* Barra de acciones */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-sky-500/25 bg-gradient-to-r from-sky-500/10 via-emerald-500/5 to-transparent px-4 py-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-sauna-ink-secondary">
                            <FileCheck2 className="size-4 text-sky-500 dark:text-sky-400" />
                            <span>Documento de control interno y arqueo de turno</span>
                        </div>
                        <button
                            type="button"
                            onClick={handlePrint}
                            className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-sky-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-sky-600/25 transition-all duration-150 hover:bg-sky-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:scale-95"
                        >
                            <Printer className="size-4" />
                            <span>Imprimir acta</span>
                        </button>
                    </div>

                    <div id="reporte-sesion-print" className="space-y-6">
                        {/* Cabecera oficial del acta */}
                        <div className="print-header flex flex-wrap items-start justify-between gap-4 border-b-2 border-sauna-border pb-4">
                            <div>
                                <h2 className="print-brand text-xl font-black uppercase tracking-tight text-sauna-ink">
                                    {nombreEmpresa}
                                </h2>
                                <p className="print-meta mt-0.5 text-xs text-sauna-ink-secondary">
                                    {rucEmpresa ? `RUC: ${rucEmpresa}` : 'Control de Turno y Arqueo de Caja'}
                                    {direccionEmpresa ? ` · ${direccionEmpresa}` : ''}
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="print-label text-2xs font-bold uppercase tracking-widest text-sauna-ink-muted">
                                    Acta de Cierre de Caja
                                </p>
                                <p className="print-num mono text-2xl font-black text-sauna-green cifras">
                                    #{String(sesion.id).padStart(6, '0')}
                                </p>
                            </div>
                        </div>

                        {/* Datos de Operación */}
                        <section>
                            <h3 className="mb-3 border-l-4 border-sauna-green pl-3 text-xs font-black uppercase tracking-wider text-sauna-ink">
                                Datos de Operación del Turno
                            </h3>
                            <div className="grid-datos grid grid-cols-2 gap-3 rounded-card border border-sauna-border bg-sauna-control/50 p-4 sm:grid-cols-4">
                                <div>
                                    <p className="text-2xs font-bold uppercase text-sauna-ink-muted">Fecha</p>
                                    <p className="mt-1 text-sm font-bold text-sauna-ink cifras">
                                        {isValidDate(sesion.fecha_apertura)
                                            ? format(new Date(sesion.fecha_apertura), 'dd/MM/yyyy', { locale: es })
                                            : '--'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-2xs font-bold uppercase text-sauna-ink-muted">Apertura</p>
                                    <p className="mt-1 text-sm font-bold text-sauna-ink cifras">
                                        {isValidDate(sesion.fecha_apertura)
                                            ? format(new Date(sesion.fecha_apertura), 'HH:mm', { locale: es })
                                            : '--'}
                                    </p>
                                    <p className="text-2xs text-sauna-ink-secondary">{sesion.username_apertura}</p>
                                </div>
                                <div>
                                    <p className="text-2xs font-bold uppercase text-sauna-ink-muted">Cierre</p>
                                    <p className="mt-1 text-sm font-bold text-sauna-ink cifras">
                                        {isValidDate(sesion.fecha_cierre)
                                            ? format(new Date(sesion.fecha_cierre), 'HH:mm', { locale: es })
                                            : 'En curso'}
                                    </p>
                                    <p className="text-2xs text-sauna-ink-secondary">
                                        {sesion.username_cierre || (sesion.estado === 'CERRADA' ? sesion.username_apertura : '—')}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-2xs font-bold uppercase text-sauna-ink-muted">Estado</p>
                                    <div className="mt-1">
                                        <Badge variant={sesion.estado === 'ABIERTA' ? 'success' : 'neutral'} dots>
                                            {sesion.estado}
                                        </Badge>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Resumen Financiero (Cuadre) */}
                        <section>
                            <h3 className="mb-3 border-l-4 border-sauna-green pl-3 text-xs font-black uppercase tracking-wider text-sauna-ink">
                                Resumen Financiero (Arqueo)
                            </h3>
                            <div className="overflow-x-auto rounded-card border border-sauna-border">
                                <table className="w-full min-w-[540px] border-collapse text-sm">
                                    <thead>
                                        <tr className="border-b border-sauna-border bg-sauna-control">
                                            <th className="px-4 py-2.5 text-left text-xs font-bold uppercase text-sauna-ink-secondary">
                                                Concepto
                                            </th>
                                            <th className="px-4 py-2.5 text-right text-xs font-bold uppercase text-sauna-green">
                                                Ingresos (+)
                                            </th>
                                            <th className="px-4 py-2.5 text-right text-xs font-bold uppercase text-sauna-danger">
                                                Egresos (-)
                                            </th>
                                            <th className="px-4 py-2.5 text-right text-xs font-bold uppercase text-sauna-ink-secondary">
                                                Saldo
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-sauna-border">
                                        <tr>
                                            <td className="px-4 py-2.5 font-semibold text-sauna-ink-secondary">
                                                Fondo Inicial (Base)
                                            </td>
                                            <td className="px-4 py-2.5 text-right font-bold text-sauna-ink-secondary cifras">
                                                {formatMoney(resumen.monto_inicial)}
                                            </td>
                                            <td className="px-4 py-2.5 text-right text-sauna-ink-muted">—</td>
                                            <td className="px-4 py-2.5 text-right font-black text-sauna-ink cifras">
                                                {formatMoney(resumen.monto_inicial)}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td className="px-4 py-2.5 font-semibold text-sauna-ink-secondary">
                                                Ventas del turno ({resumen.cantidad_ventas})
                                            </td>
                                            <td className="px-4 py-2.5 text-right font-bold text-sauna-green cifras">
                                                {formatMoney(resumen.ventas_efectivo + resumen.ventas_yape)}
                                            </td>
                                            <td className="px-4 py-2.5 text-right text-sauna-ink-muted">—</td>
                                            <td className="px-4 py-2.5 text-right font-bold text-sauna-ink-secondary cifras">
                                                {formatMoney(resumen.ventas_efectivo + resumen.ventas_yape)}
                                            </td>
                                        </tr>
                                        {resumen.ingresos_manuales > 0 && (
                                            <tr>
                                                <td className="px-4 py-2.5 font-semibold text-sauna-ink-secondary">
                                                    Ingresos Manuales
                                                </td>
                                                <td className="px-4 py-2.5 text-right font-bold text-sauna-info cifras">
                                                    {formatMoney(resumen.ingresos_manuales)}
                                                </td>
                                                <td className="px-4 py-2.5 text-right text-sauna-ink-muted">—</td>
                                                <td className="px-4 py-2.5 text-right font-bold text-sauna-ink-secondary cifras">
                                                    {formatMoney(resumen.ingresos_manuales)}
                                                </td>
                                            </tr>
                                        )}
                                        {resumen.total_egresos > 0 && (
                                            <tr>
                                                <td className="px-4 py-2.5 font-semibold text-sauna-ink-secondary">
                                                    Egresos / Gastos de Caja
                                                </td>
                                                <td className="px-4 py-2.5 text-right text-sauna-ink-muted">—</td>
                                                <td className="px-4 py-2.5 text-right font-bold text-sauna-danger cifras">
                                                    {formatMoney(resumen.total_egresos)}
                                                </td>
                                                <td className="px-4 py-2.5 text-right font-bold text-sauna-danger cifras">
                                                    -{formatMoney(resumen.total_egresos)}
                                                </td>
                                            </tr>
                                        )}
                                        <tr className="bg-sauna-green-soft/60">
                                            <td className="px-4 py-3 text-sm font-black uppercase text-sauna-ink" colSpan={3}>
                                                Saldo Teórico en Efectivo (Sistema)
                                            </td>
                                            <td className="px-4 py-3 text-right text-lg font-black text-sauna-green cifras">
                                                {formatMoney(resumen.saldo_teorico)}
                                            </td>
                                        </tr>
                                        {sesion.estado === 'CERRADA' && (
                                            <>
                                                <tr>
                                                    <td
                                                        className="px-4 py-3 text-sm font-black uppercase text-sauna-ink"
                                                        colSpan={3}
                                                    >
                                                        Saldo Físico Declarado (Conteo Real)
                                                    </td>
                                                    <td className="px-4 py-3 text-right text-lg font-black text-sauna-ink cifras">
                                                        {formatMoney(resumen.saldo_fisico)}
                                                    </td>
                                                </tr>
                                                <tr className="bg-sauna-control/60">
                                                    <td
                                                        className="px-4 py-3 text-xs font-bold uppercase text-sauna-ink-secondary"
                                                        colSpan={3}
                                                    >
                                                        <span className="inline-flex items-center gap-2">
                                                            Diferencia (Arqueo)
                                                            <Badge
                                                                variant={
                                                                    Math.abs(diferencia) < 0.01
                                                                        ? 'success'
                                                                        : diferencia > 0
                                                                          ? 'info'
                                                                          : 'error'
                                                                }
                                                            >
                                                                {Math.abs(diferencia) < 0.01 ? (
                                                                    <CheckCircle2 className="size-3" />
                                                                ) : (
                                                                    <AlertTriangle className="size-3" />
                                                                )}
                                                                {estadoCuadre}
                                                            </Badge>
                                                        </span>
                                                    </td>
                                                    <td
                                                        className={`px-4 py-3 text-right text-base font-black cifras ${
                                                            diferencia >= 0 ? 'text-sauna-green' : 'text-sauna-danger'
                                                        }`}
                                                    >
                                                        {formatMoney(diferencia)}
                                                    </td>
                                                </tr>
                                            </>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>

                        {/* Desglose por Método */}
                        <section>
                            <h3 className="mb-3 border-l-4 border-sauna-green pl-3 text-xs font-black uppercase tracking-wider text-sauna-ink">
                                Desglose por Medio de Pago
                            </h3>
                            <div className="grid-pagos grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <div className="pago-box rounded-card border border-sauna-green/25 bg-sauna-green-soft p-3 text-center">
                                    <p className="inline-flex items-center gap-1 text-2xs font-bold uppercase text-sauna-green">
                                        <Coins className="size-3.5" /> Efectivo
                                    </p>
                                    <p className="mt-1 text-lg font-black text-sauna-green cifras">
                                        {formatMoney(resumen.ventas_efectivo)}
                                    </p>
                                </div>
                                <div className="pago-box rounded-card border border-sauna-info/25 bg-sauna-info-soft p-3 text-center">
                                    <p className="inline-flex items-center gap-1 text-2xs font-bold uppercase text-sauna-info">
                                        <QrCode className="size-3.5" /> Yape
                                    </p>
                                    <p className="mt-1 text-lg font-black text-sauna-info cifras">
                                        {formatMoney(resumen.ventas_yape)}
                                    </p>
                                </div>
                                {resumen.ventas_plin > 0 && (
                                    <div className="pago-box rounded-card border border-sauna-info/25 bg-sauna-info-soft p-3 text-center">
                                        <p className="text-2xs font-bold uppercase text-sauna-info">Plin</p>
                                        <p className="mt-1 text-lg font-black text-sauna-info cifras">
                                            {formatMoney(resumen.ventas_plin)}
                                        </p>
                                    </div>
                                )}
                                {resumen.ventas_tarjeta > 0 && (
                                    <div className="pago-box rounded-card border border-sauna-warning/25 bg-sauna-warning-soft p-3 text-center">
                                        <p className="inline-flex items-center gap-1 text-2xs font-bold uppercase text-sauna-warning">
                                            <CreditCard className="size-3.5" /> Tarjeta
                                        </p>
                                        <p className="mt-1 text-lg font-black text-sauna-warning cifras">
                                            {formatMoney(resumen.ventas_tarjeta)}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* Detalle de Ventas del Turno */}
                        {(() => {
                            const ventas =
                                movimientos?.filter(
                                    (m: { tipo_movimiento: string; tipo_flujo: string }) =>
                                        m.tipo_movimiento === 'VENTA' ||
                                        (m.tipo_movimiento === 'INGRESO' && m.tipo_flujo === 'INGRESO')
                                ) || [];
                            if (ventas.length === 0) return null;
                            const totalVentas = ventas.reduce(
                                (sum: number, m: { monto: number }) => sum + parseFloat(String(m.monto || 0)),
                                0
                            );
                            return (
                                <section>
                                    <h3 className="mb-3 flex items-center gap-2 border-l-4 border-sauna-green pl-3 text-xs font-black uppercase tracking-wider text-sauna-ink">
                                        <Receipt className="size-3.5 text-sauna-green" />
                                        Detalle de Ventas del Turno ({ventas.length})
                                    </h3>
                                    <div className="max-h-[280px] overflow-auto rounded-card border border-sauna-border">
                                        <table className="w-full min-w-[680px] text-xs">
                                            <thead className="sticky top-0 border-b border-sauna-border bg-sauna-green-soft">
                                                <tr>
                                                    <th className="px-3 py-2 text-left text-2xs font-bold uppercase text-sauna-green">
                                                        #
                                                    </th>
                                                    <th className="px-3 py-2 text-left text-2xs font-bold uppercase text-sauna-green">
                                                        Hora
                                                    </th>
                                                    <th className="px-3 py-2 text-left text-2xs font-bold uppercase text-sauna-green">
                                                        Código
                                                    </th>
                                                    <th className="px-3 py-2 text-left text-2xs font-bold uppercase text-sauna-green">
                                                        Cliente / Concepto
                                                    </th>
                                                    <th className="px-3 py-2 text-right text-2xs font-bold uppercase text-sauna-green">
                                                        Efectivo
                                                    </th>
                                                    <th className="px-3 py-2 text-right text-2xs font-bold uppercase text-sauna-green">
                                                        Yape
                                                    </th>
                                                    <th className="px-3 py-2 text-right text-2xs font-bold uppercase text-sauna-green">
                                                        Total
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-sauna-border">
                                                {ventas.map(
                                                    (
                                                        mov: {
                                                            fecha_hora: string;
                                                            codigo: string;
                                                            descripcion: string;
                                                            monto_efectivo: number;
                                                            monto_yape: number;
                                                            monto: number;
                                                        },
                                                        idx: number
                                                    ) => (
                                                        <tr key={idx} className="hover:bg-sauna-control/50">
                                                            <td className="mono px-3 py-2 text-sauna-ink-muted">{idx + 1}</td>
                                                            <td className="mono px-3 py-2 text-sauna-ink-secondary cifras">
                                                                {isValidDate(mov.fecha_hora)
                                                                    ? format(new Date(mov.fecha_hora), 'HH:mm')
                                                                    : '--'}
                                                            </td>
                                                            <td className="px-3 py-2 font-bold text-sauna-ink-secondary">
                                                                {mov.codigo}
                                                            </td>
                                                            <td className="max-w-[200px] truncate px-3 py-2 text-sauna-ink-secondary">
                                                                {mov.descripcion}
                                                            </td>
                                                            <td className="px-3 py-2 text-right font-semibold text-sauna-ink-secondary cifras">
                                                                {parseFloat(String(mov.monto_efectivo || 0)) > 0
                                                                    ? formatMoney(parseFloat(String(mov.monto_efectivo)))
                                                                    : '—'}
                                                            </td>
                                                            <td className="px-3 py-2 text-right font-semibold text-sauna-info cifras">
                                                                {parseFloat(String(mov.monto_yape || 0)) > 0
                                                                    ? formatMoney(parseFloat(String(mov.monto_yape)))
                                                                    : '—'}
                                                            </td>
                                                            <td className="px-3 py-2 text-right font-black text-sauna-green cifras">
                                                                {formatMoney(parseFloat(String(mov.monto)))}
                                                            </td>
                                                        </tr>
                                                    )
                                                )}
                                                <tr className="border-t-2 border-sauna-green/20 bg-sauna-green-soft">
                                                    <td
                                                        colSpan={6}
                                                        className="px-3 py-2.5 text-xs font-black uppercase text-sauna-green"
                                                    >
                                                        Total Ventas del Turno
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right text-sm font-black text-sauna-green cifras">
                                                        {formatMoney(totalVentas)}
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </section>
                            );
                        })()}

                        {/* Detalle de Gastos */}
                        {(() => {
                            const gastos =
                                movimientos?.filter((m: { tipo_flujo: string }) => m.tipo_flujo === 'EGRESO') || [];
                            if (gastos.length === 0) return null;
                            const totalGastos = gastos.reduce(
                                (sum: number, m: { monto: number }) => sum + parseFloat(String(m.monto || 0)),
                                0
                            );
                            return (
                                <section>
                                    <h3 className="mb-3 flex items-center gap-2 border-l-4 border-sauna-danger pl-3 text-xs font-black uppercase tracking-wider text-sauna-ink">
                                        <TrendingDown className="size-3.5 text-sauna-danger" />
                                        Detalle de Gastos ({gastos.length})
                                    </h3>
                                    <div className="max-h-[240px] overflow-auto rounded-card border border-sauna-border">
                                        <table className="w-full min-w-[600px] text-xs">
                                            <thead className="sticky top-0 border-b border-sauna-border bg-sauna-danger-soft">
                                                <tr>
                                                    <th className="px-3 py-2 text-left text-2xs font-bold uppercase text-sauna-danger">
                                                        #
                                                    </th>
                                                    <th className="px-3 py-2 text-left text-2xs font-bold uppercase text-sauna-danger">
                                                        Hora
                                                    </th>
                                                    <th className="px-3 py-2 text-left text-2xs font-bold uppercase text-sauna-danger">
                                                        Código
                                                    </th>
                                                    <th className="px-3 py-2 text-left text-2xs font-bold uppercase text-sauna-danger">
                                                        Concepto
                                                    </th>
                                                    <th className="px-3 py-2 text-right text-2xs font-bold uppercase text-sauna-danger">
                                                        Monto
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-sauna-border">
                                                {gastos.map(
                                                    (
                                                        mov: {
                                                            fecha_hora: string;
                                                            codigo: string;
                                                            descripcion: string;
                                                            monto: number;
                                                        },
                                                        idx: number
                                                    ) => (
                                                        <tr key={idx} className="hover:bg-sauna-danger-soft/30">
                                                            <td className="mono px-3 py-2 text-sauna-ink-muted">{idx + 1}</td>
                                                            <td className="mono px-3 py-2 text-sauna-ink-secondary cifras">
                                                                {isValidDate(mov.fecha_hora)
                                                                    ? format(new Date(mov.fecha_hora), 'HH:mm')
                                                                    : '--'}
                                                            </td>
                                                            <td className="px-3 py-2 font-bold text-sauna-ink-secondary">
                                                                {mov.codigo}
                                                            </td>
                                                            <td className="max-w-[220px] truncate px-3 py-2 text-sauna-ink-secondary">
                                                                {mov.descripcion}
                                                            </td>
                                                            <td className="px-3 py-2 text-right font-black text-sauna-danger cifras">
                                                                - {formatMoney(parseFloat(String(mov.monto)))}
                                                            </td>
                                                        </tr>
                                                    )
                                                )}
                                                <tr className="border-t-2 border-sauna-danger/20 bg-sauna-danger-soft">
                                                    <td
                                                        colSpan={4}
                                                        className="px-3 py-2.5 text-xs font-black uppercase text-sauna-danger"
                                                    >
                                                        Total Gastos del Turno
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right text-sm font-black text-sauna-danger cifras">
                                                        - {formatMoney(totalGastos)}
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </section>
                            );
                        })()}

                        {/* Notas */}
                        {(sesion.notas_apertura || sesion.notas_cierre) && (
                            <div className="rounded-card border border-sauna-border bg-sauna-control p-4">
                                <h3 className="mb-2 text-xs font-black uppercase text-sauna-ink-secondary">
                                    Observaciones del Turno
                                </h3>
                                {sesion.notas_apertura && (
                                    <p className="text-xs text-sauna-ink-secondary">
                                        <strong>Apertura:</strong> {sesion.notas_apertura}
                                    </p>
                                )}
                                {sesion.notas_cierre && (
                                    <p className="mt-1 text-xs text-sauna-ink-secondary">
                                        <strong>Cierre:</strong> {sesion.notas_cierre}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Conformidad / Firmas para el acta impresa */}
                        <div className="firmas grid grid-cols-1 gap-8 pt-6 sm:grid-cols-2">
                            <div className="firma-linea border-t border-sauna-border-strong pt-2 text-center text-xs text-sauna-ink-secondary">
                                <strong className="block text-sauna-ink">
                                    {sesion.username_cierre || sesion.username_apertura}
                                </strong>
                                Responsable de Caja / Turno
                            </div>
                            <div className="firma-linea border-t border-sauna-border-strong pt-2 text-center text-xs text-sauna-ink-secondary">
                                <strong className="block text-sauna-ink">Administración</strong>
                                V° B° Conformidad de Arqueo
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </Modal>
    );
}
