import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
    Calendar,
    Download,
    FileText
} from 'lucide-react';
import { Button, Card, Spinner, DataTable } from '../components/ui';
import api from '../api/axios.config';
import { format, startOfMonth, endOfMonth, parseISO, startOfToday, startOfYesterday, subDays, startOfWeek } from 'date-fns';
import { es } from 'date-fns/locale';
import { motion } from 'framer-motion';
import { VentasChart } from '../components/reportes/VentasChart';
import { ProductosChart } from '../components/reportes/ProductosChart';
import { MetodosPagoChart } from '../components/reportes/MetodosPagoChart';
import { exportToPDF, formatCurrency } from '../utils/exportUtils';

export default function ReportesPage() {
    const navigate = useNavigate();
    const [dateRange, setDateRange] = useState<{ inicio: string, fin: string, label?: string }>({
        inicio: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
        fin: format(endOfMonth(new Date()), 'yyyy-MM-dd')
    });

    const { data: ventas, isLoading: loadingVentas } = useQuery({
        queryKey: ['reportes', 'ventas', dateRange],
        queryFn: async () => {
            const res = await api.get(`/reportes/ventas-diarias?inicio=${dateRange.inicio}&fin=${dateRange.fin}`);
            return res.data.data;
        }
    });

    const { data: productos, isLoading: loadingProds } = useQuery({
        queryKey: ['reportes', 'productos', dateRange],
        queryFn: async () => {
            const res = await api.get(`/reportes/productos-vendidos?inicio=${dateRange.inicio}&fin=${dateRange.fin}`);
            return res.data.data;
        }
    });

    const { data: metodos, isLoading: loadingMetodos } = useQuery({
        queryKey: ['reportes', 'metodos', dateRange],
        queryFn: async () => {
            const res = await api.get(`/reportes/metodos-pago?inicio=${dateRange.inicio}&fin=${dateRange.fin}`);
            return res.data.data;
        }
    });

    const { data: gerencial, isLoading: loadingGerencial } = useQuery({
        queryKey: ['reportes', 'gerencial', dateRange],
        queryFn: async () => {
            const res = await api.get(`/reportes/gerencial?inicio=${dateRange.inicio}&fin=${dateRange.fin}`);
            return res.data.data;
        }
    });

    const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setDateRange(prev => ({ ...prev, [e.target.name]: e.target.value, label: 'Personalizado' }));
    };

    const setQuickRange = (type: 'hoy' | 'ayer' | 'semana' | 'mes' | '7dias') => {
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
                inicio = startOfWeek(today, { weekStartsOn: 1 }); // Lunes
                fin = today;
                break;
            case '7dias':
                inicio = subDays(today, 6);
                fin = today;
                break;
            case 'mes':
                inicio = startOfMonth(today);
                fin = endOfMonth(today);
                break;
        }

        setDateRange({
            inicio: format(inicio, 'yyyy-MM-dd'),
            fin: format(fin, 'yyyy-MM-dd'),
            label: type
        });
    };

    // Calculos derivados
    const stats = useMemo(() => {
        if (!ventas || ventas.length === 0) return null;

        const totalVentas = ventas.reduce((acc: number, curr: any) => acc + (parseFloat(curr.total_ventas) || 0), 0);
        const otrosIngresos = ventas.reduce((acc: number, curr: any) => acc + (parseFloat(curr.otros_ingresos) || 0), 0);
        const totalEgresos = ventas.reduce((acc: number, curr: any) => acc + (parseFloat(curr.total_egresos) || 0), 0);
        const balanceNeto = totalVentas + otrosIngresos - totalEgresos;

        const transacciones = ventas.reduce((acc: number, curr: any) => acc + (parseInt(curr.total_transacciones) || 0), 0);
        const ticketPromedio = transacciones > 0 ? totalVentas / transacciones : 0;

        // Encontrar dia de mayor venta
        const diaMax = [...ventas].sort((a, b) => parseFloat(b.total_ventas) - parseFloat(a.total_ventas))[0];

        return {
            totalVentas,
            otrosIngresos,
            totalEgresos,
            balanceNeto,
            transacciones,
            ticketPromedio,
            diaMax: diaMax ? {
                fecha: diaMax.fecha,
                monto: parseFloat(diaMax.total_ventas)
            } : null
        };
    }, [ventas]);

    const isLoading = loadingVentas || loadingProds || loadingMetodos || loadingGerencial;

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-[70vh]">
                <div className="text-center space-y-4">
                    <Spinner size="lg" className="border-sauna-green mx-auto" />
                    <p className="text-sauna-ink-muted font-bold animate-pulse uppercase tracking-[0.2em]">Sincronizando Inteligencia...</p>
                </div>
            </div>
        );
    }

    const handleExport = async (type: 'pdf') => {
        if (!ventas || !stats) return;

        const timestamp = format(new Date(), 'HHmmss');
        const filename = `Reporte_Gerencial_${dateRange.inicio}_${dateRange.fin}_${timestamp}`;

        if (type === 'pdf') {
            toast.loading('Generando reporte detallado...', { duration: 1500 });
            const totalEfectivoVentas = ventas.reduce((acc: number, curr: any) => acc + (parseFloat(curr.total_efectivo) || 0), 0);
            const totalDigitalVentas = ventas.reduce((acc: number, curr: any) => acc + (parseFloat(curr.total_yape) || 0), 0);
            const efectivoFinal = totalEfectivoVentas + stats.otrosIngresos - stats.totalEgresos;
            const totalConsolidado = efectivoFinal + totalDigitalVentas;

            const sections = [];
            sections.push({
                title: 'RESUMEN DE CAJA PARA CIERRE',
                columns: ['CONCEPTO', 'MONTO'],
                rows: [
                    ['EFECTIVO EN MANO (Ventas + Ingresos - Gastos)', formatCurrency(efectivoFinal)],
                    ['DINERO EN YAPE (Digital)', formatCurrency(totalDigitalVentas)],
                    ['TOTAL GENERAL CONSOLIDADO', formatCurrency(totalConsolidado)]
                ],
                columnStyles: {
                    0: { fontStyle: 'bold' as const, fontSize: 10 },
                    1: { halign: 'right' as const, fontStyle: 'bold' as const, fontSize: 12, textColor: [16, 185, 129] }
                }
            });

            sections.push({
                title: 'RESUMEN POR DÍA',
                columns: ['FECHA', 'VENTAS TOTALES', 'SALDO NETO DÍA'],
                rows: ventas.map((v: any) => [
                    format(new Date(v.fecha), 'dd/MM/yyyy'),
                    formatCurrency(v.total_ventas),
                    formatCurrency(parseFloat(v.total_ventas) + parseFloat(v.otros_ingresos) - parseFloat(v.total_egresos))
                ]),
                columnStyles: {
                    1: { halign: 'right' as const },
                    2: { halign: 'right' as const, fontStyle: 'bold' as const }
                }
            });

            const summary = [
                { label: 'MONTO FINAL A ENTREGAR (EFECTIVO)', value: formatCurrency(efectivoFinal) },
                { label: 'Total Registrado en Yape/Digital', value: formatCurrency(totalDigitalVentas) },
                { label: '', value: '' },
                { label: 'Ingresos Brutos (Ventas)', value: formatCurrency(stats.totalVentas) },
                { label: 'Gastos de Caja', value: formatCurrency(stats.totalEgresos) },
                { label: '', value: '' },
                { label: 'Periodo del Reporte', value: `${format(new Date(dateRange.inicio), 'dd/MM/yyyy')} - ${format(new Date(dateRange.fin), 'dd/MM/yyyy')}` },
            ];

            exportToPDF({
                title: 'REPORTE SIMPLIFICADO DE CAJA',
                subtitle: `RESUMEN DE CIERE GERENCIAL`,
                sections,
                filename,
                summary
            });
        }
    };

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const itemVariants = {
        hidden: { y: 20, opacity: 0 },
        visible: {
            y: 0,
            opacity: 1,
            transition: {
                type: 'spring' as const,
                stiffness: 100
            }
        }
    };

    return (
        <motion.div
            initial="hidden"
            animate="visible"
            variants={containerVariants}
            className="space-y-8 pb-12 animate-in fade-in duration-700 print:space-y-4 print:p-0"
        >
            {/* Header Glassmorphism */}
            {/* Los márgenes negativos deben coincidir con el padding de <main> (p-4 sm:p-6 lg:p-8),
                o el header sobresale y genera scroll horizontal de página. */}
            <div className="sticky top-0 z-10 -mx-4 px-4 py-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 bg-sauna-control/80 border-b border-sauna-border/50 print:hidden transition-all duration-300">
                <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-5">
                        <motion.div
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="relative group"
                        >
                            <div className="relative bg-sauna-surface p-3 rounded-2xl border border-sauna-border">
                                <img
                                    src="/logo-tropical.png?v=1"
                                    alt="Logo"
                                    className="w-12 h-12 object-contain"
                                />
                            </div>
                        </motion.div>
                        <div>
                            <h1 className="text-2xl md:text-3xl font-black text-sauna-ink tracking-tight">
                                Inteligencia <span className="text-sauna-green">Comercial</span>
                            </h1>
                            <p className="text-sauna-ink-secondary text-sm font-medium flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-sauna-green animate-pulse"></span>
                                Monitoreo de rendimiento en tiempo real
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:flex-wrap gap-4 items-center w-full lg:w-auto">
                        {/* Filtros Premium */}
                        <div className="flex bg-sauna-border/50 p-1.5 rounded-2xl border border-sauna-border-strong/30 w-full sm:w-auto overflow-x-auto scrollbar-hide shrink-0">
                            {[
                                { id: 'hoy', label: 'Hoy' },
                                { id: '7dias', label: '7 Días' },
                                { id: 'semana', label: 'Semana' },
                                { id: 'mes', label: 'Mes' }
                            ].map((btn) => (
                                <button
                                    key={btn.id}
                                    onClick={() => setQuickRange(btn.id as any)}
                                    className={`px-5 py-2 rounded-xl text-xs font-bold transition-all duration-300 whitespace-nowrap ${(dateRange as any).label === btn.id
                                        ? 'bg-sauna-surface text-sauna-green shadow-md transform scale-105'
                                        : 'text-sauna-ink-secondary hover:text-sauna-ink hover:bg-sauna-surface'
                                        }`}
                                >
                                    {btn.label}
                                </button>
                            ))}
                        </div>

                        <div className="flex items-center gap-3 bg-sauna-surface px-4 py-2.5 rounded-2xl border border-sauna-border shadow-sm w-full sm:w-auto">
                            <Calendar className="w-4 h-4 text-sauna-green" />
                            <div className="flex items-center gap-2">
                                <input
                                    type="date"
                                    name="inicio"
                                    value={dateRange.inicio}
                                    onChange={handleDateChange}
                                    className="bg-transparent border-none text-sm font-bold text-sauna-ink-secondary focus:ring-0 p-0 w-28 cursor-pointer"
                                />
                                <span className="text-sauna-ink-muted font-bold">→</span>
                                <input
                                    type="date"
                                    name="fin"
                                    value={dateRange.fin}
                                    onChange={handleDateChange}
                                    className="bg-transparent border-none text-sm font-bold text-sauna-ink-secondary focus:ring-0 p-0 w-28 cursor-pointer"
                                />
                            </div>
                        </div>

                        <div className="flex gap-2 w-full sm:w-auto">
                            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                                <Button
                                    className="bg-sauna-green hover:bg-sauna-green-hover text-sauna-on-accent rounded-2xl px-5 h-11 border-none shadow-lg transition-all font-bold text-sm"
                                    onClick={() => handleExport('pdf')}
                                >
                                    <Download className="w-4 h-4 mr-2" />
                                    PDF
                                </Button>
                            </motion.div>
                            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                                <Button
                                    className="bg-sauna-surface border border-sauna-border hover:bg-sauna-control text-sauna-ink-secondary rounded-2xl px-5 h-11 shadow-sm font-bold text-sm"
                                    onClick={() => navigate('/ingresos/historial')}
                                >
                                    <FileText className="w-4 h-4 mr-2 text-sauna-green" />
                                    Ventas
                                </Button>
                            </motion.div>
                        </div>
                    </div>
                </div>
            </div>

            {/* LAYER 1: UNIFIED FINANCIAL SUMMARY (Mini-Cards) */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <motion.div variants={itemVariants}>
                    <Card className="p-4 border-none shadow-lg bg-sauna-green text-sauna-on-accent relative overflow-hidden group h-full flex flex-col justify-between">
                        <div className="absolute top-0 right-0 w-16 h-16 bg-sauna-on-accent/10 rounded-full -mr-8 -mt-8 group-hover:scale-150 transition-transform"></div>
                        <p className="text-sauna-on-accent/80 font-bold text-[10px] uppercase tracking-wider">Consolidado</p>
                        <h3 className="text-xl font-black mt-2 leading-tight">
                            {formatCurrency(stats?.totalVentas || 0)}
                        </h3>
                    </Card>
                </motion.div>

                <motion.div variants={itemVariants}>
                    <Card className="p-4 border-none shadow-md bg-sauna-surface h-full flex flex-col justify-between">
                        <p className="text-sauna-ink-muted font-bold text-[10px] uppercase tracking-wider">Efectivo</p>
                        <h3 className="text-lg font-black text-sauna-ink mt-2">
                            {formatCurrency(gerencial?.dinero?.efectivo || 0)}
                        </h3>
                    </Card>
                </motion.div>

                <motion.div variants={itemVariants}>
                    <Card className="p-4 border-none shadow-md bg-sauna-surface h-full flex flex-col justify-between">
                        <p className="text-sauna-ink-muted font-bold text-[10px] uppercase tracking-wider">Digital</p>
                        <h3 className="text-lg font-black text-sauna-info mt-2">
                            {formatCurrency(gerencial?.dinero?.digital || 0)}
                        </h3>
                    </Card>
                </motion.div>

                <motion.div variants={itemVariants}>
                    <Card className="p-4 border-none shadow-md bg-sauna-surface h-full flex flex-col justify-between">
                        <p className="text-sauna-ink-muted font-bold text-[10px] uppercase tracking-wider">Egresos</p>
                        <h3 className="text-lg font-black text-sauna-danger mt-2">
                            {formatCurrency(gerencial?.dinero?.gastos || 0)}
                        </h3>
                    </Card>
                </motion.div>

                <motion.div variants={itemVariants} className="col-span-2 md:col-span-1">
                    <Card className="p-4 h-full flex flex-col justify-between relative overflow-hidden">
                        <p className="text-sauna-ink-muted font-bold text-[10px] uppercase tracking-wider">Balance Neto</p>
                        <h3 className={`text-xl font-black mt-2 ${stats?.balanceNeto && stats.balanceNeto >= 0 ? 'text-sauna-green' : 'text-sauna-danger'}`}>
                            {formatCurrency(stats?.balanceNeto || 0)}
                        </h3>
                    </Card>
                </motion.div>
            </div>

            {/* LAYER 2: TREND ANALYSIS (Featured Chart) */}
            <motion.div variants={itemVariants}>
                <Card className="p-6 border-none shadow-xl bg-sauna-surface relative">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-xl font-black text-sauna-ink tracking-tight">Evolución de Ingresos</h3>
                            <p className="text-xs font-bold text-sauna-ink-muted uppercase tracking-widest">Flujo de recaudación consolidada por periodo</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1.5 px-3 py-1 bg-sauna-green-soft text-sauna-green rounded-full text-[10px] font-black">
                                <span className="w-1.5 h-1.5 rounded-full bg-sauna-green animate-pulse"></span>
                                ANÁLISIS DE TENDENCIA
                            </div>
                        </div>
                    </div>
                    <div className="h-[240px] md:h-[350px]">
                        <VentasChart data={ventas} />
                    </div>
                </Card>
            </motion.div>

            {/* LAYER 3: INSIGHTS & BREAKDOWNS (3-Column Grid) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Column 1: Speed Insights */}
                <motion.div variants={itemVariants}>
                    <Card className="p-6 border-none shadow-lg bg-sauna-surface h-full flex flex-col">
                        <h4 className="font-black text-sauna-ink text-sm flex items-center gap-2 mb-6">
                            <span className="w-1.5 h-1.5 bg-sauna-green rounded-full"></span>
                            INSIGHTS RÁPIDOS
                        </h4>
                        <div className="space-y-6 flex-grow">
                            <div className="flex items-start gap-4 p-3 rounded-2xl hover:bg-sauna-control transition-colors">
                                <div className="p-2.5 rounded-xl bg-sauna-warning-soft text-sauna-warning">
                                    <Calendar className="w-5 h-5" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-sauna-ink-secondary uppercase tracking-tighter">Hora Pico</p>
                                    <p className="text-lg font-black text-sauna-ink leading-none">{gerencial?.clientes?.hora_pico || 'S/D'}</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-4 p-3 rounded-2xl hover:bg-sauna-control transition-colors">
                                <div className="p-2.5 rounded-xl bg-sauna-green-soft text-sauna-green">
                                    <FileText className="w-5 h-5" />
                                </div>
                                <div className="overflow-hidden">
                                    <p className="text-xs font-bold text-sauna-ink-secondary uppercase tracking-tighter">Producto Estrella</p>
                                    <p className="text-sm font-black text-sauna-ink leading-tight uppercase truncate">
                                        {gerencial?.producto_estrella?.nombre || 'S/D'}
                                    </p>
                                    <p className="text-xs text-sauna-green font-bold">+{formatCurrency(gerencial?.producto_estrella?.ganancia || 0)}</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-4 p-3 rounded-2xl hover:bg-sauna-control transition-colors">
                                <div className="p-2.5 rounded-xl bg-sauna-info-soft text-sauna-info">
                                    <div className="w-5 h-5 flex items-center justify-center font-black">%</div>
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-sauna-ink-secondary uppercase tracking-tighter">Retención</p>
                                    <p className="text-lg font-black text-sauna-ink leading-none">
                                        {100 - (gerencial?.clientes?.porcentaje_nuevos || 0)}%
                                    </p>
                                </div>
                            </div>
                        </div>
                    </Card>
                </motion.div>

                {/* Column 2: Best Sellers */}
                <motion.div variants={itemVariants}>
                    <Card className="p-6 border-none shadow-lg bg-sauna-surface h-full">
                        <h4 className="font-black text-sauna-ink text-sm flex items-center gap-2 mb-6">
                            <span className="w-1.5 h-1.5 bg-sauna-info rounded-full"></span>
                            TOP PRODUCTOS
                        </h4>
                        <div className="h-[220px]">
                            <ProductosChart
                                data={productos}
                                dataKeyName="nombre"
                                dataKeyValue="total_generado"
                            />
                        </div>
                    </Card>
                </motion.div>

                {/* Column 3: Payment Methods */}
                <motion.div variants={itemVariants}>
                    <Card className="p-6 h-full relative overflow-hidden">
                        <h4 className="font-black text-sauna-ink-muted text-sm flex items-center gap-2 mb-6 uppercase tracking-widest">
                            MÉTODOS DE PAGO
                        </h4>
                        <div className="h-[220px]">
                            <MetodosPagoChart data={metodos} />
                        </div>
                    </Card>
                </motion.div>
            </div>

            {/* LAYER 4: OPERATIONAL DETAILS (Chronology Table) */}
            <motion.div variants={itemVariants}>
                <Card className="p-0 border-none shadow-2xl bg-sauna-surface overflow-hidden rounded-3xl">
                    <div className="px-8 py-6 border-b border-sauna-border flex items-center justify-between bg-sauna-control/50">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-sauna-surface rounded-xl shadow-sm border border-sauna-border">
                                <Calendar className="w-5 h-5 text-sauna-green" />
                            </div>
                            <div>
                                <h2 className="text-lg font-black text-sauna-ink">Cronología Operativa</h2>
                                <p className="text-[10px] font-bold text-sauna-ink-muted uppercase tracking-widest">Libro auxiliar de movimientos diarios</p>
                            </div>
                        </div>
                        <div className="bg-sauna-surface px-4 py-1.5 rounded-full border border-sauna-border text-[10px] font-black text-sauna-ink-secondary uppercase">
                            Auditoría de Caja
                        </div>
                    </div>

                    <DataTable
                        rows={ventas}
                        rowKey={(v: any, idx: number) => v.fecha || idx}
                        minWidth="760px"
                        theadRowClassName="bg-sauna-surface text-sauna-ink-muted border-b border-sauna-border"
                        tbodyClassName="divide-y divide-sauna-border/50"
                        rowClassName="hover:bg-sauna-green-soft/20 transition-colors group"
                        headerCellClassName="px-4 py-4 lg:px-8 lg:py-5 font-black text-[10px] uppercase tracking-widest"
                        bodyCellClassName="px-4 py-4 lg:px-8 lg:py-5"
                        empty={
                            <div className="px-6 py-20 text-center text-sauna-ink-muted italic">
                                No se encontraron movimientos registrados en este periodo
                            </div>
                        }
                        footer={{
                            className: 'bg-sauna-control text-sauna-ink border-t-2 border-sauna-border',
                            tableRow: (
                                <tr>
                                    <td className="px-4 py-6 lg:px-8 lg:py-8">
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-black text-sauna-ink-secondary uppercase tracking-[0.2em] mb-1">AUDITORÍA FINAL</span>
                                            <span className="text-xl font-black">RESUMEN DEL PERIODO</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-6 lg:px-8 lg:py-8 text-right align-bottom">
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-black text-sauna-ink-secondary uppercase mb-1">INGRESO BRUTO</span>
                                            <span className="text-lg font-black">{formatCurrency((stats?.totalVentas || 0) + (stats?.otrosIngresos || 0))}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-6 lg:px-8 lg:py-8 text-right align-bottom">
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-black text-sauna-danger/80 uppercase mb-1">EGRESOS TOTALES</span>
                                            <span className="text-lg font-black text-sauna-danger/80">-{formatCurrency(stats?.totalEgresos || 0)}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-6 lg:px-8 lg:py-8 text-right align-bottom">
                                        <div className="p-5 bg-sauna-green text-sauna-on-accent rounded-card flex flex-col items-end">
                                            <span className="text-[10px] font-bold uppercase mb-1 opacity-70">BALANCE NETO FINAL</span>
                                            <span className="text-3xl font-black tracking-tighter">{formatCurrency(stats?.balanceNeto || 0)}</span>
                                        </div>
                                    </td>
                                </tr>
                            ),
                            card: (
                                <div className="p-4 space-y-3">
                                    <span className="text-[10px] font-black text-sauna-ink-secondary uppercase tracking-[0.2em]">AUDITORÍA FINAL</span>
                                    <p className="text-lg font-black">RESUMEN DEL PERIODO</p>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-black text-sauna-ink-secondary uppercase">INGRESO BRUTO</span>
                                        <span className="text-base font-black">{formatCurrency((stats?.totalVentas || 0) + (stats?.otrosIngresos || 0))}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-black text-sauna-danger/80 uppercase">EGRESOS TOTALES</span>
                                        <span className="text-base font-black text-sauna-danger/80">-{formatCurrency(stats?.totalEgresos || 0)}</span>
                                    </div>
                                    <div className="p-4 bg-sauna-green text-sauna-on-accent rounded-card flex items-center justify-between">
                                        <span className="text-[10px] font-bold uppercase opacity-70">BALANCE NETO</span>
                                        <span className="text-2xl font-black tracking-tighter">{formatCurrency(stats?.balanceNeto || 0)}</span>
                                    </div>
                                </div>
                            ),
                        }}
                        columns={[
                            {
                                key: 'fecha',
                                header: 'Fecha Operativa',
                                mobile: 'title',
                                cell: (v: any) => (
                                    <div className="flex flex-col">
                                        <span className="font-black text-sauna-ink">
                                            {v.fecha ? format(parseISO(v.fecha), 'EEEE, dd', { locale: es }) : 'S/F'}
                                        </span>
                                        <span className="text-[10px] text-sauna-ink-muted font-bold uppercase">{v.fecha ? format(parseISO(v.fecha), 'MMMM yyyy', { locale: es }) : ''}</span>
                                    </div>
                                ),
                            },
                            {
                                key: 'recaudacion',
                                header: 'Recaudación',
                                align: 'right',
                                cellClassName: 'font-black text-sauna-ink',
                                cell: (v: any) => formatCurrency(parseFloat(v.total_ventas) + parseFloat(v.otros_ingresos)),
                            },
                            {
                                key: 'gastos',
                                header: 'Gastos',
                                align: 'right',
                                cellClassName: 'font-black text-sauna-danger/80',
                                cell: (v: any) => <span className="font-black text-sauna-danger/80">-{formatCurrency(v.total_egresos)}</span>,
                            },
                            {
                                key: 'saldo',
                                header: 'Saldo Neto',
                                align: 'right',
                                mobile: 'meta',
                                cell: (v: any) => {
                                    const balance = parseFloat(v.balance_neto);
                                    return (
                                        <span className={`inline-flex items-center justify-center min-w-24 px-4 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest ${balance >= 0 ? 'bg-sauna-green-soft text-sauna-green' : 'bg-sauna-danger-soft text-sauna-danger'}`}>
                                            {formatCurrency(balance)}
                                        </span>
                                    );
                                },
                            },
                        ]}
                    />
                </Card>
            </motion.div>

            {/* .scrollbar-hide ahora se define en index.css, junto a sus alias */}
            <style>{`
                @media print {
                    @page { margin: 1cm; size: a4 portrait; }
                    /* El tema oscuro vive bajo \`@media screen\`, así que aquí los
                       tokens ya valen lo que dice el tema claro. Estas dos líneas
                       son el seguro: sin ellas, cualquier color heredado del
                       tema activo acabaría en el papel. */
                    :root { color-scheme: light !important; }
                    body { background: white !important; color: #14231B !important; -webkit-print-color-adjust: exact; }
                    .print\\:hidden { display: none !important; }
                    .print\\:p-0 { padding: 0 !important; }
                    table { width: 100% !important; border: 1px solid #eee; }
                    th, td { border-bottom: 1px solid #eee !important; padding: 10px !important; }
                }
            `}</style>
        </motion.div>
    );
}
