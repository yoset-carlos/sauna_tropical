import { GRAFICO_OSCURO } from '../../theme/paleta';
// frontend/src/components/reportes/VentasChart.tsx
import { useMemo } from 'react';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
} from 'recharts';
import { format, parseISO, eachDayOfInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import { useTemaGrafico } from '../../theme/useTemaGrafico';

interface Props {
    data: Record<string,string>[];
    inicio?: string;
    fin?: string;
    detalleMovimientos?: {fecha:string;created_at:string;total:number;monto_efectivo:number;monto_yape:number}[];
    metrica?: 'recaudacion' | 'canales' | 'balance';
}

export function VentasChart({
    data,
    inicio,
    fin,
    detalleMovimientos = [],
    metrica = 'recaudacion',
}: Props) {
    const g = useTemaGrafico();

    const isSingleDay = useMemo(() => {
        if (!inicio || !fin) return false;
        return inicio === fin;
    }, [inicio, fin]);

    const chartData = useMemo(() => {
        // Caso 1: Rango de 1 solo día (por ejemplo: Hoy o Ayer)
        // Desglosar por horas de 08:00 a 23:00 usando el detalle de comprobantes
        if (isSingleDay) {
            const horas = Array.from({ length: 16 }, (_, i) => i + 8);
            return horas.map((h) => {
                const horaStr = `${String(h).padStart(2, '0')}:00`;
                const movs = (detalleMovimientos || []).filter((m: { fecha: string }) => {
                    if (!m.fecha) return false;
                    const d = new Date(m.fecha);
                    return d.getHours() === h;
                });

                const total = movs.reduce((sum: number, m: { total: number }) => sum + (parseFloat(String(m.total)) || 0), 0);
                const efectivo = movs.reduce((sum: number, m: { monto_efectivo: number }) => sum + (parseFloat(String(m.monto_efectivo)) || 0), 0);
                const digital = movs.reduce((sum: number, m: { monto_yape: number }) => sum + (parseFloat(String(m.monto_yape)) || 0), 0);

                return {
                    fecha: horaStr,
                    etiqueta: horaStr,
                    total_ventas: total,
                    recaudacion_total: total,
                    total_efectivo: efectivo,
                    total_yape: digital,
                    balance_neto: total,
                    isHourly: true,
                };
            });
        }

        // Caso 2: Rango de fechas múltiples (semana, mes, 30 días, personalizado)
        // Generar una secuencia continua completa según el filtro aplicado
        if (inicio && fin) {
            try {
                const start = parseISO(inicio);
                const end = parseISO(fin);
                const diasIntervalo = eachDayOfInterval({ start, end });

                const dataMap = new Map<string, Record<string,string>>();
                (data || []).forEach((d) => {
                    if (d.fecha) dataMap.set(d.fecha, d);
                });

                return diasIntervalo.map((dia) => {
                    const diaStr = format(dia, 'yyyy-MM-dd');
                    const item = dataMap.get(diaStr);

                    const totalVentas = item ? parseFloat(String(item.total_ventas)) || 0 : 0;
                    const otrosIngresos = item ? parseFloat(String(item.otros_ingresos)) || 0 : 0;
                    const recaudacion = totalVentas + otrosIngresos;
                    const efectivo = item ? parseFloat(String(item.total_efectivo)) || 0 : 0;
                    const yape = item ? parseFloat(String(item.total_yape)) || 0 : 0;
                    const balance = item ? parseFloat(String(item.balance_neto)) || 0 : 0;
                    const transacciones = item ? parseInt(String(item.total_transacciones)) || 0 : 0;

                    return {
                        fecha: diaStr,
                        etiqueta: diaStr,
                        total_ventas: totalVentas,
                        recaudacion_total: recaudacion,
                        total_efectivo: efectivo,
                        total_yape: yape,
                        balance_neto: balance,
                        total_transacciones: transacciones,
                        isHourly: false,
                    };
                });
            } catch {
                // Fallback en caso de formato de fecha inesperado
            }
        }

        // Fallback básico si no hay inicio/fin
        if (!data || data.length === 0) return [];
        return data.map((item) => ({
            ...item,
            fecha: item.fecha,
            etiqueta: item.fecha,
            total_ventas: parseFloat(String(item.total_ventas)) || 0,
            recaudacion_total: (parseFloat(String(item.total_ventas)) || 0) + (parseFloat(String(item.otros_ingresos)) || 0),
            total_efectivo: parseFloat(String(item.total_efectivo)) || 0,
            total_yape: parseFloat(String(item.total_yape)) || 0,
            balance_neto: parseFloat(String(item.balance_neto)) || 0,
            isHourly: false,
        }));
    }, [data, inicio, fin, isSingleDay, detalleMovimientos]);

    if (!chartData || chartData.length === 0) {
        return (
            <div className="flex h-full items-center justify-center text-sauna-ink-muted">
                <p className="text-sm font-medium">No hay datos disponibles para el periodo seleccionado</p>
            </div>
        );
    }

    return (
        <div className="h-full min-h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                        <linearGradient id="colorRecaudacion" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={g.serie} stopOpacity={0.25} />
                            <stop offset="95%" stopColor={g.serie} stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorEfectivo" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={g.esOscuro ? GRAFICO_OSCURO.categorica.Efectivo : '#10B981'} stopOpacity={0.25} />
                            <stop offset="95%" stopColor={g.esOscuro ? GRAFICO_OSCURO.categorica.Efectivo : '#10B981'} stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorYape" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={g.esOscuro ? GRAFICO_OSCURO.categorica.Yape : '#8B5CF6'} stopOpacity={0.25} />
                            <stop offset="95%" stopColor={g.esOscuro ? GRAFICO_OSCURO.categorica.Yape : '#8B5CF6'} stopOpacity={0} />
                        </linearGradient>
                    </defs>

                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={g.rejilla} />

                    <XAxis
                        dataKey="fecha"
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(val) => {
                            if (isSingleDay) return val;
                            try {
                                return format(parseISO(val), 'dd MMM', { locale: es });
                            } catch {
                                return val;
                            }
                        }}
                        stroke={g.eje}
                        tickMargin={12}
                        tick={{ fontSize: 11, fontWeight: 500 }}
                        minTickGap={20}
                    />

                    <YAxis
                        axisLine={false}
                        tickLine={false}
                        stroke={g.eje}
                        tickFormatter={(val) => `S/ ${val}`}
                        tick={{ fontSize: 11, fontWeight: 500 }}
                    />

                    <Tooltip
                        cursor={{ stroke: g.serie, strokeWidth: 1, strokeDasharray: '3 3' }}
                        contentStyle={{
                            borderRadius: 'var(--radius-card)',
                            border: `1px solid ${g.tooltipBorde}`,
                            backgroundColor: g.tooltipFondo,
                            color: g.tooltipTexto,
                            boxShadow: 'var(--sauna-sombra-menu)',
                            fontSize: '12px',
                            fontWeight: 600,
                            padding: '10px 14px',
                        }}
                        labelFormatter={(val) => {
                            if (isSingleDay) return `Hora: ${val}`;
                            try {
                                return format(parseISO(val), 'EEEE dd MMMM yyyy', { locale: es });
                            } catch {
                                return val;
                            }
                        }}
                        formatter={(val, name) => {
                            const etiqueta =
                                name === 'total_efectivo'
                                    ? 'Efectivo'
                                    : name === 'total_yape'
                                    ? 'Digital (Yape)'
                                    : name === 'balance_neto'
                                    ? 'Balance Neto'
                                    : 'Recaudación';
                            return [`S/ ${Number(val).toFixed(2)}`, etiqueta];
                        }}
                    />

                    {metrica === 'canales' ? (
                        <>
                            <Area
                                type="monotone"
                                dataKey="total_efectivo"
                                name="total_efectivo"
                                stroke={g.esOscuro ? GRAFICO_OSCURO.categorica.Efectivo : '#10B981'}
                                strokeWidth={2}
                                fillOpacity={1}
                                fill="url(#colorEfectivo)"
                                animationDuration={300}
                            />
                            <Area
                                type="monotone"
                                dataKey="total_yape"
                                name="total_yape"
                                stroke={g.esOscuro ? GRAFICO_OSCURO.categorica.Yape : '#8B5CF6'}
                                strokeWidth={2}
                                fillOpacity={1}
                                fill="url(#colorYape)"
                                animationDuration={300}
                            />
                        </>
                    ) : metrica === 'balance' ? (
                        <Area
                            type="monotone"
                            dataKey="balance_neto"
                            name="balance_neto"
                            stroke={g.esOscuro ? g.serie : '#0D9488'}
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorRecaudacion)"
                            animationDuration={300}
                        />
                    ) : (
                        <Area
                            type="monotone"
                            dataKey="recaudacion_total"
                            name="recaudacion_total"
                            stroke={g.serie}
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorRecaudacion)"
                            animationDuration={300}
                        />
                    )}
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}
