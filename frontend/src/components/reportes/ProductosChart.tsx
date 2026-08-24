// frontend/src/components/reportes/ProductosChart.tsx
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    Cell
} from 'recharts';
import { useTemaGrafico } from '../../theme/useTemaGrafico';

interface Props {
    data: any[];
    dataKeyName: string;
    dataKeyValue: string;
}

export function ProductosChart({ data, dataKeyName, dataKeyValue }: Props) {
    const g = useTemaGrafico();

    if (!data || data.length === 0) {
        return (
            <div className="h-full flex flex-col items-center justify-center text-sauna-ink-muted">
                <p className="font-bold text-xs uppercase tracking-widest">No hay datos</p>
            </div>
        );
    }

    // Sort data descending
    const sortedData = [...data]
        .sort((a, b) => b[dataKeyValue] - a[dataKeyValue])
        .slice(0, 5); // Solo top 5 para que se vea limpio

    return (
        <div className="w-full h-full min-h-[150px]">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={sortedData} margin={{ left: -20, right: 30, top: 0, bottom: 0 }}>
                    <XAxis type="number" hide />
                    <YAxis
                        dataKey={dataKeyName}
                        type="category"
                        width={100}
                        tick={{ fontSize: 10, fontWeight: 800, fill: g.eje }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <Tooltip
                        cursor={{ fill: g.cursor, opacity: 0.4 }}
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
                        formatter={(val: any) => [`S/ ${Number(val).toFixed(2)}`, 'TOTAL']}
                    />
                    <Bar dataKey={dataKeyValue} radius={[0, 10, 10, 0]} barSize={12}>
                        {sortedData.map((_, index) => (
                            <Cell
                                key={`cell-${index}`}
                                fill={g.rampaVerde[index] ?? g.rampaVerde[g.rampaVerde.length - 1]}
                            />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
