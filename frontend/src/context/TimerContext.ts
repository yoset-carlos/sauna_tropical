import { createContext, useContext } from 'react';
export interface TimerActivo {
    id: number;
    ingreso_id: number;
    consumo_id: number;
    producto_nombre: string;
    cliente_nombre: string;
    hora_inicio: string | null;
    hora_fin_estimada: string | null;
    segundos_restantes: number;
    minutos_restantes: number;
    vencido: boolean;
    alerta_amarilla: boolean;
    alerta_roja: boolean;
    estado: string;
    servidor_epoch_ms: number;
    creado_epoch_ms: number | null;
    fin_epoch_ms: number | null;
    desfase_ms: number;
}

export const TIMER_QUERY_KEY = ['timers', 'operativos'] as const;
export function segundosRestantes(timer: TimerActivo, ahora = Date.now()): number {
    if (timer.estado === 'PENDIENTE' || timer.fin_epoch_ms == null) return timer.segundos_restantes;
    return Math.max(0, Math.ceil((timer.fin_epoch_ms - (ahora + timer.desfase_ms)) / 1000));
}

interface TimerContextType {
    timers: TimerActivo[];
    timersPorIngreso: Map<number, TimerActivo[]>;
    loading: boolean;
    refreshTimers: () => Promise<void>;
}
export const TimerContext = createContext<TimerContextType | undefined>(undefined);

export function useTimers() {
    const context = useContext(TimerContext);
    if (!context) throw new Error('useTimers must be used within a TimerProvider');
    return context;
}
