
import { createContext, useContext, useState, useEffect, useRef, type ReactNode } from 'react';
import api from '../api/axios.config';
import { NotificacionReservaModal } from '../components/timers/NotificacionReservaModal';

// Interface definition
export interface TimerActivo {
    id: number;
    consumo_id: number;
    producto_nombre: string;
    cliente_nombre: string;
    hora_inicio: string;
    hora_fin_estimada: string;
    segundos_restantes: number;
    minutos_restantes: number;
    vencido: boolean;
    alerta_amarilla: boolean;
    alerta_roja: boolean;
    estado: string;
}

interface TimerContextType {
    timers: TimerActivo[];
    loading: boolean;
    refreshTimers: () => Promise<void>;
}

const TimerContext = createContext<TimerContextType | undefined>(undefined);

export function TimerProvider({ children }: { children: ReactNode }) {
    const [timers, setTimers] = useState<TimerActivo[]>([]);
    const [loading, setLoading] = useState(true);

    // Notification State
    const [showNotificacion, setShowNotificacion] = useState(false);
    const [notificacionData, setNotificacionData] = useState<{
        tipo: '10min' | '5min' | '1min';
        producto: string;
        cliente: string;
        horaFin: string;
        minutosRestantes: number;
    } | null>(null);

    // Track notified timers to avoid repeats
    const notified10min = useRef<Set<number>>(new Set());
    const notified5min = useRef<Set<number>>(new Set());
    const notified1min = useRef<Set<number>>(new Set());

    const fetchTimers = async () => {
        try {
            const res = await api.get('/timers/activos');
            if (res.data && Array.isArray(res.data.data)) {
                const newTimers: TimerActivo[] = res.data.data;
                processNotifications(newTimers);

                const sorted = newTimers.sort((a, b) => a.segundos_restantes - b.segundos_restantes);
                setTimers(sorted);
            }
        } catch (error) {
            console.error('Error fetching active timers', error);
        } finally {
            setLoading(false);
        }
    };

    const processNotifications = (currentTimers: TimerActivo[]) => {
        currentTimers.forEach(timer => {
            if (timer.estado === 'PENDIENTE') return;

            const mins = timer.minutos_restantes;
            const cliente = timer.cliente_nombre || 'Cliente';
            const producto = timer.producto_nombre;
            const horaFin = timer.hora_fin_estimada.substring(11, 16);

            // 1 Minute Warning (Highest Priority check first)
            if (mins <= 1 && mins > 0 && !notified1min.current.has(timer.id)) {
                triggerNotification('1min', producto, cliente, horaFin, mins);
                notified1min.current.add(timer.id);
                // Also mark others as notified to prevent back-to-back if we jumped intervals
                notified5min.current.add(timer.id);
                notified10min.current.add(timer.id);
                return;
            }

            // 5 Minute Warning
            if (mins <= 5 && mins > 1 && !notified5min.current.has(timer.id)) {
                triggerNotification('5min', producto, cliente, horaFin, mins);
                notified5min.current.add(timer.id);
                notified10min.current.add(timer.id);
                return;
            }

            // 10 Minute Warning
            if (mins <= 10 && mins > 5 && !notified10min.current.has(timer.id)) {
                triggerNotification('10min', producto, cliente, horaFin, mins);
                notified10min.current.add(timer.id);
            }

            // Reset notifications if time was extended
            if (mins > 10) {
                notified10min.current.delete(timer.id);
                notified5min.current.delete(timer.id);
                notified1min.current.delete(timer.id);
            }
        });
    };

    const triggerNotification = (
        tipo: '10min' | '5min' | '1min',
        producto: string,
        cliente: string,
        horaFin: string,
        minutosRestantes: number
    ) => {
        setNotificacionData({
            tipo,
            producto,
            cliente,
            horaFin,
            minutosRestantes
        });
        setShowNotificacion(true);
    };

    useEffect(() => {
        fetchTimers();
        const interval = setInterval(fetchTimers, 15000); // Poll every 15s
        return () => clearInterval(interval);
    }, []);

    return (
        <TimerContext.Provider value={{ timers, loading, refreshTimers: fetchTimers }}>
            {children}
            {/* Global Notification Modal */}
            <NotificacionReservaModal
                isOpen={showNotificacion}
                onClose={() => setShowNotificacion(false)}
                tipoAlerta={notificacionData?.tipo || '10min'}
                productoNombre={notificacionData?.producto || ''}
                clienteNombre={notificacionData?.cliente || ''}
                horaFinEstimada={notificacionData?.horaFin || ''}
                minutosRestantes={notificacionData?.minutosRestantes || 0}
            />
        </TimerContext.Provider>
    );
}

export function useTimers() {
    const context = useContext(TimerContext);
    if (!context) {
        throw new Error('useTimers must be used within a TimerProvider');
    }
    return context;
}
