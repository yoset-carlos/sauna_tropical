// frontend/src/components/ui/Modal.tsx
import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    children: React.ReactNode;
    title?: string;
    size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}

const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    '2xl': 'max-w-6xl'
};

/** Todo lo que puede recibir el foco dentro del diálogo, en orden de tabulación. */
const FOCUSABLES = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',');

export function Modal({ isOpen, onClose, children, title, size = 'md' }: ModalProps) {
    const dialogRef = useRef<HTMLDivElement>(null);
    const titleId = useId();

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    /**
     * Foco: se atrapa dentro y se devuelve al salir.
     *
     * Sin esto, tabular dentro de un cobro sacaba el foco al menú lateral que
     * está detrás del diálogo, y quien navega con teclado perdía el hilo de la
     * operación sin ninguna señal en pantalla.
     *
     * `Escape` vive en este mismo efecto porque comparte el listener y el ciclo
     * de vida: separarlos obligaba a registrar dos veces lo mismo.
     */
    useEffect(() => {
        if (!isOpen) return;

        const anterior = document.activeElement as HTMLElement | null;

        // El primer control del diálogo, o el diálogo mismo si no tiene ninguno.
        const primero = dialogRef.current?.querySelector<HTMLElement>(FOCUSABLES);
        (primero ?? dialogRef.current)?.focus();

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
                return;
            }

            if (e.key !== 'Tab' || !dialogRef.current) return;

            const focusables = Array.from(
                dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLES)
            ).filter((el) => el.offsetParent !== null);

            if (focusables.length === 0) {
                e.preventDefault();
                return;
            }

            const primerControl = focusables[0];
            const ultimoControl = focusables[focusables.length - 1];
            const activo = document.activeElement;

            // Al llegar al extremo, se da la vuelta en lugar de salir del diálogo.
            if (e.shiftKey && (activo === primerControl || !dialogRef.current.contains(activo))) {
                e.preventDefault();
                ultimoControl.focus();
            } else if (!e.shiftKey && activo === ultimoControl) {
                e.preventDefault();
                primerControl.focus();
            }
        };

        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            anterior?.focus?.();
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4">
            {/* Fondo. El difuminado se va: el documento visual reserva la sombra y
                el desenfoque para lo que flota, y con un velo sólido basta. */}
            <div
                className="absolute inset-0 bg-sauna-ink/40"
                onClick={onClose}
                aria-hidden="true"
            />

            {/* A pantalla completa en móvil, tarjeta flotante desde sm. */}
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={title ? titleId : undefined}
                tabIndex={-1}
                className={`
                    relative w-full outline-none
                    rounded-none sm:rounded-modal
                    h-full sm:h-auto max-h-screen sm:max-h-[85vh]
                    ${sizeClasses[size]}
                    bg-sauna-surface border border-sauna-border shadow-xl
                    animate-in fade-in zoom-in-95 duration-200
                    overflow-hidden flex flex-col
                `}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 border-b border-sauna-border shrink-0">
                    {title && (
                        <h2 id={titleId} className="text-lg sm:text-xl font-semibold text-sauna-ink min-w-0 truncate">
                            {title}
                        </h2>
                    )}
                    <button
                        onClick={onClose}
                        aria-label="Cerrar"
                        className="shrink-0 ml-auto p-2 rounded-control transition-colors duration-150 text-sauna-ink-muted hover:bg-sauna-control hover:text-sauna-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-4 sm:p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0">
                    {children}
                </div>
            </div>
        </div>
    );
}
