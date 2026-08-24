// frontend/src/components/cuentas/ServiceTimer.tsx
import { useState, useEffect } from 'react';
import { Timer, AlertTriangle } from 'lucide-react';
import { clsx } from 'clsx';

interface Props {
    endTime: string; // ISO string
    label: string;
}

export function ServiceTimer({ endTime, label }: Props) {
    const [timeLeft, setTimeLeft] = useState<number>(0);

    useEffect(() => {
        const target = new Date(endTime).getTime();

        const interval = setInterval(() => {
            const now = new Date().getTime();
            const diff = Math.max(0, Math.floor((target - now) / 1000));
            setTimeLeft(diff);

            if (diff <= 0) clearInterval(interval);
        }, 1000);

        return () => clearInterval(interval);
    }, [endTime]);

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;

    const isExpired = timeLeft === 0;
    const isUrgent = timeLeft < 300 && !isExpired; // < 5 min

    return (
        <div className={clsx(
            "flex items-center gap-3 px-4 py-2 rounded-xl border transition-all",
            isExpired ? "bg-sauna-danger-soft border-sauna-danger/20 text-sauna-danger" :
                isUrgent ? "bg-sauna-warning-soft border-sauna-warning/20 text-sauna-warning animate-pulse" :
                    "bg-sauna-green-soft border-sauna-green/20 text-sauna-green"
        )}>
            <div className="flex-1">
                <p className="text-[10px] font-bold uppercase tracking-widest leading-none mb-1 opacity-70">
                    {label}
                </p>
                <div className="flex items-center gap-1.5">
                    {isExpired ? (
                        <AlertTriangle className="w-4 h-4" />
                    ) : (
                        <Timer className="w-4 h-4" />
                    )}
                    <span className="text-sm font-black tabular-nums">
                        {isExpired ? "TIEMPO CUMPLIDO" : `${minutes}:${seconds.toString().padStart(2, '0')}`}
                    </span>
                </div>
            </div>
        </div>
    );
}
