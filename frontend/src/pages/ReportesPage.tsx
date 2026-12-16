import { colorMedioOscuro } from '../theme/paleta';
import { useTema } from '../theme/useTema';
interface BoletaDiaria {
    id: number;
    cliente_nombre: string;
    metodo_pago: string;
    monto_efectivo: number;
    monto_yape: number;
    total: number;
    comprobante: string;
    fecha: string;
}

interface VentaDiaria {
    fecha: string;
    total_transacciones: number;
    total_ventas: number;
    otros_ingresos: string;
    total_egresos: number;
    balance_neto: string;
    total_efectivo: number;
    total_yape: number;
    total_plin: number;
    total_transferencia: number;
    total_tarjeta: number;
}

// frontend/src/pages/ReportesPage.tsx
import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { motion, } from 'framer-motion';
import { toast } from 'react-hot-toast';
import {
    Download,
    FileText,
    FileSpreadsheet,
    Printer,
    Calendar,
    TrendingUp,

    DollarSign,
    Users,
    Clock,
    Award,



    ArrowUpRight,
    ArrowDownRight,
    Search,

    X,
    BarChart3,
    PieChart as

    Receipt,
    Percent,
} from 'lucide-react';
import { Spinner, DataTable, Badge, BusquedaDiferida } from '../components/ui';
import api from '../api/axios.config';
import {
    format,
    startOfMonth,
    endOfMonth,
    parseISO,
    startOfToday,
    startOfYesterday,
    subDays,
    subMonths,
    startOfWeek,
    differenceInCalendarDays,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { VentasChart } from '../components/reportes/VentasChart';
import { ProductosChart } from '../components/reportes/ProductosChart';
import { MetodosPagoChart } from '../components/reportes/MetodosPagoChart';
import { exportToPDF, exportToExcel, formatCurrency } from '../utils/exportUtils';

export default function ReportesPage() {
    const { resuelto } = useTema();
    const navigate = useNavigate();
    const [vistaActiva, setVistaActiva] = useState<'movimientos' | 'boletas'>('movimientos');
    const [busquedaBoleta, setBusquedaBoleta] = useState('');
    const [metricaGrafico, setMetricaGrafico] = useState<'recaudacion' | 'canales' | 'balance'>('recaudacion');

    const [dateRange, setDateRange] = useState<{ inicio: string; fin: string; label?: string }>({
        inicio: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
        fin: format(endOfMonth(new Date()), 'yyyy-MM-dd'),
        label: 'mes',
    });

    // 1. Ventas diarias consolidadas
    const { data: ventas, isLoading: loadingVentas } = useQuery({
        queryKey: ['reportes', 'ventas', dateRange],
        queryFn: async () => {
            const res = await api.get(`/reportes/ventas-diarias?inicio=${dateRange.inicio}&fin=${dateRange.fin}`);
            return res.data.data;
        },
    });

    // 2. Ranking de productos más vendidos
    const { data: productos, isLoading: loadingProds } = useQuery({
        queryKey: ['reportes', 'productos', dateRange],
        queryFn: async () => {
            const res = await api.get(`/reportes/productos-vendidos?inicio=${dateRange.inicio}&fin=${dateRange.fin}`);
            return res.data.data;
        },
    });

    // 3. Distribución de métodos de pago
    const { data: metodos, isLoading: loadingMetodos } = useQuery({
        queryKey: ['reportes', 'metodos', dateRange],
        queryFn: async () => {
            const res = await api.get(`/reportes/metodos-pago?inicio=${dateRange.inicio}&fin=${dateRange.fin}`);
            return res.data.data;
        },
    });

    // 4. Métricas gerenciales y operativas
    const { data: gerencial, isLoading: loadingGerencial } = useQuery({
        queryKey: ['reportes', 'gerencial', dateRange],
        queryFn: async () => {
            const res = await api.get(`/reportes/gerencial?inicio=${dateRange.inicio}&fin=${dateRange.fin}`);
            return res.data.data;
        },
    });

    // 5. Detalle de comprobantes emitidos en el rango
    const { data: detalleMovimientos } = useQuery({
        queryKey: ['reportes', 'detalle-movimientos', dateRange],
        queryFn: async () => {
            const res = await api.get(`/reportes/detalle-movimientos?inicio=${dateRange.inicio}&fin=${dateRange.fin}`);
            return res.data.data;
        },
    });

    const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setDateRange((prev) => ({ ...prev, [e.target.name]: e.target.value, label: 'personalizado' }));
    };

    const setQuickRange = (type: 'hoy' | 'ayer' | 'semana' | '7dias' | '30dias' | 'mes' | 'mes_anterior') => {
        const today = new Date();
        let inicio = today;
        let fin = today;

        switch (type) {
            case 'hoy':
                inicio = startOfToday();
                fin = today;
                break;
            case 'ayer':
                inicio = startOfYesterday();
                fin = startOfYesterday();
                break;
            case 'semana':
                inicio = startOfWeek(today, { weekStartsOn: 1 });
                fin = today;
                break;
            case '7dias':
                inicio = subDays(today, 6);
                fin = today;
                break;
            case '30dias':
                inicio = subDays(today, 29);
                fin = today;
                break;
            case 'mes':
                inicio = startOfMonth(today);
                fin = endOfMonth(today);
                break;
            case 'mes_anterior': {
                const mesPasado = subMonths(today, 1);
                inicio = startOfMonth(mesPasado);
                fin = endOfMonth(mesPasado);
                break;
            }
        }

        setDateRange({
            inicio: format(inicio, 'yyyy-MM-dd'),
            fin: format(fin, 'yyyy-MM-dd'),
            label: type,
        });
    };

    // Total de días en el rango filtrado
    const diasTotalesRango = useMemo(() => {
        try {
            const start = parseISO(dateRange.inicio);
            const end = parseISO(dateRange.fin);
            return Math.max(differenceInCalendarDays(end, start) + 1, 1);
        } catch {
            return ventas?.length || 1;
        }
    }, [dateRange.inicio, dateRange.fin, ventas]);

    // Cálculos estadísticos derivados consolidados
    const stats = useMemo(() => {
        if (!ventas || ventas.length === 0) {
            return {
                totalVentas: 0,
                otrosIngresos: 0,
                totalIngresosBrutos: 0,
                totalEgresos: 0,
                balanceNeto: 0,
                transacciones: 0,
                ticketPromedio: 0,
                margenOperativo: 0,
                diaMax: null,
            };
        }

        const totalVentas = ventas.reduce((acc: number, curr: { total_ventas: number }) => acc + (parseFloat(String(curr.total_ventas)) || 0), 0);
        const otrosIngresos = ventas.reduce((acc: number, curr: { otros_ingresos: string }) => acc + (parseFloat(String(curr.otros_ingresos)) || 0), 0);
        const totalIngresosBrutos = totalVentas + otrosIngresos;
        const totalEgresos = ventas.reduce((acc: number, curr: { total_egresos: number }) => acc + (parseFloat(String(curr.total_egresos)) || 0), 0);
        const balanceNeto = totalIngresosBrutos - totalEgresos;

        const transacciones = ventas.reduce((acc: number, curr: { total_transacciones: number }) => acc + (parseInt(String(curr.total_transacciones)) || 0), 0);
        const ticketPromedio = transacciones > 0 ? totalVentas / transacciones : 0;
        const margenOperativo = totalIngresosBrutos > 0 ? (balanceNeto / totalIngresosBrutos) * 100 : 0;

        const diaMax = [...ventas].sort((a, b) => parseFloat(String(b.total_ventas)) - parseFloat(String(a.total_ventas)))[0];

        return {
            totalVentas,
            otrosIngresos,
            totalIngresosBrutos,
            totalEgresos,
            balanceNeto,
            transacciones,
            ticketPromedio,
            margenOperativo,
            diaMax: diaMax
                ? {
                      fecha: diaMax.fecha,
                      monto: parseFloat(String(diaMax.total_ventas)),
                  }
                : null,
        };
    }, [ventas]);

    // Resumen de métodos de pago con porcentajes
    const metodosConPorcentajes = useMemo(() => {
        if (!metodos || metodos.length === 0) return [];
        const total = metodos.reduce((acc: number, curr: { value: string; monto: number }) => acc + (parseFloat(String(curr.value ?? curr.monto)) || 0), 0);
        return metodos.map((m: { value: string; monto: number; name: string; metodo: string }) => {
            const monto = parseFloat(String(m.value ?? m.monto)) || 0;
            const pct = total > 0 ? (monto / total) * 100 : 0;
            return {
                nombre: m.name ?? m.metodo ?? 'Otro',
                monto,
                porcentaje: pct,
            };
        });
    }, [metodos]);

    // Filtrado de boletas para la pestaña de auditoría
    const boletasFiltradas = useMemo(() => {
        if (!detalleMovimientos) return [];
        const q = busquedaBoleta.trim().toLowerCase();
        if (!q) return detalleMovimientos;

        return detalleMovimientos.filter((b: { comprobante: string; cliente_nombre: string; metodo_pago: string }) => {
            const comp = (b.comprobante || '').toLowerCase();
            const cliente = (b.cliente_nombre || '').toLowerCase();
            const metodo = (b.metodo_pago || '').toLowerCase();
            return comp.includes(q) || cliente.includes(q) || metodo.includes(q);
        });
    }, [detalleMovimientos, busquedaBoleta]);

    const isLoading = loadingVentas || loadingProds || loadingMetodos || loadingGerencial;

    // Exportación a PDF ejecutivo
    const handleExportPDF = () => {
        if (!ventas || !stats) {
            toast.error('No hay datos suficientes para exportar');
            return;
        }

        const timestamp = format(new Date(), 'HHmmss');
        const filename = `Reporte_Gerencial_${dateRange.inicio}_${dateRange.fin}_${timestamp}`;

        toast.loading('Generando reporte PDF...', { duration: 1500 });
        const totalEfectivoVentas = ventas.reduce((acc: number, curr: { total_efectivo: number }) => acc + (parseFloat(String(curr.total_efectivo)) || 0), 0);
        const totalDigitalVentas = ventas.reduce((acc: number, curr: { total_yape: number }) => acc + (parseFloat(String(curr.total_yape)) || 0), 0);
        const efectivoFinal = totalEfectivoVentas + stats.otrosIngresos - stats.totalEgresos;
        const totalConsolidado = efectivoFinal + totalDigitalVentas;

        const sections = [
            {
                title: 'RESUMEN FINANCIERO Y OPERATIVO',
                columns: ['CONCEPTO', 'VALOR'],
                rows: [
                    ['Ventas Brutas en Boletas', formatCurrency(stats.totalVentas)],
                    ['Otros Ingresos en Caja', formatCurrency(stats.otrosIngresos)],
                    ['Total Recaudación Bruta', formatCurrency(stats.totalIngresosBrutos)],
                    ['Gastos Operativos / Egresos', `-${formatCurrency(stats.totalEgresos)}`],
                    ['Balance Neto Operativo', formatCurrency(stats.balanceNeto)],
                    ['Transacciones Totales Registradas', stats.transacciones.toString()],
                    ['Ticket Promedio por Cliente', formatCurrency(stats.ticketPromedio)],
                    ['Margen Operativo Estimado', `${stats.margenOperativo.toFixed(1)}%`],
                ],
                columnStyles: {
                    0: { fontStyle: 'bold' as const, fontSize: 9 },
                    1: { halign: 'right' as const, fontStyle: 'bold' as const, fontSize: 10 },
                },
            },
            {
                title: 'RESUMEN DE CAJA PARA CIERRE',
                columns: ['CANAL', 'MONTO'],
                rows: [
                    ['Efectivo en Mano (Ventas + Ingresos - Gastos)', formatCurrency(efectivoFinal)],
                    ['Canal Digital (Yape / Transferencias)', formatCurrency(totalDigitalVentas)],
                    ['Total General Consolidado', formatCurrency(totalConsolidado)],
                ],
                columnStyles: {
                    0: { fontStyle: 'bold' as const, fontSize: 9 },
                    1: { halign: 'right' as const, fontStyle: 'bold' as const, fontSize: 10, textColor: [16, 185, 129] },
                },
            },
            {
                title: 'RENDIMIENTO POR FECHA',
                columns: ['FECHA', 'TICKETS', 'VENTAS TOTALES', 'GASTOS', 'SALDO NETO'],
                rows: ventas.map((v: VentaDiaria) => [
                    format(parseISO(v.fecha), 'dd/MM/yyyy'),
                    (v.total_transacciones || 0).toString(),
                    formatCurrency(parseFloat(String(v.total_ventas)) + parseFloat(String(v.otros_ingresos))),
                    formatCurrency(parseFloat(String(v.total_egresos))),
                    formatCurrency(parseFloat(String(v.balance_neto))),
                ]),
                columnStyles: {
                    1: { halign: 'center' as const },
                    2: { halign: 'right' as const },
                    3: { halign: 'right' as const, textColor: [220, 38, 38] },
                    4: { halign: 'right' as const, fontStyle: 'bold' as const, textColor: [16, 185, 129] },
                },
            },
        ];

        const summary = [
            { label: 'Recaudacion Bruta del Periodo', value: formatCurrency(stats.totalIngresosBrutos) },
            { label: 'Egresos Totales Registrados', value: `-${formatCurrency(stats.totalEgresos)}` },
            { label: 'Balance Neto Final', value: formatCurrency(stats.balanceNeto) },
            { label: 'Total Clientes Atendidos', value: `${stats.transacciones} comprobantes` },
            { label: 'Ticket Promedio', value: formatCurrency(stats.ticketPromedio) },
            { label: 'Periodo de Consulta', value: `${format(parseISO(dateRange.inicio), 'dd/MM/yyyy')} al ${format(parseISO(dateRange.fin), 'dd/MM/yyyy')}` },
        ];

        exportToPDF({
            title: 'REPORTE GERENCIAL CONSOLIDADO',
            subtitle: 'ANALISIS FINANCIERO Y OPERATIVO',
            sections,
            filename,
            summary,
        });
    };

    // Exportación a Excel
    const handleExportExcel = () => {
        if (!ventas || ventas.length === 0) {
            toast.error('No hay datos disponibles para exportar a Excel');
            return;
        }

        const dataExcel = ventas.map((v: VentaDiaria) => ({
            'Fecha': v.fecha,
            'Transacciones': Number(v.total_transacciones) || 0,
            'Ventas Boletas (S/)': Number(v.total_ventas) || 0,
            'Otros Ingresos (S/)': Number(v.otros_ingresos) || 0,
            'Total Ingresos (S/)': (Number(v.total_ventas) || 0) + (Number(v.otros_ingresos) || 0),
            'Efectivo (S/)': Number(v.total_efectivo) || 0,
            'Yape (S/)': Number(v.total_yape) || 0,
            'Plin (S/)': Number(v.total_plin) || 0,
            'Transferencia (S/)': Number(v.total_transferencia) || 0,
            'Tarjeta (S/)': Number(v.total_tarjeta) || 0,
            'Gastos / Egresos (S/)': Number(v.total_egresos) || 0,
            'Saldo Neto (S/)': Number(v.balance_neto) || 0,
        }));

        const timestamp = format(new Date(), 'yyyyMMdd_HHmmss');
        exportToExcel(dataExcel, `Reporte_Movimientos_${dateRange.inicio}_${dateRange.fin}_${timestamp}`, 'Movimientos Diarios');
        toast.success('Reporte Excel descargado correctamente');
    };

    if (isLoading) {
        return (
            <div className="flex h-[65vh] flex-col items-center justify-center gap-3">
                <Spinner size="lg" />
                <p className="text-sm font-semibold tracking-wide text-sauna-ink-secondary">
                    Consolidando inteligencia financiera y operativa...
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-20 print:space-y-4 print:p-0">
            {/* 1. HERO HEADER */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="cabecera-modulo relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-700 to-slate-900 p-5 text-white shadow-xl print:hidden sm:p-6"
            >
                <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-16 left-1/3 h-56 w-56 rounded-full bg-teal-300/15 blur-3xl" />

                <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 shadow-inner backdrop-blur-md ring-1 ring-white/25">
                            <BarChart3 className="h-7 w-7 text-emerald-300" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2.5">
                                <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                                    Reportes & Analítica
                                </h1>
                                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-emerald-100 backdrop-blur-sm">
                                    <TrendingUp className="h-3 w-3 text-emerald-300" />
                                    Gerencial
                                </span>
                            </div>
                            <p className="mt-1 text-sm text-emerald-100/90 sm:text-base">
                                Rendimiento financiero consolidado, flujo de recaudación y auditoría de ventas.
                            </p>
                        </div>
                    </div>

                    {/* Acciones de exportación y navegación */}
                    <div className="flex flex-wrap items-center gap-2">
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleExportPDF}
                            className="flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm backdrop-blur-md ring-1 ring-white/20 transition-all hover:bg-white/20 sm:text-sm"
                            title="Exportar documento PDF formateado"
                        >
                            <Download className="h-4 w-4 text-emerald-300" />
                            <span>Exportar PDF</span>
                        </motion.button>

                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleExportExcel}
                            className="flex items-center gap-2 rounded-xl bg-emerald-500/30 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm backdrop-blur-md ring-1 ring-emerald-400/40 transition-all hover:bg-emerald-500/40 sm:text-sm"
                            title="Descargar libro de cálculo Excel"
                        >
                            <FileSpreadsheet className="h-4 w-4 text-emerald-300" />
                            <span>Exportar Excel</span>
                        </motion.button>

                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => window.print()}
                            className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-bold text-white shadow-sm backdrop-blur-md ring-1 ring-white/20 transition-all hover:bg-white/20 sm:text-sm"
                            title="Imprimir reporte"
                        >
                            <Printer className="h-4 w-4 text-white" />
                        </motion.button>

                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => navigate('/ingresos/historial')}
                            className="flex items-center gap-2 rounded-xl accion-principal bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-950/30 transition-all hover:brightness-105 sm:text-sm"
                        >
                            <FileText className="h-4 w-4 stroke-[2.5]" />
                            <span>Historial Ventas</span>
                        </motion.button>
                    </div>
                </div>
            </motion.div>

            {/* 2. BARRA DE CONTROL DE PERIODO */}
            <section className="space-y-3 rounded-2xl border border-sauna-border bg-sauna-surface p-4 shadow-sm print:hidden" aria-label="Periodo del reporte">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    {/* Botones de periodo rápido */}
                    <div className="periodos-reporte flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        {[
                            { id: 'hoy', label: 'Hoy' },
                            { id: 'ayer', label: 'Ayer' },
                            { id: '7dias', label: '7 días' },
                            { id: '30dias', label: '30 días' },
                            { id: 'semana', label: 'Esta Semana' },
                            { id: 'mes', label: 'Este Mes' },
                            { id: 'mes_anterior', label: 'Mes Anterior' },
                        ].map((btn) => {
                            const isSelected = dateRange.label === btn.id;
                            return (
                                <button
                                    type="button"
                                    key={btn.id}
                                    onClick={() => setQuickRange(btn.id as Parameters<typeof setQuickRange>[0])}
                                    className={`flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-all sm:text-sm ${
                                        isSelected
                                            ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/20 ring-1 ring-emerald-500'
                                            : 'border border-sauna-border bg-sauna-control text-sauna-ink-secondary hover:bg-sauna-border hover:text-sauna-ink'
                                    }`}
                                >
                                    <Calendar className="h-3.5 w-3.5" />
                                    <span>{btn.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Inputs de rango personalizado */}
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        <div className="flex items-center gap-2 rounded-xl border border-sauna-border bg-sauna-control px-3 py-1.5 shadow-inner">
                            <span className="text-xs font-bold uppercase text-sauna-ink-muted">Desde</span>
                            <input
                                type="date"
                                name="inicio"
                                aria-label="Fecha inicio"
                                value={dateRange.inicio}
                                onChange={handleDateChange}
                                className="bg-transparent text-xs font-semibold text-sauna-ink outline-none sm:text-sm"
                            />
                        </div>

                        <div className="flex items-center gap-2 rounded-xl border border-sauna-border bg-sauna-control px-3 py-1.5 shadow-inner">
                            <span className="text-xs font-bold uppercase text-sauna-ink-muted">Hasta</span>
                            <input
                                type="date"
                                name="fin"
                                aria-label="Fecha fin"
                                value={dateRange.fin}
                                onChange={handleDateChange}
                                className="bg-transparent text-xs font-semibold text-sauna-ink outline-none sm:text-sm"
                            />
                        </div>

                        <span className="text-xs font-semibold text-sauna-ink-secondary">
                            Periodo: {format(parseISO(dateRange.inicio), 'dd MMM', { locale: es })} - {format(parseISO(dateRange.fin), 'dd MMM yyyy', { locale: es })} ({diasTotalesRango} {diasTotalesRango === 1 ? 'día' : 'días'})
                        </span>
                    </div>
                </div>
            </section>

            {/* 3. GRID DE 6 KPIS FINANCIEROS Y OPERATIVOS */}
            <div className="indicadores-modulo grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
                {/* 1. Recaudación Bruta */}
                <motion.div data-acento="turquesa"
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.15 }}
                    className="rounded-2xl border border-sauna-border bg-sauna-surface p-4 shadow-sm"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-sauna-ink-muted">Recaudación</span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                            <DollarSign className="h-4 w-4" />
                        </div>
                    </div>
                    <p className="mt-2 text-xl font-black tracking-tight text-sauna-ink sm:text-2xl">
                        {formatCurrency(stats.totalIngresosBrutos)}
                    </p>
                    <p className="mt-1 text-xs font-medium text-sauna-ink-muted">
                        Ventas + Ingresos caja
                    </p>
                </motion.div>

                {/* 2. Egresos Totales */}
                <motion.div data-acento="rojo"
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.15 }}
                    className="rounded-2xl border border-sauna-border bg-sauna-surface p-4 shadow-sm"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-sauna-ink-muted">Egresos</span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400">
                            <ArrowDownRight className="h-4 w-4" />
                        </div>
                    </div>
                    <p className="mt-2 text-xl font-black tracking-tight text-rose-600 dark:text-rose-400 sm:text-2xl">
                        -{formatCurrency(stats.totalEgresos)}
                    </p>
                    <p className="mt-1 text-xs font-medium text-sauna-ink-muted">
                        Gastos registrados
                    </p>
                </motion.div>

                {/* 3. Balance Neto */}
                <motion.div data-acento="dorado"
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.15 }}
                    className={`rounded-2xl border p-4 shadow-sm ${
                        stats.balanceNeto >= 0
                            ? 'border-emerald-500/40 bg-emerald-500/5'
                            : 'border-rose-500/40 bg-rose-500/5'
                    }`}
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-sauna-ink-muted">Balance Neto</span>
                        <div className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                            stats.balanceNeto >= 0
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        }`}>
                            {stats.balanceNeto >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                        </div>
                    </div>
                    <p className={`mt-2 text-xl font-black tracking-tight sm:text-2xl ${
                        stats.balanceNeto >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}>
                        {formatCurrency(stats.balanceNeto)}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-sauna-ink-secondary">
                        Saldo libre en caja
                    </p>
                </motion.div>

                {/* 4. Ticket Promedio */}
                <motion.div data-acento="azul"
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.15 }}
                    className="rounded-2xl border border-sauna-border bg-sauna-surface p-4 shadow-sm"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-sauna-ink-muted">Ticket Prom.</span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400">
                            <Receipt className="h-4 w-4" />
                        </div>
                    </div>
                    <p className="mt-2 text-xl font-black tracking-tight text-sky-600 dark:text-sky-400 sm:text-2xl">
                        {formatCurrency(stats.ticketPromedio)}
                    </p>
                    <p className="mt-1 text-xs font-medium text-sauna-ink-muted">
                        Gasto por cliente
                    </p>
                </motion.div>

                {/* 5. Transacciones / Clientes */}
                <motion.div data-acento="lavanda"
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.15 }}
                    className="rounded-2xl border border-sauna-border bg-sauna-surface p-4 shadow-sm"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-sauna-ink-muted">Atenciones</span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400">
                            <Users className="h-4 w-4" />
                        </div>
                    </div>
                    <p className="mt-2 text-xl font-black tracking-tight text-purple-600 dark:text-purple-400 sm:text-2xl">
                        {stats.transacciones}
                    </p>
                    <p className="mt-1 text-xs font-medium text-sauna-ink-muted">
                        Comprobantes emitidos
                    </p>
                </motion.div>

                {/* 6. Margen Operativo */}
                <motion.div data-acento="turquesa"
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.15 }}
                    className="rounded-2xl border border-sauna-border bg-sauna-surface p-4 shadow-sm"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-sauna-ink-muted">Rendimiento</span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-500/10 text-teal-600 dark:bg-teal-500/20 dark:text-teal-400">
                            <Percent className="h-4 w-4" />
                        </div>
                    </div>
                    <p className="mt-2 text-xl font-black tracking-tight text-teal-600 dark:text-teal-400 sm:text-2xl">
                        {stats.margenOperativo.toFixed(1)}%
                    </p>
                    <p className="mt-1 text-xs font-medium text-sauna-ink-muted">
                        Margen sobre recaudación
                    </p>
                </motion.div>
            </div>

            {/* 4. INTELIGENCIA DE NEGOCIO Y HÁBITOS DE CLIENTES */}
            <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 2xl:grid-cols-4">
                {/* Hora Pico */}
                <div className="flex items-center gap-3.5 rounded-2xl border border-sauna-border bg-sauna-surface p-4 shadow-sm">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
                        <Clock className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wider text-sauna-ink-muted">Hora Pico Concurrencia</p>
                        <p className="text-lg font-black text-sauna-ink">{gerencial?.clientes?.hora_pico || 'Sin datos'}</p>
                        <p className="text-[11px] text-sauna-ink-secondary">Mayor ingreso de personas</p>
                    </div>
                </div>

                {/* Retención de Clientes */}
                <div className="flex items-center gap-3.5 rounded-2xl border border-sauna-border bg-sauna-surface p-4 shadow-sm">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400">
                        <Users className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wider text-sauna-ink-muted">Clientes Frecuentes</p>
                        <p className="text-lg font-black text-sky-600 dark:text-sky-400">
                            {100 - (gerencial?.clientes?.porcentaje_nuevos || 0)}%
                        </p>
                        <p className="text-[11px] text-sauna-ink-secondary">
                            {gerencial?.clientes?.porcentaje_nuevos || 0}% clientes nuevos
                        </p>
                    </div>
                </div>

                {/* Producto Estrella */}
                <div className="flex items-center gap-3.5 rounded-2xl border border-sauna-border bg-sauna-surface p-4 shadow-sm">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400">
                        <Award className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wider text-sauna-ink-muted">Producto Principal</p>
                        <p className="truncate text-base font-black text-sauna-ink" title={gerencial?.producto_estrella?.nombre || 'Sin ventas'}>
                            {gerencial?.producto_estrella?.nombre || 'Sin ventas'}
                        </p>
                        {gerencial?.producto_estrella?.ganancia ? (
                            <p className="text-[11px] font-semibold text-purple-600 dark:text-purple-400">
                                S/ {parseFloat(String(gerencial.producto_estrella.ganancia)).toFixed(2)} generados
                            </p>
                        ) : (
                            <p className="text-[11px] text-sauna-ink-secondary">En el periodo seleccionado</p>
                        )}
                    </div>
                </div>

                {/* Día Récord */}
                <div className="flex items-center gap-3.5 rounded-2xl border border-sauna-border bg-sauna-surface p-4 shadow-sm">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                        <TrendingUp className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wider text-sauna-ink-muted">Día Récord</p>
                        <p className="text-base font-black text-sauna-ink">
                            {stats.diaMax?.fecha ? format(parseISO(stats.diaMax.fecha), 'EEE dd MMM', { locale: es }) : 'N/D'}
                        </p>
                        <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            {stats.diaMax ? formatCurrency(stats.diaMax.monto) : 'Sin recaudación'}
                        </p>
                    </div>
                </div>
            </div>

            {/* 5. VISUALIZACIÓN GRÁFICA DINÁMICA */}
            <div className="grid gap-5 lg:grid-cols-3">
                {/* Gráfico 1: Evolución Temporal según Rango Filtrado */}
                <div className="rounded-2xl border border-sauna-border bg-sauna-surface p-5 shadow-sm lg:col-span-2">
                    <div className="mb-4 flex flex-col gap-3 sm:flex-wrap sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base font-black tracking-tight text-sauna-ink sm:text-lg">
                                    Evolución Temporal de Recaudación
                                </h2>
                                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                                    {diasTotalesRango === 1
                                        ? 'Curva por horas'
                                        : `${diasTotalesRango} días filtrados`}
                                </span>
                            </div>
                            <p className="text-xs text-sauna-ink-secondary">
                                {diasTotalesRango === 1
                                    ? `Comportamiento horario de ${format(parseISO(dateRange.inicio), 'EEEE dd MMMM', { locale: es })}`
                                    : `Secuencia continua del ${format(parseISO(dateRange.inicio), 'dd/MM/yyyy')} al ${format(parseISO(dateRange.fin), 'dd/MM/yyyy')}`}
                            </p>
                        </div>

                        {/* Selector de variable en el gráfico */}
                        <div className="flex flex-wrap items-center rounded-xl bg-sauna-control p-1">
                            <button
                                type="button"
                                onClick={() => setMetricaGrafico('recaudacion')}
                                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                                    metricaGrafico === 'recaudacion'
                                        ? 'bg-sauna-surface text-sauna-ink shadow-sm'
                                        : 'text-sauna-ink-secondary hover:text-sauna-ink'
                                }`}
                            >
                                Recaudación
                            </button>
                            <button
                                type="button"
                                onClick={() => setMetricaGrafico('canales')}
                                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                                    metricaGrafico === 'canales'
                                        ? 'bg-sauna-surface text-sauna-ink shadow-sm'
                                        : 'text-sauna-ink-secondary hover:text-sauna-ink'
                                }`}
                            >
                                Efectivo vs Digital
                            </button>
                            <button
                                type="button"
                                onClick={() => setMetricaGrafico('balance')}
                                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                                    metricaGrafico === 'balance'
                                        ? 'bg-sauna-surface text-sauna-ink shadow-sm'
                                        : 'text-sauna-ink-secondary hover:text-sauna-ink'
                                }`}
                            >
                                Balance Neto
                            </button>
                        </div>
                    </div>

                    <div className="h-72 w-full sm:h-80">
                        <VentasChart
                            data={ventas}
                            inicio={dateRange.inicio}
                            fin={dateRange.fin}
                            detalleMovimientos={detalleMovimientos}
                            metrica={metricaGrafico}
                        />
                    </div>
                </div>

                {/* Gráfico 2: Métodos de Pago y Desglose */}
                <div className="flex flex-col justify-between rounded-2xl border border-sauna-border bg-sauna-surface p-5 shadow-sm">
                    <div>
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-base font-black tracking-tight text-sauna-ink">
                                Canales de Pago
                            </h2>
                            <span className="text-xs font-semibold text-sauna-ink-secondary">
                                Proporción
                            </span>
                        </div>
                        <div className="h-52 w-full">
                            <MetodosPagoChart data={metodos} />
                        </div>
                    </div>

                    {/* Desglose en lista de métodos */}
                    <div className="mt-3 space-y-2 border-t border-sauna-border pt-3">
                        {metodosConPorcentajes.length === 0 ? (
                            <p className="py-2 text-center text-xs text-sauna-ink-muted">Sin métodos registrados</p>
                        ) : (
                            metodosConPorcentajes.map((m: {nombre:string;monto:number;porcentaje:number}) => (
                                <div key={m.nombre} className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-1.5">
                                        <span className="h-2 w-2 rounded-full bg-emerald-500" style={resuelto === "oscuro" ? { background: colorMedioOscuro(m.nombre) } : undefined} />
                                        <span className="font-semibold text-sauna-ink">{m.nombre}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono font-bold text-sauna-ink">{formatCurrency(m.monto)}</span>
                                        <span className="w-10 text-right font-medium text-sauna-ink-muted">{m.porcentaje.toFixed(0)}%</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Gráfico Top 5 Productos */}
            <div className="rounded-2xl border border-sauna-border bg-sauna-surface p-5 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                    <div>
                        <h2 className="text-base font-black tracking-tight text-sauna-ink">
                            Top Artículos con Mayor Recaudación
                        </h2>
                        <p className="text-xs text-sauna-ink-secondary">
                            Artículos y servicios más demandados del catálogo.
                        </p>
                    </div>
                </div>
                <div className="h-60 w-full">
                    <ProductosChart data={productos} dataKeyName="nombre" dataKeyValue="total_generado" />
                </div>
            </div>

            {/* 6. TABLAS DETALLADAS CON PESTAÑAS */}
            <div className="space-y-4">
                {/* Selector de pestañas */}
                <div className="flex flex-col gap-3 sm:flex-wrap sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center rounded-xl bg-sauna-control p-1">
                        <button
                            type="button"
                            onClick={() => setVistaActiva('movimientos')}
                            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all sm:text-sm ${
                                vistaActiva === 'movimientos'
                                    ? 'bg-sauna-surface text-sauna-ink shadow-sm'
                                    : 'text-sauna-ink-secondary hover:text-sauna-ink'
                            }`}
                        >
                            <Calendar className="h-4 w-4" />
                            <span>Movimientos Diarios</span>
                            <span className="rounded-full bg-emerald-500/10 px-2 py-0.2 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                {ventas?.length || 0}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setVistaActiva('boletas')}
                            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all sm:text-sm ${
                                vistaActiva === 'boletas'
                                    ? 'bg-sauna-surface text-sauna-ink shadow-sm'
                                    : 'text-sauna-ink-secondary hover:text-sauna-ink'
                            }`}
                        >
                            <Receipt className="h-4 w-4" />
                            <span>Auditoría de Comprobantes</span>
                            <span className="rounded-full bg-purple-500/10 px-2 py-0.2 text-[11px] font-bold text-purple-600 dark:text-purple-400">
                                {detalleMovimientos?.length || 0}
                            </span>
                        </button>
                    </div>

                    {vistaActiva === 'boletas' && (
                        <div className="w-full sm:w-72">
                            <BusquedaDiferida onBuscar={setBusquedaBoleta}>
                                {(texto, setTexto) => (
                                    <div className="relative">
                                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sauna-ink-muted">
                                            <Search className="h-4 w-4" />
                                        </div>
                                        <input
                                            type="text"
                                            value={texto}
                                            onChange={(e) => setTexto(e.target.value)}
                                            placeholder="Buscar comprobante o cliente..."
                                            className="h-9 w-full rounded-xl border border-sauna-border bg-sauna-surface pl-9 pr-8 text-xs font-semibold text-sauna-ink shadow-inner outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 sm:text-sm"
                                        />
                                        {texto && (
                                            <button
                                                type="button"
                                                onClick={() => setTexto('')}
                                                className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-sauna-ink-muted hover:text-sauna-ink"
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </button>
                                        )}
                                    </div>
                                )}
                            </BusquedaDiferida>
                        </div>
                    )}
                </div>

                {/* VISTA A: MOVIMIENTOS DIARIOS */}
                {vistaActiva === 'movimientos' && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="overflow-hidden rounded-2xl border border-sauna-border bg-sauna-surface shadow-sm"
                    >
                        <DataTable
                            rows={ventas}
                            rowKey={(v: VentaDiaria, idx: number) => v.fecha || idx}
                            minWidth="800px"
                            tbodyClassName="divide-y divide-sauna-border/60"
                            empty={
                                <div className="px-6 py-20 text-center text-sm font-semibold text-sauna-ink-muted">
                                    No se encontraron movimientos registrados en este periodo.
                                </div>
                            }
                            footer={{
                                className: 'bg-sauna-control text-sauna-ink border-t border-sauna-border font-bold',
                                tableRow: (
                                    <tr>
                                        <td className="px-5 py-4">
                                            <p className="text-sm font-bold text-sauna-ink">Totales Consolidados</p>
                                            <p className="text-xs text-sauna-ink-muted">{ventas?.length || 0} fechas operativas</p>
                                        </td>
                                        <td className="px-4 py-4 text-center">
                                            <span className="text-sm font-black text-sauna-ink">{stats.transacciones}</span>
                                        </td>
                                        <td className="px-4 py-4 text-right">
                                            <span className="text-sm font-bold text-sauna-ink">
                                                {formatCurrency(ventas?.reduce((a: number, c: { total_efectivo: number }) => a + (parseFloat(String(c.total_efectivo)) || 0), 0) || 0)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 text-right">
                                            <span className="text-sm font-bold text-purple-600 dark:text-purple-400">
                                                {formatCurrency(ventas?.reduce((a: number, c: { total_yape: number }) => a + (parseFloat(String(c.total_yape)) || 0), 0) || 0)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 text-right">
                                            <span className="text-sm font-black text-sauna-ink">
                                                {formatCurrency(stats.totalIngresosBrutos)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 text-right">
                                            <span className="text-sm font-bold text-rose-600 dark:text-rose-400">
                                                -{formatCurrency(stats.totalEgresos)}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-right">
                                            <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                                                {formatCurrency(stats.balanceNeto)}
                                            </span>
                                        </td>
                                    </tr>
                                ),
                                card: (
                                    <div className="space-y-3 p-4">
                                        <p className="font-bold text-sauna-ink">Totales Consolidados</p>
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-semibold text-sauna-ink-secondary">Ingreso Bruto Total</span>
                                            <span className="font-bold text-sauna-ink">{formatCurrency(stats.totalIngresosBrutos)}</span>
                                        </div>
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-semibold text-rose-600 dark:text-rose-400">Egresos Totales</span>
                                            <span className="font-bold text-rose-600 dark:text-rose-400">-{formatCurrency(stats.totalEgresos)}</span>
                                        </div>
                                        <div className="flex items-center justify-between border-t border-sauna-border pt-2 text-sm font-bold">
                                            <span className="text-sauna-ink">Balance Neto</span>
                                            <span className="text-emerald-600 dark:text-emerald-400">{formatCurrency(stats.balanceNeto)}</span>
                                        </div>
                                    </div>
                                ),
                            }}
                            columns={[
                                {
                                    key: 'fecha',
                                    header: 'Fecha Operativa',
                                    mobile: 'title',
                                    headerClassName: 'pl-5 font-bold text-sauna-ink',
                                    cellClassName: 'pl-5 py-3.5',
                                    cell: (v: VentaDiaria) => (
                                        <div className="flex flex-col">
                                            <span className="font-bold text-sauna-ink">
                                                {v.fecha ? format(parseISO(v.fecha), 'EEEE dd', { locale: es }) : 'Sin fecha'}
                                            </span>
                                            <span className="text-xs font-medium uppercase text-sauna-ink-muted">
                                                {v.fecha ? format(parseISO(v.fecha), 'MMMM yyyy', { locale: es }) : ''}
                                            </span>
                                        </div>
                                    ),
                                },
                                {
                                    key: 'transacciones',
                                    header: 'Tickets',
                                    align: 'center',
                                    headerClassName: 'font-bold text-sauna-ink',
                                    cellClassName: 'py-3.5',
                                    cell: (v: VentaDiaria) => (
                                        <span className="inline-flex items-center rounded-lg bg-sauna-control px-2.5 py-1 text-xs font-bold text-sauna-ink">
                                            {v.total_transacciones || 0}
                                        </span>
                                    ),
                                },
                                {
                                    key: 'efectivo',
                                    header: 'Efectivo',
                                    align: 'right',
                                    headerClassName: 'font-bold text-sauna-ink',
                                    cellClassName: 'py-3.5 font-mono text-xs font-bold text-sauna-ink',
                                    cell: (v: VentaDiaria) => formatCurrency(parseFloat(String(v.total_efectivo)) || 0),
                                },
                                {
                                    key: 'yape',
                                    header: 'Yape / Digital',
                                    align: 'right',
                                    headerClassName: 'font-bold text-sauna-ink',
                                    cellClassName: 'py-3.5 font-mono text-xs font-bold text-purple-600 dark:text-purple-400',
                                    cell: (v: VentaDiaria) => formatCurrency(parseFloat(String(v.total_yape)) || 0),
                                },
                                {
                                    key: 'recaudacion',
                                    header: 'Recaudación Total',
                                    align: 'right',
                                    headerClassName: 'font-bold text-sauna-ink',
                                    cellClassName: 'py-3.5 font-mono text-xs font-bold text-sauna-ink',
                                    cell: (v: VentaDiaria) => formatCurrency(parseFloat(String(v.total_ventas)) + parseFloat(String(v.otros_ingresos))),
                                },
                                {
                                    key: 'gastos',
                                    header: 'Gastos',
                                    align: 'right',
                                    headerClassName: 'font-bold text-sauna-ink',
                                    cellClassName: 'py-3.5 font-mono text-xs font-bold text-rose-600 dark:text-rose-400',
                                    cell: (v: VentaDiaria) => `-${formatCurrency(v.total_egresos || 0)}`,
                                },
                                {
                                    key: 'saldo',
                                    header: 'Saldo Neto',
                                    align: 'right',
                                    mobile: 'meta',
                                    headerClassName: 'pr-5 font-bold text-sauna-ink',
                                    cellClassName: 'pr-5 py-3.5',
                                    cell: (v: VentaDiaria) => {
                                        const balance = parseFloat(String(v.balance_neto));
                                        return (
                                            <span
                                                className={`inline-flex min-w-24 items-center justify-center rounded-xl px-3 py-1 font-mono text-xs font-bold ${
                                                    balance >= 0
                                                        ? 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'
                                                        : 'bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400'
                                                }`}
                                            >
                                                {formatCurrency(balance)}
                                            </span>
                                        );
                                    },
                                },
                            ]}
                        />
                    </motion.div>
                )}

                {/* VISTA B: AUDITORÍA DE COMPROBANTES */}
                {vistaActiva === 'boletas' && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="overflow-hidden rounded-2xl border border-sauna-border bg-sauna-surface shadow-sm"
                    >
                        <DataTable
                            rows={boletasFiltradas}
                            rowKey={(b: BoletaDiaria) => b.id}
                            minWidth="760px"
                            pageSize={25}
                            tbodyClassName="divide-y divide-sauna-border/60"
                            empty={
                                <div className="px-6 py-20 text-center text-sm font-semibold text-sauna-ink-muted">
                                    No se encontraron comprobantes emitidos con esos criterios.
                                </div>
                            }
                            columns={[
                                {
                                    key: 'comprobante',
                                    header: 'Comprobante',
                                    mobile: 'title',
                                    headerClassName: 'pl-5 font-bold text-sauna-ink',
                                    cellClassName: 'pl-5 py-3',
                                    cell: (b: BoletaDiaria) => (
                                        <div className="flex flex-col">
                                            <span className="font-mono text-sm font-bold text-sauna-ink">
                                                {b.comprobante || 'S/N'}
                                            </span>
                                            <span className="text-[11px] text-sauna-ink-muted">
                                                {b.fecha ? format(parseISO(b.fecha), 'dd/MM/yyyy HH:mm') : ''}
                                            </span>
                                        </div>
                                    ),
                                },
                                {
                                    key: 'cliente',
                                    header: 'Cliente',
                                    headerClassName: 'font-bold text-sauna-ink',
                                    cellClassName: 'py-3 font-semibold text-sauna-ink',
                                    cell: (b: BoletaDiaria) => b.cliente_nombre || 'Cliente General',
                                },
                                {
                                    key: 'metodo',
                                    header: 'Método Principal',
                                    headerClassName: 'font-bold text-sauna-ink',
                                    cellClassName: 'py-3',
                                    cell: (b: BoletaDiaria) => (
                                        <Badge
                                            variant={
                                                b.metodo_pago === 'YAPE'
                                                    ? 'info'
                                                    : b.metodo_pago === 'EFECTIVO'
                                                    ? 'success'
                                                    : 'neutral'
                                            }
                                            className="text-xs font-bold uppercase"
                                        >
                                            {b.metodo_pago || 'EFECTIVO'}
                                        </Badge>
                                    ),
                                },
                                {
                                    key: 'efectivo',
                                    header: 'Efectivo',
                                    align: 'right',
                                    headerClassName: 'font-bold text-sauna-ink',
                                    cellClassName: 'py-3 font-mono text-xs text-sauna-ink',
                                    cell: (b: BoletaDiaria) => formatCurrency(parseFloat(String(b.monto_efectivo)) || 0),
                                },
                                {
                                    key: 'yape',
                                    header: 'Yape / Digital',
                                    align: 'right',
                                    headerClassName: 'font-bold text-sauna-ink',
                                    cellClassName: 'py-3 font-mono text-xs text-purple-600 dark:text-purple-400',
                                    cell: (b: BoletaDiaria) => formatCurrency(parseFloat(String(b.monto_yape)) || 0),
                                },
                                {
                                    key: 'total',
                                    header: 'Total Cobrado',
                                    align: 'right',
                                    headerClassName: 'pr-5 font-bold text-sauna-ink',
                                    cellClassName: 'pr-5 py-3 font-mono text-sm font-black text-emerald-600 dark:text-emerald-400',
                                    cell: (b: BoletaDiaria) => formatCurrency(parseFloat(String(b.total)) || 0),
                                },
                            ]}
                        />
                    </motion.div>
                )}
            </div>

            {/* Estilos para impresión en papel */}
            <style>{`
                @media print {
                    @page { margin: 1cm; size: a4 portrait; }
                    :root { color-scheme: light !important; }
                    body { background: white !important; color: #14231B !important; -webkit-print-color-adjust: exact; }
                    .print\\:hidden { display: none !important; }
                    .print\\:p-0 { padding: 0 !important; }
                    table { width: 100% !important; border: 1px solid #eee; }
                    th, td { border-bottom: 1px solid #eee !important; padding: 8px !important; }
                }
            `}</style>
        </div>
    );
}
