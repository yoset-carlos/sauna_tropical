import { colorMedioOscuro } from '../../theme/paleta';
// frontend/src/components/reportes/MetodosPagoChart.tsx
import { useMemo } from 'react';
import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
} from 'recharts';
import { useTemaGrafico } from '../../theme/useTemaGrafico';

interface Props {
    data: Record<string,string>[];
}

export function MetodosPagoChart({ data }: Props) {
    const g = useTemaGrafico();

    const chartData = useMemo(() => {
        if (!data || data.length === 0) return [];
        return data
            .map((item) => ({
                metodo: item.metodo || item.name || 'Otro',
                monto: parseFloat(String(item.monto ?? item.value ?? 0)),
            }))
            .filter((item) => item.monto > 0);
    }, [data]);

    if (!chartData || chartData.length === 0) {
        return (
            <div className="flex h-full items-center justify-center text-sauna-ink-muted">
                <p className="text-sm font-medium">No hay datos</p>
            </div>
        );
    }

    return (
        <div className="h-full min-h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="monto"
                        nameKey="metodo"
                        animationDuration={300}
                    >
                        {chartData.map((item, index) => (
                            <Cell key={`cell-${index}`} fill={g.esOscuro ? colorMedioOscuro(item.metodo) : g.categorica[index % g.categorica.length]} />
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
                        formatter={(val) => [`S/ ${Number(val).toFixed(2)}`, 'Total']}
                    />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
}
