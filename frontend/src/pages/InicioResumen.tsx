import { memo } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { format, subDays } from 'date-fns';
import { BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowUpRight, Clock3, ChartNoAxesColumn, BarChart3, Package, ReceiptText, Users, Wallet } from 'lucide-react';
import { colorMedioOscuro } from '../theme/paleta';
import api from '../api/axios.config';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useTemaGrafico } from '../theme/useTemaGrafico';
import { formatCurrency } from '../utils/exportUtils';

// Conservar la cascada de utilidades de los accesos originales en modo claro.
const accesosClaros = {
    '/ingresos/nuevo': 'bg-sauna-green-soft text-sauna-green border-sauna-green/40',
    '/caja': 'bg-sauna-gold/20 text-sauna-gold-ink border-sauna-gold-ink/40',
    '/productos': 'bg-sauna-accent-soft text-sauna-accent border-sauna-accent/40',
    '/reportes': 'bg-sauna-info-soft text-sauna-info border-sauna-info/40',
};

const acentosAcciones = {
    '/ingresos/nuevo': undefined,
    '/caja': 'dorado',
    '/productos': 'lavanda',
    '/reportes': 'azul',
};

const medios = [
    ['Efectivo', 'efectivo'], ['Yape', 'yape'], ['Plin', 'plin'],
    ['Transferencia', 'transferencia'], ['Tarjeta', 'tarjeta'],
] as const;
type Medio = typeof medios[number][1];
type IngresosCaja = Partial<Record<Medio, number>>;

type CuentaPresente = { fecha_ingreso: string; total_personas: number };

// La tendencia solo depende de los importes. El cambio de tema se resuelve en CSS.
const Tendencia = memo(function Tendencia({ dias }: { dias: { total: number }[] }) {
    const reducirMovimiento = useReducedMotion();
    return (
        <div className="inicio-mini relative mt-2 h-6" role="img" aria-label="Tendencia de ventas de los últimos 14 días">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dias}>
                    <Area dataKey="total" stroke="var(--acento-indicador)" fill="var(--acento-indicador)"
                        isAnimationActive={!reducirMovimiento} animationDuration={800} fillOpacity={0.12} strokeWidth={2} />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}, (a, b) => a.dias.length === b.dias.length && a.dias.every((d, i) => d.total === b.dias[i].total));

function Llegadas({ cuentas }: { cuentas?: CuentaPresente[] }) {
    // Solo contamos a quienes siguen dentro. La primera barra agrupa entradas anteriores.
    const hora = new Date();
    hora.setMinutes(0, 0, 0);
    const barras = Array.from({ length: 12 }, (_, i) => ({
        etiqueta: i === 0 ? 'Antes de ' + format(new Date(+hora - 10 * 3600000), 'HH:mm')
            : format(new Date(+hora - (11 - i) * 3600000), 'HH:mm'),
        personas: 0,
    }));
    for (const cuenta of cuentas ?? []) {
        const entrada = Date.parse((cuenta.fecha_ingreso ?? '').replace(' ', 'T'));
        if (!Number.isFinite(entrada)) continue;
        const indice = Math.max(0, 11 + Math.floor((entrada - +hora) / 3600000));
        if (indice < barras.length) barras[indice].personas += Number(cuenta.total_personas || 0);
    }
    const maximo = Math.max(1, ...barras.map(b => b.personas));
    const resumen = barras.filter(b => b.personas).map(b => b.etiqueta + ' · ' + b.personas).join(', ');
    const titulo = 'Personas dentro por hora de llegada';
    return (
        <div className="inicio-mini inicio-llegadas" role="img" aria-label={titulo + ': ' + (resumen || 'Sin entradas registradas')}>
            {barras.map((b, i) => (
                <span key={i} title={titulo + ' · ' + b.etiqueta + ' · ' + b.personas}
                    style={{ height: b.personas ? (100 * b.personas / maximo) + '%' : '2px',
                        animationDelay: i * 25 + 'ms' }} data-vacia={!b.personas || undefined} />
            ))}
        </div>
    );
}

