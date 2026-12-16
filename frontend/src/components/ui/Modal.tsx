// frontend/src/components/ui/Modal.tsx
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useDialogoModal } from '../../hooks/useDialogoModal';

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

export function Modal({ isOpen, onClose, children, title, size = 'md' }: ModalProps) {
    const dialogRef = useRef<HTMLDivElement>(null);
    const titleId = useId();
    const [visibleArea, setVisibleArea] = useState<React.CSSProperties>();

    useLayoutEffect(() => {
        if (!isOpen || !window.visualViewport) return;
        const viewport = window.visualViewport;
        const update = () => setVisibleArea({
            left: viewport.offsetLeft,
            top: viewport.offsetTop,
            width: viewport.width,
            height: viewport.height,
        });
        update();
        viewport.addEventListener('resize', update);
        viewport.addEventListener('scroll', update);
        return () => {
            viewport.removeEventListener('resize', update);
            viewport.removeEventListener('scroll', update);
            setVisibleArea(undefined);
        };
    }, [isOpen]);

    // Scroll bloqueado, foco atrapado y devuelto, y `Escape` para cerrar. Vivía
    // aquí dentro; se sacó a un hook cuando el panel de ayuda y la paleta de
    // comandos necesitaron lo mismo sin poder usar este contenedor.
    useDialogoModal({ abierto: isOpen, onCerrar: onClose, ref: dialogRef });

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-60 flex items-center justify-center overflow-hidden p-0 sm:p-4" style={visibleArea}>
            {/* Fondo. El difuminado se va: el documento visual reserva la sombra y
                el desenfoque para lo que flota, y con un velo sólido basta. */}
            <div
                className="absolute inset-0 bg-[var(--sauna-overlay)]"
                onClick={onClose}
                aria-hidden="true"
            />

            {/* A pantalla completa en móvil, tarjeta flotante desde sm.

                `anima-entrada` es la única animación de entrada del sistema y
                está declarada en `index.css`. Aquí hubo un tiempo
                `animate-in fade-in zoom-in-95`, que no existía en el CSS
                compilado —son clases de `tailwindcss-animate`, que este
                proyecto no tiene— y llevaba tiempo sin hacer nada. Se sustituyó
                por una que sí existe en lugar de fingir que animaba. */}
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={title ? titleId : undefined}
                tabIndex={-1}
                className={`
                    relative w-full outline-none anima-entrada
                    rounded-none sm:rounded-modal
                    h-full max-h-full sm:h-auto sm:max-h-[min(85dvh,100%)]
                    ${sizeClasses[size]}
                    bg-sauna-elevated border border-sauna-border sombra-flotante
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

                <div className="min-w-0 wrap-anywhere p-4 sm:p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0">
                    {children}
                </div>
            </div>
        </div>
    );
}
