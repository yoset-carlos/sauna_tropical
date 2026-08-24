// frontend/src/components/boletas/PdfModal.tsx
import { useEffect } from 'react';
import { Download, X } from 'lucide-react';

interface Props {
    /** URL de tipo `blob:` con el PDF ya descargado. */
    url: string | null;
    titulo: string;
    /** Nombre con el que se guarda si el cajero lo descarga. */
    nombreArchivo: string;
    onClose: () => void;
}

/**
 * El PDF del comprobante, dentro de la aplicación.
 *
 * Mismo criterio que el ticket: nada de pestañas nuevas. El PDF ya viene
 * descargado como `blob:` —lo pide `ComprobanteSunat` a nuestro backend, que es
 * quien lleva las credenciales— y aquí solo se muestra.
 *
 * Se pinta con un `<iframe>` y no con `<embed>` a propósito: el visor de PDF del
 * navegador trae su propia barra con zoom, descarga e **impresión**, que es
 * justo lo que hace falta y lo que no conviene reimplementar. Por eso el pie de
 * este diálogo no tiene botón de imprimir: lo tiene el visor, un centímetro más
 * arriba, y dos botones que hacen lo mismo confunden.
 *
 * Quien revoca la URL es quien la creó. Aquí no se toca: si este componente la
 * revocara al desmontarse, reabrir el PDF mostraría una hoja en blanco.
 */
export function PdfModal({ url, titulo, nombreArchivo, onClose }: Props) {
    useEffect(() => {
        if (!url) return;

        const anterior = document.activeElement as HTMLElement | null;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = 'unset';
            anterior?.focus?.();
        };
    }, [url, onClose]);

    if (!url) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label={titulo}>
            <div className="absolute inset-0 bg-[var(--sauna-overlay)]" onClick={onClose} aria-hidden="true" />

            {/*
                Más ancho que el diálogo del ticket porque aquí manda el papel:
                el PDF de la API sale en A4 o en ticket de 80 mm según el formato
                pedido, y con la anchura del ticket el A4 quedaría ilegible.
            */}
            <div
                className="relative w-full max-w-3xl h-full sm:h-[85vh] bg-sauna-elevated sm:rounded-modal border border-sauna-border sombra-flotante overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3 bg-sauna-surface border-b border-sauna-border">
                    <h2 className="text-base font-semibold text-sauna-ink truncate">{titulo}</h2>
                    <button
                        onClick={onClose}
                        aria-label="Cerrar"
                        className="shrink-0 p-2 rounded-control text-sauna-ink-muted hover:bg-sauna-control hover:text-sauna-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <iframe
                    src={url}
                    title={titulo}
                    className="flex-1 min-h-0 w-full border-0 bg-sauna-control"
                />

                <div className="shrink-0 px-4 py-3 bg-sauna-surface border-t border-sauna-border flex items-center justify-between gap-2">
                    <p className="text-[11px] text-sauna-ink-secondary leading-tight hidden sm:block">
                        Para imprimir, usa el icono de impresora del visor.
                    </p>
                    <div className="flex gap-2 ml-auto">
                        <a
                            href={url}
                            download={nombreArchivo}
                            className="h-10 px-4 rounded-xl border border-sauna-border text-sm font-semibold text-sauna-ink-secondary hover:bg-sauna-control transition-colors flex items-center gap-2"
                        >
                            <Download className="w-4 h-4" />
                            Descargar
                        </a>
                        <button
                            onClick={onClose}
                            className="h-10 px-4 rounded-xl bg-sauna-green text-sauna-on-accent text-sm font-semibold hover:opacity-95 transition-opacity"
                        >
                            Cerrar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
