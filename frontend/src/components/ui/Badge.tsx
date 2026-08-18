// frontend/src/components/ui/Badge.tsx
import { clsx } from 'clsx';

interface BadgeProps {
    children: React.ReactNode;
    variant?: 'success' | 'warning' | 'error' | 'info' | 'neutral';
    dots?: boolean;
    className?: string;
}

export function Badge({ children, variant = 'neutral', dots = false, className }: BadgeProps) {
    const variants = {
        success: 'bg-emerald-100 text-emerald-700 border-emerald-200 shadow-sm shadow-emerald-100',
        warning: 'bg-amber-100 text-amber-700 border-amber-200 shadow-sm shadow-amber-100',
        error: 'bg-red-100 text-red-700 border-red-200 shadow-sm shadow-red-100',
        info: 'bg-cyan-100 text-cyan-700 border-cyan-200 shadow-sm shadow-cyan-100',
        neutral: 'bg-slate-100 text-slate-600 border-slate-200',
    };

    const dotVariants = {
        success: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]',
        warning: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.4)]',
        error: 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]',
        info: 'bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.4)]',
        neutral: 'bg-slate-400',
    };

    return (
        <span
            className={clsx(
                'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border',
                variants[variant],
                className
            )}
        >
            {dots && <span className={clsx('w-1.5 h-1.5 rounded-full', dotVariants[variant])} />}
            {children}
        </span>
    );
}
