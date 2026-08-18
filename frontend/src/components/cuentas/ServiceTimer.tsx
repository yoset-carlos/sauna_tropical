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
            isExpired ? "bg-red-50 border-red-200 text-red-600" :
                isUrgent ? "bg-amber-50 border-amber-200 text-amber-600 animate-pulse" :
                    "bg-emerald-50 border-emerald-200 text-emerald-600"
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
