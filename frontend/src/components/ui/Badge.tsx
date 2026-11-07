// frontend/src/components/ui/Badge.tsx
import { clsx } from 'clsx';

interface BadgeProps {
    children: React.ReactNode;
    variant?: 'success' | 'warning' | 'error' | 'info' | 'neutral';
    dots?: boolean;
    className?: string;
}

/**
 * Etiqueta de estado.
 *
 * `dots` existe porque el documento de estados transversales prohíbe que el
 * color sea la única señal: quien no distinga el verde del ámbar necesita el
 * texto, y el punto ayuda a leer la etiqueta de un vistazo sin depender del
 * tono. Por eso el punto no se elimina «porque ya se ve el color».
 *
 * `info` es el único azul del sistema y está reservado a información digital
 * concreta —una boleta electrónica, un pago por Yape—, no a «dato neutro».
 */
export function Badge({ children, variant = 'neutral', dots = false, className }: BadgeProps) {
    const variants = {
        success: 'bg-sauna-green-soft text-sauna-green border-sauna-green/20',
        warning: 'bg-sauna-warning-soft text-sauna-warning border-sauna-warning/20',
        error: 'bg-sauna-danger-soft text-sauna-danger border-sauna-danger/20',
        info: 'bg-sauna-info-soft text-sauna-info border-sauna-info/20',
        neutral: 'bg-sauna-control text-sauna-ink-secondary border-sauna-border',
    };

    const dotVariants = {
        success: 'bg-sauna-green',
        warning: 'bg-sauna-warning',
        error: 'bg-sauna-danger',
        info: 'bg-sauna-info',
        neutral: 'bg-sauna-ink-muted',
    };

    return (
        <span
            className={clsx(
                'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap',
                variants[variant],
                className
            )}
        >
            {dots && <span className={clsx('size-1.5 rounded-full shrink-0', dotVariants[variant])} />}
            {children}
        </span>
    );
}
