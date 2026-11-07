// frontend/src/components/ui/Select.tsx
import { forwardRef } from 'react';
import { clsx } from 'clsx';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    error?: string;
    options: { label: string; value: string | number }[];
}

/**
 * Desplegable del sistema. Comparte superficie y métricas con `Input`.
 *
 * Conserva `appearance-none`, así que el triángulo lo dibuja el propio
 * navegador solo en los que lo respetan; el `pr-8` reserva ese hueco.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
    ({ label, error, options, className, ...props }, ref) => {
        return (
            <div className="w-full space-y-1.5">
                {label && (
                    <label htmlFor={props.id} className="block text-sm font-semibold text-sauna-ink-secondary">
                        {label}
                    </label>
                )}
                <select
                    ref={ref}
                    className={clsx(
                        'w-full min-h-10 pl-3 pr-8 py-2 bg-sauna-control border rounded-[10px] outline-none appearance-none max-sm:text-base',
                        'text-sauna-ink cursor-pointer',
                        error
                            ? 'border-sauna-danger focus:ring-2 focus:ring-sauna-danger/30'
                            : 'border-sauna-border-strong focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/30',
                        className
                    )}
                    aria-invalid={error ? true : undefined}
                    {...props}
                >
                    {options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>
                {error && <p className="text-xs text-sauna-danger">{error}</p>}
            </div>
        );
    }
);
