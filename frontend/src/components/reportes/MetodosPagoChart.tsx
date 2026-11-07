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
            <div className="flex h-full items-center justify-center text-sauna-ink-muted">
                <p className="text-sm font-medium">No hay datos</p>
            </div>
        );
    }

    const chartData = data.filter(item => parseFloat(item.monto) > 0);

    return (
        <div className="h-full min-h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="monto"
                        nameKey="metodo"
                        animationDuration={200}
                    >
                        {chartData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={g.categorica[index % g.categorica.length]} cornerRadius={2} />
                        ))}
                    </Pie>
                    <Tooltip
                        contentStyle={{
                            borderRadius: 'var(--radius-card)',
                            border: `1px solid ${g.tooltipBorde}`,
                            backgroundColor: g.tooltipFondo,
                            color: g.tooltipTexto,
                            boxShadow: 'var(--sauna-sombra-menu)',
                            fontSize: '12px',
                            fontWeight: 600,
                            padding: '10px'
                        }}
                        formatter={(val: any) => [`S/ ${Number(val).toFixed(2)}`, 'Total']}
                    />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
}
