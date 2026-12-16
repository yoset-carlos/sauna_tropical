// frontend/src/components/ui/Button.tsx
import { forwardRef } from 'react';
import { clsx } from 'clsx';
import { Spinner } from './Spinner';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger' | 'danger-outline' | 'ghost' | 'outline' | 'accent' | 'money' | 'edit';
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
            'inline-flex items-center justify-center whitespace-nowrap font-semibold rounded-[10px]',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green focus-visible:ring-offset-2 focus-visible:ring-offset-sauna-surface',
            'disabled:opacity-50 disabled:cursor-not-allowed'
        );

        // Jerarquia (docs/propuesta-colores-botones.md): `primary` verde, uno por
        // vista; `money` dorado, solo para cobrar; `accent` petroleo para apoyo;
        // `secondary` blanco con borde; `danger` rojo para lo destructivo.
        const variants = {
            primary: 'bg-sauna-green text-sauna-on-accent hover:bg-sauna-green-hover',
            money: 'bg-sauna-gold text-sauna-gold-on border border-sauna-gold-ink hover:bg-sauna-gold-hover',
            secondary: 'bg-sauna-action-neutral text-sauna-ink-secondary border border-sauna-border-strong hover:bg-sauna-control',
            accent: 'bg-sauna-action-accent text-sauna-accent border border-sauna-accent/40 hover:bg-sauna-accent-soft',
            edit: 'bg-sauna-action-edit text-sauna-green border border-sauna-green/40 hover:bg-sauna-green hover:text-sauna-on-accent',
            danger: 'bg-sauna-danger-strong text-sauna-on-accent hover:bg-sauna-danger-strong/85',
            'danger-outline': 'bg-sauna-danger-soft text-sauna-danger border border-sauna-danger/50 hover:bg-sauna-danger-soft',
            ghost: 'text-sauna-ink-secondary hover:bg-sauna-control hover:text-sauna-ink',
            outline: 'bg-sauna-action-edit border border-sauna-green/40 text-sauna-green hover:bg-sauna-green-soft',
        };

        const sizes = {
            sm: 'min-h-8 px-3 py-1.5 text-sm gap-1.5',
            md: 'min-h-9 px-3 py-2 text-sm gap-2',
            lg: 'min-h-11 px-4 py-2.5 text-sm gap-2',
        };

        return (
            <button
                ref={ref}
                data-variante={variant}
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
