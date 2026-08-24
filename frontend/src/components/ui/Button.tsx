// frontend/src/components/ui/Button.tsx
import { forwardRef } from 'react';
import { clsx } from 'clsx';
import { Spinner } from './Spinner';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
    size?: 'sm' | 'md' | 'lg';
    isLoading?: boolean;
    icon?: React.ReactNode;
    suffix?: React.ReactNode;
    fullWidth?: boolean;
}

/**
 * Botón del sistema.
 *
 * Solo cambian de color el fondo y el borde, y en 120 ms. No hay gradiente,
 * brillo, desplazamiento vertical ni `transition-all`: el documento visual los
 * prohíbe uno por uno, y el motivo de fondo es que este botón aparece decenas
 * de veces en una jornada de recepción y no debe pedir atención cada vez.
 *
 * Las alturas mínimas —40 px en `md`, 44 px en `lg`— son la única regla que no
 * se puede relajar por estética: son el objetivo táctil accesible.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant = 'primary', size = 'md', isLoading, icon, suffix, children, disabled, fullWidth, ...props }, ref) => {
        const baseStyles = clsx(
            'inline-flex items-center justify-center font-semibold rounded-control',
            'transition-colors duration-150 ease-out',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green focus-visible:ring-offset-2 focus-visible:ring-offset-sauna-surface',
            'disabled:opacity-50 disabled:cursor-not-allowed'
        );

        const variants = {
            primary: 'bg-sauna-green text-sauna-on-accent hover:bg-sauna-green-hover',
            secondary: 'bg-sauna-surface text-sauna-ink border border-sauna-border-strong hover:bg-sauna-control',
            danger: 'bg-sauna-danger text-sauna-on-accent hover:brightness-90',
            ghost: 'text-sauna-ink-secondary hover:bg-sauna-control hover:text-sauna-ink',
            outline: 'border border-sauna-green text-sauna-green hover:bg-sauna-green-soft',
        };

        const sizes = {
            sm: 'min-h-8 px-3 py-1.5 text-xs gap-1.5',
            md: 'min-h-10 px-4 py-2 text-sm gap-2',
            lg: 'min-h-11 px-6 py-2.5 text-base gap-2.5',
        };

        return (
            <button
                ref={ref}
                className={clsx(
                    baseStyles,
                    variants[variant],
                    sizes[size],
                    fullWidth && 'w-full',
                    className
                )}
                disabled={disabled || isLoading}
                {...props}
            >
                {/* El spinner hereda el color del botón: en `primary` es blanco
                    sobre verde, en `secondary` tinta sobre superficie. */}
                {isLoading ? <Spinner size="sm" className="border-current/30 border-t-current" /> : icon}
                {children}
                {!isLoading && suffix}
            </button>
        );
    }
);
