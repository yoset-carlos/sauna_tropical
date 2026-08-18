// frontend/src/components/reportes/MetodosPagoChart.tsx
import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
} from 'recharts';

interface Props {
    data: any[];
}

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

export function MetodosPagoChart({ data }: Props) {
    if (!data || data.length === 0) {
        return (
            <div className="h-full flex flex-col items-center justify-center text-stone-400">
                <p className="font-bold text-xs uppercase tracking-widest">No hay datos</p>
            </div>
        );
    }

    const chartData = data.filter(item => parseFloat(item.monto) > 0);

    return (
        <div className="w-full h-full min-h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="monto"
                        nameKey="metodo"
                        animationDuration={1500}
                    >
                        {chartData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} cornerRadius={4} />
                        ))}
                    </Pie>
                    <Tooltip
                        contentStyle={{
                            borderRadius: '12px',
                            border: 'none',
                            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                            fontSize: '10px',
                            fontWeight: 'bold'
                        }}
                        formatter={(val: any) => [`S/ ${Number(val).toFixed(2)}`, 'TOTAL']}
                    />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
}
