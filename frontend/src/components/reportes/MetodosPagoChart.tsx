// frontend/src/components/reportes/MetodosPagoChart.tsx
import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
} from 'recharts';
import { useTemaGrafico } from '../../theme/useTemaGrafico';

interface Props {
    data: any[];
}

export function MetodosPagoChart({ data }: Props) {
    const g = useTemaGrafico();

    if (!data || data.length === 0) {
        return (
            <div className="h-full flex flex-col items-center justify-center text-sauna-ink-muted">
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
                        animationDuration={250}
                    >
                        {chartData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={g.categorica[index % g.categorica.length]} cornerRadius={4} />
                        ))}
                    </Pie>
                    <Tooltip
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
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
}
