// frontend/src/components/reportes/VentasChart.tsx
import {
    useMemo
} from 'react';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { useTemaGrafico } from '../../theme/useTemaGrafico';

interface Props {
    data: any[];
}

export function VentasChart({ data }: Props) {
    const g = useTemaGrafico();

    const chartData = useMemo(() => {
        if (!data) return [];
        return data.map(item => ({
            ...item,
            total_ventas: parseFloat(item.total_ventas) || 0,
            total_efectivo: parseFloat(item.total_efectivo) || 0,
            total_yape: parseFloat(item.total_yape) || 0,
        }));
    }, [data]);

    if (!chartData || chartData.length === 0) {
        return (
            <div className="h-full flex flex-col items-center justify-center text-sauna-ink-muted">
                <p className="font-bold text-xs uppercase tracking-widest">No hay datos disponibles</p>
            </div>
        );
    }

    return (
        <div className="w-full h-full min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                        <linearGradient id="colorVentas" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={g.serie} stopOpacity={0.15} />
                            <stop offset="95%" stopColor={g.serie} stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={g.rejilla} />
                    <XAxis
                        dataKey="fecha"
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(val) => {
                            try {
                                return format(parseISO(val), 'dd MMM', { locale: es });
                            } catch (e) {
                                return val;
                            }
                        }}
                        stroke={g.eje}
                        tickMargin={15}
                        tick={{ fontSize: 10, fontWeight: 700 }}
                        minTickGap={30}
                    />
                    <YAxis
                        axisLine={false}
                        tickLine={false}
                        stroke={g.eje}
                        tickFormatter={(val) => `S/ ${val}`}
                        tick={{ fontSize: 10, fontWeight: 700 }}
                    />
                    <Tooltip
                        cursor={{ stroke: g.serie, strokeWidth: 1, strokeDasharray: '4 4' }}
                        contentStyle={{
                            borderRadius: 'var(--radius-card)',
                            border: `1px solid ${g.tooltipBorde}`,
                            backgroundColor: g.tooltipFondo,
                            color: g.tooltipTexto,
                            boxShadow: 'var(--sauna-sombra-menu)',
                            fontSize: '11px',
                            fontWeight: 'bold',
                            padding: '12px'
                        }}
                        labelFormatter={(val) => {
                            try {
                                return format(parseISO(val), 'EEEE, dd MMMM yyyy', { locale: es }).toUpperCase();
                            } catch (e) {
                                return val;
                            }
                        }}
                        formatter={(val: any) => [`S/ ${Number(val).toFixed(2)}`, 'RECAUDACIÓN']}
                    />
                    <Area
                        type="monotone"
                        dataKey="total_ventas"
                        stroke={g.serie}
                        strokeWidth={4}
                        fillOpacity={1}
                        fill="url(#colorVentas)"
                        animationDuration={250}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}
