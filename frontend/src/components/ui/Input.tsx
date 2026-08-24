// frontend/src/components/ui/Input.tsx
import { forwardRef } from 'react';
import { clsx } from 'clsx';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    helperText?: string;
    icon?: React.ReactNode;
}

/**
 * Campo de texto del sistema.
 *
 * Comparte fondo, borde, radio y altura con `Select` a propósito: antes uno
 * usaba la paleta `slate` y el otro `stone`, y puestos en la misma fila del
 * formulario de ingreso se notaba.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ label, error, helperText, icon, className, ...props }, ref) => {
        return (
            <div className="w-full space-y-1.5">
                {label && (
                    <label className="block text-sm font-semibold text-sauna-ink-secondary">
                        {label}
                    </label>
                )}
                <div className="relative flex items-center">
                    {icon && (
                        <div className="absolute left-3 z-10 text-sauna-ink-muted">
                            {icon}
                        </div>
                    )}
                    <input
                        ref={ref}
                        className={clsx(
                            'w-full min-h-10 py-2 bg-sauna-control border rounded-control outline-none',
                            'transition-colors duration-150',
                            'placeholder:text-sauna-ink-muted text-sauna-ink',
                            icon ? 'pl-10 pr-3' : 'px-3',
                            error
                                ? 'border-sauna-danger focus:ring-2 focus:ring-sauna-danger/30'
                                : 'border-sauna-border-strong focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/30',
                            className
                        )}
                        aria-invalid={error ? true : undefined}
                        {...props}
                    />
                </div>
                {(error || helperText) && (
                    <p className={clsx('text-xs', error ? 'text-sauna-danger' : 'text-sauna-ink-muted')}>
                        {error || helperText}
                    </p>
                )}
            </div>
        );
    }
);
