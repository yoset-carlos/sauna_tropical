// frontend/src/components/ui/Textarea.tsx
import { forwardRef } from 'react';
import { clsx } from 'clsx';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
    error?: string;
    helperText?: string;
}

/**
 * Área de texto del sistema.
 *
 * Existe porque el motivo obligatorio de las acciones peligrosas —anular un
 * ingreso, anular una venta, reabrir un conteo de caja— necesita más de una
 * línea, y hasta ahora cada pantalla que pedía un texto largo se inventaba su
 * propio `<textarea>` con la paleta que le tocara.
 *
 * Comparte fondo, borde, radio y estados con `Input` y `Select`: los tres
 * aparecen en el mismo formulario y no pueden verse como tres sistemas.
 *
 * Sin `resize-none`: si alguien escribe un motivo largo, poder estirar el campo
 * es preferible a leerlo por una rendija. Lo que se fija es el alto mínimo.
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
    ({ label, error, helperText, className, rows = 3, ...props }, ref) => {
        return (
            <div className="w-full space-y-1.5">
                {label && (
                    <label className="block text-sm font-semibold text-sauna-ink-secondary">
                        {label}
                    </label>
                )}
                <textarea
                    ref={ref}
                    rows={rows}
                    className={clsx(
                        'w-full px-3 py-2 bg-sauna-control border rounded-control outline-none',
                        'transition-colors duration-150',
                        'placeholder:text-sauna-ink-muted text-sauna-ink text-base',
                        error
                            ? 'border-sauna-danger focus:ring-2 focus:ring-sauna-danger/30'
                            : 'border-sauna-border-strong focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/30',
                        className
                    )}
                    aria-invalid={error ? true : undefined}
                    {...props}
                />
                {(error || helperText) && (
                    <p className={clsx(error ? 'text-sm' : 'text-xs', error ? 'text-sauna-danger' : 'text-sauna-ink-muted')}>
                        {error || helperText}
                    </p>
                )}
            </div>
        );
    }
);
