import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
    Download,
    FileText
} from 'lucide-react';
import { Button, Card, Spinner, DataTable, CabeceraPagina } from '../components/ui';
import api from '../api/axios.config';
import { format, startOfMonth, endOfMonth, parseISO, startOfToday, startOfYesterday, subDays, startOfWeek } from 'date-fns';
import { es } from 'date-fns/locale';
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

    return (
        <div className="space-y-6 pb-8 print:space-y-4 print:p-0">
            <CabeceraPagina
                titulo="Reportes"
                descripcion="Rendimiento financiero y operativo del periodo seleccionado."
                acciones={(
                    <div className="flex w-full gap-2 sm:w-auto">
                        <Button onClick={() => handleExport('pdf')} className="flex-1 sm:flex-none">
                            <Download className="size-4 shrink-0" />
                            Exportar PDF
                        </Button>
                        <Button variant="secondary" onClick={() => navigate('/ingresos/historial')} className="flex-1 sm:flex-none">
                            <FileText className="size-4 shrink-0" />
                            Ventas
                        </Button>
                    </div>
                )}
            />

            <section className="space-y-3 print:hidden" aria-label="Periodo del reporte">
                <div className="flex gap-1 overflow-x-auto rounded-control bg-sauna-control p-1 scrollbar-hide">
                    {[
                        { id: 'hoy', label: 'Hoy' },
                        { id: '7dias', label: '7 días' },
                        { id: 'semana', label: 'Semana' },
                        { id: 'mes', label: 'Mes' }
                    ].map((btn) => (
                        <button
                            type="button"
                            key={btn.id}
                            onClick={() => setQuickRange(btn.id as 'hoy' | '7dias' | 'semana' | 'mes')}
                            className={`h-10 shrink-0 rounded-control px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-sauna-green sm:h-8 ${dateRange.label === btn.id ? 'bg-sauna-surface text-sauna-green sombra-menu' : 'text-sauna-ink-secondary hover:bg-sauna-surface'}`}
                        >
                            {btn.label}
                        </button>
                    ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-2 sm:max-w-md">
                    <label className="space-y-1 text-sm font-semibold text-sauna-ink-secondary">
                        <span>Desde</span>
                        <input type="date" name="inicio" value={dateRange.inicio} onChange={handleDateChange} className="h-12 w-full rounded-control bg-sauna-control px-3 text-base text-sauna-ink ring-1 ring-sauna-border-strong outline-none focus:ring-2 focus:ring-sauna-green sm:h-10 sm:text-sm" />
                    </label>
                    <label className="space-y-1 text-sm font-semibold text-sauna-ink-secondary">
                        <span>Hasta</span>
                        <input type="date" name="fin" value={dateRange.fin} onChange={handleDateChange} className="h-12 w-full rounded-control bg-sauna-control px-3 text-base text-sauna-ink ring-1 ring-sauna-border-strong outline-none focus:ring-2 focus:ring-sauna-green sm:h-10 sm:text-sm" />
                    </label>
                </div>
            </section>

            <section className="grid grid-cols-2 divide-x divide-y divide-sauna-border overflow-hidden rounded-card bg-sauna-surface ring-1 ring-sauna-border md:grid-cols-5 md:divide-y-0" aria-label="Resumen financiero">
                {[
                    ['Ventas', formatCurrency(stats?.totalVentas || 0), 'text-sauna-ink'],
                    ['Efectivo', formatCurrency(gerencial?.dinero?.efectivo || 0), 'text-sauna-ink'],
                    ['Digital', formatCurrency(gerencial?.dinero?.digital || 0), 'text-sauna-info'],
                    ['Egresos', formatCurrency(gerencial?.dinero?.gastos || 0), 'text-sauna-danger'],
                    ['Balance neto', formatCurrency(stats?.balanceNeto || 0), stats?.balanceNeto && stats.balanceNeto < 0 ? 'text-sauna-danger' : 'text-sauna-green']
                ].map(([label, value, color], index) => (
                    <div key={label} className={`min-w-0 p-4 ${index === 4 ? 'col-span-2 md:col-span-1' : ''}`}>
                        <p className="truncate text-sm font-semibold text-sauna-ink-muted">{label}</p>
                        <p className={`mt-1 truncate text-lg font-bold tabular-nums ${color}`}>{value}</p>
                    </div>
                ))}
            </section>

            <Card className="space-y-4">
                <div>
                    <h2 className="text-lg font-bold text-sauna-ink">Evolución de ingresos</h2>
                    <p className="text-sm text-sauna-ink-secondary">Recaudación consolidada por día.</p>
                </div>
                <div className="h-72 sm:h-80"><VentasChart data={ventas} /></div>
            </Card>

            <section className="grid gap-4 lg:grid-cols-3">
                <Card className="space-y-4">
                    <h2 className="text-base font-bold text-sauna-ink">Indicadores operativos</h2>
                    <dl className="divide-y divide-sauna-border">
                        <div className="flex items-center justify-between gap-4 py-3"><dt className="text-sm text-sauna-ink-secondary">Hora pico</dt><dd className="font-semibold tabular-nums text-sauna-ink">{gerencial?.clientes?.hora_pico || 'S/D'}</dd></div>
                        <div className="flex items-center justify-between gap-4 py-3"><dt className="text-sm text-sauna-ink-secondary">Producto principal</dt><dd className="max-w-40 truncate text-right font-semibold text-sauna-ink">{gerencial?.producto_estrella?.nombre || 'S/D'}</dd></div>
                        <div className="flex items-center justify-between gap-4 py-3"><dt className="text-sm text-sauna-ink-secondary">Retención</dt><dd className="font-semibold tabular-nums text-sauna-ink">{100 - (gerencial?.clientes?.porcentaje_nuevos || 0)}%</dd></div>
                    </dl>
                </Card>
                <Card className="space-y-4"><h2 className="text-base font-bold text-sauna-ink">Productos con mayores ventas</h2><div className="h-56"><ProductosChart data={productos} dataKeyName="nombre" dataKeyValue="total_generado" /></div></Card>
                <Card className="space-y-4"><h2 className="text-base font-bold text-sauna-ink">Métodos de pago</h2><div className="h-56"><MetodosPagoChart data={metodos} /></div></Card>
            </section>

            <section className="space-y-3">
                <div>
                    <h2 className="text-lg font-bold text-sauna-ink">Movimientos diarios</h2>
                    <p className="text-sm text-sauna-ink-secondary">Detalle de recaudación, gastos y saldo neto.</p>
                </div>
                <DataTable
                        rows={ventas}
                        rowKey={(v: any, idx: number) => v.fecha || idx}
                        minWidth="760px"
                        tbodyClassName="divide-y divide-sauna-border/50"
                        empty={
                            <div className="px-6 py-20 text-center text-sauna-ink-muted italic">
                                No se encontraron movimientos registrados en este periodo
                            </div>
                        }
                        footer={{
                            className: 'bg-sauna-control text-sauna-ink border-t border-sauna-border',
                            tableRow: (
                                <tr>
                                    <td className="px-4 py-4">
                                        <div>
                                            <p className="text-sm font-semibold text-sauna-ink-secondary">Resumen del periodo</p>
                                        </div>
                                    </td>
                                    <td className="px-4 py-4 text-right align-bottom">
                                        <div>
                                            <p className="text-xs font-semibold text-sauna-ink-secondary">Ingreso bruto</p>
                                            <p className="font-bold tabular-nums">{formatCurrency((stats?.totalVentas || 0) + (stats?.otrosIngresos || 0))}</p>
                                        </div>
                                    </td>
                                    <td className="px-4 py-4 text-right align-bottom">
                                        <div>
                                            <p className="text-xs font-semibold text-sauna-ink-secondary">Egresos</p>
                                            <p className="font-bold tabular-nums text-sauna-danger">-{formatCurrency(stats?.totalEgresos || 0)}</p>
                                        </div>
                                    </td>
                                    <td className="px-4 py-4 text-right align-bottom">
                                        <div>
                                            <p className="text-xs font-semibold text-sauna-ink-secondary">Balance neto</p>
                                            <p className="text-lg font-bold tabular-nums text-sauna-green">{formatCurrency(stats?.balanceNeto || 0)}</p>
                                        </div>
                                    </td>
                                </tr>
                            ),
                            card: (
                                <div className="space-y-3 p-4">
                                    <p className="font-bold">Resumen del periodo</p>
                                    <div className="flex items-center justify-between">
                                        <span className="text-2xs font-black text-sauna-ink-secondary uppercase">INGRESO BRUTO</span>
                                        <span className="text-base font-black">{formatCurrency((stats?.totalVentas || 0) + (stats?.otrosIngresos || 0))}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-2xs font-black text-sauna-danger/80 uppercase">EGRESOS TOTALES</span>
                                        <span className="text-base font-black text-sauna-danger/80">-{formatCurrency(stats?.totalEgresos || 0)}</span>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-sauna-border pt-3">
                                        <span className="text-sm font-semibold text-sauna-ink-secondary">Balance neto</span>
                                        <span className="text-lg font-bold tabular-nums text-sauna-green">{formatCurrency(stats?.balanceNeto || 0)}</span>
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
                                        <span className="text-2xs text-sauna-ink-muted font-bold uppercase">{v.fecha ? format(parseISO(v.fecha), 'MMMM yyyy', { locale: es }) : ''}</span>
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
                                        <span className={`inline-flex items-center justify-center min-w-24 px-4 py-1.5 rounded-xl text-2xs font-bold uppercase tracking-widest ${balance >= 0 ? 'bg-sauna-green-soft text-sauna-green' : 'bg-sauna-danger-soft text-sauna-danger'}`}>
                                            {formatCurrency(balance)}
                                        </span>
                                    );
                                },
                            },
                        ]}
                    />
            </section>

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
        </div>
    );
}
