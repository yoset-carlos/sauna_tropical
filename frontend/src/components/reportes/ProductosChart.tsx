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

interface Props {
    data: any[];
    dataKeyName: string;
    dataKeyValue: string;
    color?: string;
}

export function ProductosChart({ data, dataKeyName, dataKeyValue, color = "#10b981" }: Props) {
    if (!data || data.length === 0) {
        return (
            <div className="h-full flex flex-col items-center justify-center text-stone-400">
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
                        tick={{ fontSize: 10, fontWeight: 800, fill: '#57534e' }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <Tooltip
                        cursor={{ fill: '#f5f5f4', opacity: 0.4 }}
                        contentStyle={{
                            borderRadius: '12px',
                            border: 'none',
                            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                            fontSize: '10px',
                            fontWeight: 'bold'
                        }}
                        formatter={(val: any) => [`S/ ${Number(val).toFixed(2)}`, 'TOTAL']}
                    />
                    <Bar dataKey={dataKeyValue} radius={[0, 10, 10, 0]} barSize={12}>
                        {sortedData.map((_, index) => (
                            <Cell
                                key={`cell-${index}`}
                                fill={index === 0 ? '#10b981' : index === 1 ? '#34d399' : '#a7f3d0'}
                            />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
