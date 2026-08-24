// frontend/src/components/timers/ServicioTimer.tsx
import { useState, useEffect, useRef } from 'react';
import { Timer, AlertTriangle, AlertCircle, Play } from 'lucide-react';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';

interface TimerData {
    id: number;
    consumo_id: number;
    producto_nombre: string;
    hora_inicio: string | null;
    hora_fin_estimada: string | null;
    segundos_restantes: number;
    minutos_restantes: number;
    vencido: boolean;
    alerta_amarilla: boolean;
    alerta_roja: boolean;
    estado: string;
}

interface Props {
    consumoId: number;
    showLabel?: boolean;
    onExpire?: () => void;
    onClick?: () => void;
    className?: string;
}

export function ServicioTimer({ consumoId, showLabel = true, onExpire, onClick, className = '' }: Props) {
    const [status, setStatus] = useState<TimerData | null>(null);
    const [timeLeft, setTimeLeft] = useState<number>(0);
    const timerRef = useRef<any>(null);
    const [isStarting, setIsStarting] = useState(false);

    const fetchStatus = async () => {
        try {
            const res = await api.get(`/consumos/timer?id=${consumoId}`);
            const data = res.data.data;
            setStatus(data);
            setTimeLeft(data.segundos_restantes);

            if (data.vencido && onExpire) {
                onExpire();
            }
        } catch (error) {
            console.error('Error fetching timer status', error);
        }
    };

    const handleStart = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isStarting || !status || status.estado !== 'PENDIENTE') return;

        setIsStarting(true);
        try {
            await api.post('/consumos/iniciar-servicio', { consumo_id: consumoId });
            toast.success('Servicio iniciado');
            fetchStatus();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error al iniciar servicio');
        } finally {
            setIsStarting(false);
        }
    };

    useEffect(() => {
        fetchStatus();
        const syncInterval = setInterval(fetchStatus, 30000);

        return () => {
            clearInterval(syncInterval);
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [consumoId]);

    useEffect(() => {
        if (timeLeft <= 0 || (status && status.estado === 'PENDIENTE')) return;

        timerRef.current = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    if (timerRef.current) clearInterval(timerRef.current);
                    fetchStatus();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [timeLeft, status?.estado]);

    if (!status) return null;

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const isPending = status.estado === 'PENDIENTE';
    const isUrgent = !isPending && timeLeft <= 300; // 5 min
    const isWarning = !isPending && timeLeft <= 600 && timeLeft > 300; // 10 min
    const isExpired = !isPending && timeLeft <= 0;

    let containerClass = "flex items-center gap-2 px-2 py-1 rounded-control transition-all duration-500 cursor-pointer ";
    if (isPending) containerClass += "bg-sauna-control text-sauna-ink-secondary border border-sauna-border hover:bg-sauna-green-soft hover:text-sauna-green hover:border-sauna-green/20 group";
    else if (isExpired) containerClass += "bg-sauna-danger-soft text-sauna-danger animate-pulse border border-sauna-danger/20";
    else if (isUrgent) containerClass += "bg-sauna-warning-soft text-sauna-warning border border-sauna-warning/20";
    else if (isWarning) containerClass += "bg-sauna-warning-soft text-sauna-warning border border-sauna-warning/20";
    else containerClass += "bg-sauna-green-soft text-sauna-green";

    return (
        <div
            className={`${containerClass} ${className}`}
            onClick={isPending ? handleStart : onClick}
            title={isPending ? "Click para iniciar servicio" : "Click para extender tiempo"}
        >
            {isPending ? (
                isStarting ? <Spinner size="sm" /> : <Play className="w-3.5 h-3.5 fill-current" />
            ) : isExpired ? (
                <AlertCircle className="w-3.5 h-3.5" />
            ) : isUrgent ? (
                <AlertTriangle className="w-3.5 h-3.5" />
            ) : (
                <Timer className="w-3.5 h-3.5" />
            )}

            <div className="flex flex-col">
                {showLabel && (
                    <span className="text-2xs font-bold uppercase tracking-wider opacity-70">
                        {status.producto_nombre}
                    </span>
                )}
                <span className="text-sm font-black font-mono tracking-tighter">
                    {isPending ? "INICIAR" : formatTime(timeLeft)}
                </span>
            </div>
        </div>
    );
}

// Simple internal spinner component if not imported
function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
    const sizeMap = {
        sm: 'w-3 h-3',
        md: 'w-5 h-5',
        lg: 'w-8 h-8'
    };
    return (
        <div className={`${sizeMap[size]} border-2 border-sauna-border-strong border-t-stone-600 rounded-full animate-spin`} />
    );
}