function DistribucionCaja({ efectivo, yape }: { efectivo: number; yape: number }) {
    const total = efectivo + yape;
    if (efectivo < 0 || yape < 0) return null;
    const porcentaje = total ? Math.round(1000 * efectivo / total) / 10 : 0;
    const titulo = total ? 'Efectivo ' + porcentaje + '% · Yape ' + (Math.round((100 - porcentaje) * 10) / 10) + '%' : 'Sin importes para rendir';
    return (
        <div className="inicio-mini inicio-distribucion" role="img" aria-label={titulo} title={titulo}>
            <div>
                {efectivo > 0 && <span style={{ flex: efectivo }} />}
                {yape > 0 && <span style={{ flex: yape, backgroundColor: 'var(--pago-yape)' }} />}
            </div>
        </div>
    );
}

export function InicioResumen({ metrics, nombre, cuentas }: { cuentas?: CuentaPresente[]; metrics: {productos_stock_bajo?:{id:number;nombre:string;stock:number}[]; ingresos_hoy?:IngresosCaja;[key:string]:unknown}; nombre?: string }) {
    const g = useTemaGrafico();
    const oscuro = g.esOscuro;
    const colorPago = (nombre: string, indice: number) => oscuro
        ? colorMedioOscuro(nombre)
        : g.categorica[indice % g.categorica.length];
    const suspendido = useOutletContext<{suspendido?:boolean}>()?.suspendido;
    const navigate = useNavigate();
    const hoy = format(new Date(), 'yyyy-MM-dd');
    const inicio = format(subDays(new Date(), 13), 'yyyy-MM-dd');
    const mes = hoy.slice(0, 7) + '-01';
    const desde = inicio < mes ? inicio : mes;
    const { data: ventas, isLoading, isError } = useQuery({
        queryKey: ['inicio-ventas', desde, hoy],
        queryFn: async ({ signal }) => (await api.get('/dashboard/ventas', { params: { inicio: desde, fin: hoy }, signal })).data.data as {id:number;fecha:string;total_ventas:number;total_transacciones:number;[campo:string]:string|number}[],
        refetchInterval: 30000,
    });
    const { data: graficos, isLoading: graficosLoading, isError: graficosError } = useQuery({
        queryKey: ['inicio-graficos', hoy],
        queryFn: async ({ signal }) => (await api.get('/dashboard/graficos', { signal })).data.data as { productos: {nombre:string;cantidad_vendida:number;total_generado:number}[]; horas: Array<{ hora: number; total: number }> },
        refetchInterval: 60000,
    });
    const filas = ventas ?? [];
    const dias = Array.from({ length: 14 }, (_, i) => {
        const fecha = format(subDays(new Date(), 13 - i), 'yyyy-MM-dd');
        return { fecha, etiqueta: fecha.slice(8), total: Number(filas.find((f: { fecha: string }) => f.fecha === fecha)?.total_ventas ?? 0) };
    });
    const hoyFila = filas.find((f: { fecha: string }) => f.fecha === hoy);
    const totalHoy = Number(hoyFila?.total_ventas ?? 0);
    const ventasMes = filas.filter((f: { fecha: string }) => String(f.fecha).startsWith(hoy.slice(0, 7))).reduce((sum: number, f: { total_ventas: number }) => sum + Number(f.total_ventas || 0), 0);
    // El informe se agrupa por día. La sesión puede incluir pagos de días anteriores.
    const pagosHoy = medios.map(([name, key]) => ({
        name, value: Number(hoyFila?.['total_' + key] ?? 0),
    })).filter(p => p.value > 0);
    const pagosSesion = oscuro && metrics.caja_abierta && !pagosHoy.length && !totalHoy
        ? medios.map(([name, key]) => ({
            name, value: Number(metrics.ingresos_hoy?.[key] ?? 0),
        })).filter(p => p.value > 0)
        : [];
    const deSesion = pagosSesion.length > 0 && !isLoading && !isError;
    const pagos = deSesion ? pagosSesion : pagosHoy;
    const totalPagos = pagos.reduce((suma, pago) => suma + pago.value, 0);
    const horas = Array.from({ length: 24 }, (_, hora) => ({ hora: String(hora).padStart(2, '0') + ':00', total: Number(graficos?.horas.find(h => Number(h.hora) === hora)?.total ?? 0) }));
    const productos = (graficos?.productos ?? []).slice(0, 5);
    const maxVenta = Math.max(1, ...productos.map(p => Number(p.total_generado)));
    const pico = horas.reduce((mayor, h) => h.total > mayor.total ? h : mayor);
    const stock = metrics.productos_stock_bajo ?? [];
    const hora = new Date().getHours();
    const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
    const fecha = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
    const efectivo = metrics?.caja_abierta && metrics?.ingresos_hoy?.efectivo !== undefined
        ? Number(metrics.ingresos_hoy.efectivo)
        : Number(hoyFila?.total_efectivo || metrics?.ingresos_hoy?.efectivo || 0);
    const yape = metrics?.caja_abierta && metrics?.ingresos_hoy?.yape !== undefined
        ? Number(metrics.ingresos_hoy.yape)
        : Number(hoyFila?.total_yape || metrics?.ingresos_hoy?.yape || 0);
    const totalRendir = efectivo + yape;

    const indicadores = [
        { label: 'Comprobantes de hoy', valor: formatCurrency(totalHoy), nota: String(Number(hoyFila?.total_transacciones || 0)) + ' comprobantes de hoy', icono: ReceiptText, acento: "turquesa", report: true, tendencia: true, ruta: '/ingresos/historial' },
        { label: 'Personas dentro', valor: String(metrics.personas_dentro || 0), nota: String(metrics.cuentas_activas || 0) + (Number(metrics.cuentas_activas) === 1 ? ' cuenta activa' : ' cuentas activas') + ' · Por hora de llegada', icono: Users, acento: "lavanda", ruta: '/ingresos' },
        { label: 'Comprobantes del mes', valor: formatCurrency(ventasMes), nota: 'Desde el primer día del mes', icono: BarChart3, acento: "azul", report: true, tendencia: true, ruta: '/reportes' },
        { label: 'En caja para rendir', valor: formatCurrency(totalRendir), nota: <><span className="inicio-efectivo">Efectivo {formatCurrency(efectivo)}</span> <span className="inicio-yape">Yape {formatCurrency(yape)}</span></>, icono: Wallet, acento: "dorado", report: true, tendencia: false, ruta: '/caja' },
    ];
    const tooltipOscuro = oscuro ? { cursor: { fill: g.cursor, stroke: g.cursor }, itemStyle: { color: g.tooltipTexto } } : {};
    const tooltip = { backgroundColor: g.tooltipFondo, borderColor: g.tooltipBorde, color: g.tooltipTexto, borderRadius: 'var(--radius-card)' };
    const vacio = (mensaje: string, cargando = isLoading, error = isError) => <div className={'flex items-center justify-center text-center text-sm text-sauna-ink-muted ' + (oscuro ? 'min-h-24 gap-2' : 'min-h-48')}>{oscuro && <ChartNoAxesColumn aria-hidden="true" className="size-5 shrink-0" />}{cargando ? 'Cargando información…' : error ? 'No se pudieron cargar los reportes.' : mensaje}</div>;
    return <div className="space-y-5">
        <section className="flex flex-wrap items-center justify-between gap-4">
            <div><h1 className="text-2xl font-bold tracking-tight text-sauna-ink">{saludo}{nombre ? ', ' + nombre.split(' ')[0] : ''}</h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-sauna-ink-secondary"><span className="first-letter:uppercase">{fecha}</span><span className={metrics.caja_abierta ? 'font-semibold text-sauna-green' : 'font-semibold text-sauna-warning'}>● {metrics.caja_abierta ? 'Caja abierta' : 'Caja cerrada'}</span></p></div>
            <div className="inicio-acciones flex flex-wrap gap-2">
                {([[Users, 'Nueva entrada', '/ingresos/nuevo'], [Wallet, 'Caja', '/caja'],
                    [Package, 'Productos', '/productos'], [BarChart3, 'Reportes', '/reportes']] as const)
                    .filter(([, , path]) => !suspendido || path !== '/ingresos/nuevo')
                    .map(([Icon, label, path]) => (
                        <Button key={path} variant={oscuro && path === '/ingresos/nuevo' ? 'primary' : 'secondary'}
                            data-acento={acentosAcciones[path]} className={oscuro ? undefined : accesosClaros[path]} onClick={() => navigate(path)} icon={<Icon className="h-4 w-4" />}>
                            {label}
                        </Button>
                    ))}
            </div>
        </section>
        <section className="inicio-indicadores grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Indicadores de operación">
            {indicadores.map(({ label, valor, nota, icono: Icon, acento, report, tendencia, ruta }, idx) => (
                <div key={label} data-acento={acento} onClick={() => navigate(ruta)}
                    style={{ animationDelay: `${idx * 60}ms` }}
                    className="animar-subir group relative overflow-hidden rounded-card border border-sauna-border bg-sauna-surface p-4 text-sauna-ink cursor-pointer hover:-translate-y-1 hover:shadow-lg hover:shadow-black/5">
                    <div className="relative flex items-center gap-2 text-sm font-semibold">
                        <span className="inicio-icono rounded-lg p-2 group-hover:scale-110">
                            <Icon className="size-4" aria-hidden="true" />
                        </span>
                        {label}
                    </div>
                    <Icon aria-hidden="true" className="inicio-ilustracion" strokeWidth={1.45} />
                    <p className="cifras relative mt-3 text-2xl font-bold">
                        {report && isLoading ? '…' : report && isError ? '—' : valor}
                    </p>
                    <p className="relative mt-1 text-sm text-sauna-ink-muted">
                        {report && isError ? 'Reporte no disponible' : nota}
                    </p>
                    {tendencia && !isLoading && !isError && dias.some(d => d.total) && <Tendencia dias={dias} />}
                    {ruta === '/ingresos' && <Llegadas cuentas={cuentas} />}
                    {ruta === '/caja' && !isLoading && !isError && <DistribucionCaja efectivo={efectivo} yape={yape} />}
                </div>
            ))}
        </section>
        <div className="grid gap-4 lg:grid-cols-3"><Card className="lg:col-span-2"><h2 className="font-bold text-sauna-ink">Comprobantes de los últimos 14 días</h2><p className="mt-1 text-sm text-sauna-ink-muted">Comprobantes por fecha de emisión; la sesión de caja puede abarcar varios días.</p>{isLoading || isError || !dias.some(d => d.total) ? vacio('No hay comprobantes registrados en los últimos 14 días.') : <div className="mt-4 h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={dias}><CartesianGrid vertical={false} stroke={g.rejilla} strokeOpacity={oscuro ? 0.55 : 1} strokeDasharray="3 3" /><XAxis dataKey="etiqueta" tick={{ fill: g.eje, fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: g.eje, fontSize: 11 }} axisLine={false} tickLine={false} width={55} /><Tooltip {...tooltipOscuro} contentStyle={tooltip} formatter={(v) => [formatCurrency(Number(v)), 'Ventas']} /><Bar dataKey="total" fill={g.serie} radius={[4, 4, 0, 0]}>{oscuro && dias.map(d => <Cell key={d.fecha} fillOpacity={d.fecha === hoy ? 1 : 0.6} />)}</Bar></BarChart></ResponsiveContainer></div>}{!isLoading && !isError && <details className="mt-3 text-sm text-sauna-ink-secondary"><summary className="cursor-pointer font-semibold">Ver tabla</summary><div className="mt-2 overflow-x-auto"><table className="w-full text-left"><thead><tr><th>Fecha</th><th className="text-right">Ventas</th></tr></thead><tbody>{dias.map(d => <tr key={d.fecha}><td>{d.fecha}</td><td className="text-right">{formatCurrency(d.total)}</td></tr>)}</tbody></table></div></details>}</Card>
            <Card>
                <h2 className="font-bold text-sauna-ink">{deSesion ? 'Pagos de la sesión abierta' : 'Cómo pagaron hoy'}</h2>
                <p className="mt-1 text-sm text-sauna-ink-muted">
                    {deSesion ? 'Hoy no hay pagos registrados. La sesión puede incluir otros días.' : 'Importes por medio de pago'}
                </p>
                {isLoading || isError ? vacio('') : !pagos.length ? (
                    oscuro ? <div className="flex flex-col items-center gap-3 py-5 text-center text-sm text-sauna-ink-muted">
                        <div aria-hidden="true" className="grid size-32 place-items-center rounded-full border-[16px] border-sauna-control">
                            {totalHoy ? '—' : formatCurrency(0)}
                        </div>
                        {totalHoy ? 'Sin desglose por medio de pago.' : 'Aún no hay pagos registrados hoy.'}
                    </div> : vacio('Aquí aparecerán los medios de pago del día.')
                ) : <>
                    <div className="relative h-44">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie {...(oscuro && { stroke: g.tooltipFondo })} data={pagos} dataKey="value" nameKey="name"
                                    innerRadius={oscuro ? 55 : 48} outerRadius={72}>
                                    {pagos.map((p, i) => <Cell key={p.name} fill={colorPago(p.name, i)} />)}
                                </Pie>
                                <Tooltip {...tooltipOscuro} contentStyle={tooltip} formatter={v => formatCurrency(Number(v))} />
                            </PieChart>
                        </ResponsiveContainer>
                        {oscuro && <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                            <span className="text-xs text-sauna-ink-muted">Total</span>
                            <strong className="max-w-24 text-sm wrap-anywhere">{formatCurrency(totalPagos)}</strong>
                        </div>}
                    </div>
                    <ul className="space-y-2 text-sm">
                        {pagos.map((p, i) => <li key={p.name} className="flex justify-between gap-2">
                            <span className="flex items-center gap-2 text-sauna-ink-secondary">
                                <span className="size-2 rounded-full" style={{ background: colorPago(p.name, i) }} />
                                {p.name}
                            </span>
                            <strong className="text-sauna-ink">{formatCurrency(p.value)}</strong>
                        </li>)}
                    </ul>
                </>}
            </Card>
        </div>
        <div className="grid gap-4 lg:grid-cols-3"><Card className="lg:col-span-2"><h2 className="font-bold text-sauna-ink">Comprobantes de hoy por hora</h2><p className="mt-1 text-sm text-sauna-ink-muted">Identifica las horas de mayor movimiento</p>
            {oscuro && !graficosLoading && !graficosError && pico.total > 0 &&
                <p className="mt-3 flex items-center gap-2 text-sm text-sauna-brand">
                    <Clock3 aria-hidden="true" size={16} /> Hora de mayor venta · {pico.hora} · {formatCurrency(pico.total)}
                </p>}
            {graficosLoading || graficosError || !horas.some(h => h.total) ? vacio('Los comprobantes del día aparecerán aquí por hora.', graficosLoading, graficosError) : <div className="mt-4 h-56"><ResponsiveContainer width="100%" height="100%"><AreaChart data={horas}><CartesianGrid vertical={false} stroke={g.rejilla} strokeOpacity={oscuro ? 0.55 : 1} strokeDasharray="3 3" /><XAxis dataKey="hora" interval={3} tick={{ fill: g.eje, fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: g.eje, fontSize: 11 }} axisLine={false} tickLine={false} width={55} /><Tooltip {...tooltipOscuro} contentStyle={tooltip} formatter={(v) => [formatCurrency(Number(v)), 'Ventas']} /><Area dataKey="total" stroke={g.serie} fill={g.serie} fillOpacity={0.15} /></AreaChart></ResponsiveContainer></div>}{!graficosLoading && !graficosError && <details className="mt-3 text-sm text-sauna-ink-secondary"><summary className="cursor-pointer font-semibold">Ver tabla</summary><div className="mt-2 max-h-48 overflow-auto"><table className="w-full text-left"><thead><tr><th>Hora</th><th className="text-right">Ventas</th></tr></thead><tbody>{horas.map(h => <tr key={h.hora}><td>{h.hora}</td><td className="text-right">{formatCurrency(h.total)}</td></tr>)}</tbody></table></div></details>}</Card>
            <Card><h2 className="font-bold text-sauna-ink">Ahora mismo</h2><div className="inicio-estado mt-4 divide-y divide-sauna-border">{[[String(metrics.personas_dentro || 0) + (Number(metrics.personas_dentro) === 1 ? ' persona dentro' : ' personas dentro'), String(metrics.servicios_activos || 0) + ' servicios activos', '/ingresos'], [metrics.caja_abierta ? 'Caja abierta' : 'Caja cerrada', 'Ver estado de caja', '/caja'], [String(metrics.alertas_stock || 0) + ' productos con stock bajo', 'Revisar inventario', '/productos'], ['Ventas y comprobantes', 'Consultar movimientos', '/ingresos/historial']].map(([titulo, detalle, ruta], i) => {
                const Icono = [Users, Wallet, Package, ReceiptText][i];
                return <button key={ruta} onClick={() => navigate(ruta)} className="flex w-full flex-col gap-1 py-3 text-left hover:text-sauna-green focus-visible:outline-2 focus-visible:outline-sauna-green">
                    {oscuro && <Icono aria-hidden="true" className="size-5 text-sauna-brand" />}
                    <span className="text-sm font-semibold">{titulo}{!oscuro && ' →'}</span>
                    <span className="text-sm text-sauna-ink-muted">{detalle}</span>
                    {oscuro && <ArrowUpRight aria-hidden="true" className="size-4 text-sauna-ink-muted" />}
                </button>
            })}</div></Card></div>
        <div className="grid gap-4 lg:grid-cols-3"><Card className="lg:col-span-2"><h2 className="font-bold text-sauna-ink">Lo más vendido hoy</h2><p className="mt-1 text-sm text-sauna-ink-muted">Productos registrados en comprobantes de hoy</p>{graficosLoading || graficosError || !productos.length ? vacio('Aquí aparecerán los productos más vendidos.', graficosLoading, graficosError) : <ul className="inicio-ranking mt-4 space-y-3">{productos.map((p: { nombre: string; cantidad_vendida: number; total_generado: number }) => <li key={p.nombre} className="flex justify-between gap-3 border-b border-sauna-border pb-3 text-sm last:border-0"><span className="font-semibold text-sauna-ink">{p.nombre}</span><span className="text-sauna-ink-secondary">{p.cantidad_vendida} unidades · {formatCurrency(Number(p.total_generado))}</span>
                {oscuro && <span aria-hidden="true" className="col-span-full h-1.5 overflow-hidden rounded-full bg-sauna-control">
                    <span className="block h-full rounded-full bg-sauna-brand" style={{ width: 100 * Math.max(0, Number(p.total_generado)) / maxVenta + '%' }} />
                </span>}
            </li>)}</ul>}</Card>
            <Card><h2 className="font-bold text-sauna-ink">Por reponer</h2>{stock.length ? <ul className="mt-4 space-y-3">{stock.slice(0, 6).map((p: { id: number; nombre: string; stock: number }) => <li key={p.id} className="flex justify-between gap-3 text-sm"><span className="text-sauna-ink">{p.nombre}</span><span className="inicio-stock whitespace-nowrap font-semibold text-sauna-warning">{p.stock} disp.</span></li>)}</ul> : <p className="mt-4 text-sm text-sauna-ink-muted">No hay productos por debajo de su stock mínimo.</p>}<Button variant="ghost" className="mt-4 self-start" onClick={() => navigate('/productos')}>Ver productos →</Button></Card></div>
    </div>;
}
