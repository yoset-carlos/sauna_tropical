import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios.config';
import { NotificacionReservaModal } from '../components/timers/NotificacionReservaModal';

import { TimerContext, TIMER_QUERY_KEY, segundosRestantes, type TimerActivo } from './TimerContext';
type Aviso = { key: string; tipo: '10min' | '5min' | '1min'; producto: string; cliente: string; horaFin: string; minutos: number };

function AvisosTimers({ timers }: { timers: TimerActivo[] }) {
    const [cola, setCola] = useState<Aviso[]>([]);
    const notificados = useRef(new Set<string>());

    useEffect(() => {
        const comprobarAvisos = () => {
            const ahora = Date.now();
            const nuevos: Aviso[] = [];
            for (const timer of timers) {
                if (timer.estado === 'PENDIENTE') continue;
                const minutos = Math.ceil(segundosRestantes(timer, ahora) / 60);
                const tipo = minutos <= 1 && minutos > 0 ? '1min' : minutos <= 5 && minutos > 1 ? '5min' : minutos <= 10 && minutos > 5 ? '10min' : null;
                if (!tipo) continue;
                const base = `${timer.id}:${timer.fin_epoch_ms}`;
                const key = `${base}:${tipo}`;
                if (notificados.current.has(key)) continue;
                notificados.current.add(key);
                if (tipo === '1min') notificados.current.add(`${base}:5min`);
                if (tipo !== '10min') notificados.current.add(`${base}:10min`);
                nuevos.push({ key, tipo, producto: timer.producto_nombre, cliente: timer.cliente_nombre || 'Cliente', horaFin: timer.hora_fin_estimada?.substring(11, 16) ?? '', minutos });
            }
            if (nuevos.length) setCola(actual => [...actual, ...nuevos]);
        };
        const inicial = window.setTimeout(comprobarAvisos, 0);
        const intervalo = window.setInterval(comprobarAvisos, 1000);
        document.addEventListener('visibilitychange', comprobarAvisos);
        return () => {
            window.clearTimeout(inicial);
            window.clearInterval(intervalo);
            document.removeEventListener('visibilitychange', comprobarAvisos);
        };
    }, [timers]);

    const aviso = cola[0];
    return <NotificacionReservaModal isOpen={!!aviso} onClose={() => setCola(actual => actual.slice(1))}
        tipoAlerta={aviso?.tipo ?? '10min'} productoNombre={aviso?.producto ?? ''} clienteNombre={aviso?.cliente ?? ''}
        horaFinEstimada={aviso?.horaFin ?? ''} minutosRestantes={aviso?.minutos ?? 0} />;
}

export function TimerProvider({ children, activo = true }: { children: ReactNode, activo?: boolean }) {
    const queryClient = useQueryClient();
    const { data, isLoading } = useQuery({
        enabled: activo,
        queryKey: TIMER_QUERY_KEY,
        queryFn: async ({ signal }) => {
            const inicio = Date.now();
            const res = await api.get('/timers/operativos', { signal });
            const recibido = Date.now();
            return (res.data.data as TimerActivo[]).map(timer => ({ ...timer, desfase_ms: timer.servidor_epoch_ms - (inicio + recibido) / 2 }));
        },
        refetchInterval: 5000,
        refetchIntervalInBackground: true,
        refetchOnWindowFocus: true,
        retry: 1,
    });
    const timers = useMemo(() => [...(activo && data ? data : [])].sort((a, b) => a.segundos_restantes - b.segundos_restantes), [activo, data]);
    const timersPorIngreso = useMemo(() => {
        const grupos = new Map<number, TimerActivo[]>();
        for (const timer of timers) {
            const id = Number(timer.ingreso_id);
            grupos.set(id, [...(grupos.get(id) ?? []), timer]);
        }
        return grupos;
    }, [timers]);
    const value = useMemo(() => ({ timers, timersPorIngreso, loading: isLoading,
        refreshTimers: async () => { await queryClient.invalidateQueries({ queryKey: TIMER_QUERY_KEY }); },
    }), [timers, timersPorIngreso, isLoading, queryClient]);
    return <TimerContext.Provider value={value}>{children}<AvisosTimers timers={timers} /></TimerContext.Provider>;
}
