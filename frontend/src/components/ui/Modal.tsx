// frontend/src/components/ui/Modal.tsx
import { useEffect } from 'react';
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

export function Modal({ isOpen, onClose, children, title, size = 'md' }: ModalProps) {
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

    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };

        if (isOpen) {
            window.addEventListener('keydown', handleEscape);
        }

        return () => {
            window.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 animate-in fade-in duration-500 bg-slate-900/40 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal — a pantalla completa en móvil, tarjeta flotante desde sm */}
            <div
                className={`
                    relative shadow-2xl w-full
                    rounded-none sm:rounded-[2.5rem]
                    h-full sm:h-auto max-h-screen sm:max-h-[85vh]
                    ${sizeClasses[size]}
                    animate-in zoom-in-95 slide-in-from-bottom-8 duration-500
                    overflow-hidden flex flex-col border border-white/60
                    bg-white/90 backdrop-blur-2xl shadow-emerald-500/10
                `}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header with subtle gradient or clean style */}
                <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-10 sm:py-7 border-b border-emerald-50/50 bg-white/30 shrink-0">
                    {title && (
                        <h2 className="text-lg sm:text-2xl font-display font-black tracking-tight text-slate-800 min-w-0 truncate">
                            {title}
                        </h2>
                    )}
                    <button
                        onClick={onClose}
                        className="shrink-0 ml-auto p-2.5 rounded-2xl transition-all duration-300 transform hover:rotate-90 text-slate-400 hover:bg-red-50 hover:text-red-500 bg-slate-50 border border-slate-100"
                    >
                        <X className="w-5 h-5" strokeWidth={2.5} />
                    </button>
                </div>

                <div className="p-4 sm:p-10 overflow-y-auto custom-scrollbar flex-1 min-h-0">
                    {children}
                </div>
            </div>
        </div>
    );
}
