// frontend/src/components/boletas/BoletaModal.tsx
import { useCallback, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Printer, X, AlertTriangle } from 'lucide-react';
import { Spinner } from '../ui';
import { TicketBoleta } from './TicketBoleta';
import { ComprobanteSunat } from './ComprobanteSunat';
import api from '../../api/axios.config';
import { useDialogoModal } from '../../hooks/useDialogoModal';

interface Props {
    boletaId: number | string | null;
    onClose: () => void;
    /** Se abrió justo después de cobrar: cambia el encabezado, no el contenido. */
    reciénCobrada?: boolean;
}

/**
 * El ticket, dentro de la aplicación.
 *
 * Antes esto era una pestaña nueva (`window.open('/boleta/:id')`). En una caja
 * eso es un mal negocio: el navegador puede bloquear la ventana emergente, el
 * cajero se queda con pestañas abiertas que nadie cierra, y sobre todo **pierde
 * el foco del teclado** justo después de cobrar, que es cuando más falta hace
 * volver rápido a la siguiente cuenta.
 *
 * Ahora es un diálogo. La página `/boleta/:id` sigue existiendo para enlaces
 * guardados, pero ya nada la abre sola.
 *
 * ── La impresión ───────────────────────────────────────────────────────────
 *
 * Imprimir desde dentro de la aplicación sacaría el menú lateral, el velo del
 * fondo y todo lo demás. La regla de `index.css` deja en el papel solo lo que
 * lleva `data-ticket`, y esa marca la pone `TicketBoleta`. Aquí solo se llama a
 * `window.print()`.
 */
export function BoletaModal({ boletaId, onClose, reciénCobrada = false }: Props) {
    const { data, isLoading, isError } = useQuery({
        queryKey: ['boleta', boletaId],
        queryFn: async () => (await api.get(`/boletas/detalle?id=${boletaId}`)).data.data,
        enabled: boletaId !== null && boletaId !== undefined,
    });

    const imprimir = useCallback(() => window.print(), []);

    /*
     * Atajos de caja. `Escape` cierra e `Imprimir` está en Ctrl+P, que es donde
     * la gente ya lo busca: el navegador lo dispara solo, así que no hace falta
     * interceptarlo — pero sí que el diálogo esté abierto y el `data-ticket`
     * puesto, cosa que aquí siempre ocurre.
     *
     * El foco arranca en «Imprimir»: es lo que se hace el 99 % de las veces
     * nada más cobrar, así que se llega con un Enter.
     */
    // Scroll bloqueado, Escape, foco devuelto y -esto es lo que faltaba- foco
    // atrapado dentro. Antes esto eran veinte lineas a mano sin la trampa: al
    // tabular desde el ticket, el foco se escapaba al menu de detras.
    // El hook respeta el `autoFocus` de «Imprimir».
    const dialogoRef = useRef<HTMLDivElement>(null);
    useDialogoModal({
        abierto: boletaId !== null && boletaId !== undefined,
        onCerrar: onClose,
        ref: dialogoRef,
    });

    if (boletaId === null || boletaId === undefined) return null;

    return (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-0 sm:p-4">
            {/* El velo no se imprime: la regla de impresión lo esconde con todo
                lo que no sea el ticket. */}
            <div className="absolute inset-0 bg-[var(--sauna-overlay)]" onClick={onClose} aria-hidden="true" />

            <div
                ref={dialogoRef}
                role="dialog"
                aria-modal="true"
                aria-label="Boleta"
                tabIndex={-1}
                className="relative w-full max-w-sm h-full sm:h-auto sm:max-h-[90vh] outline-none anima-entrada bg-sauna-elevated sm:rounded-modal border border-sauna-border sombra-flotante overflow-hidden flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Encabezado */}
                <div className="print-hidden shrink-0 flex items-center justify-between gap-3 px-4 py-3 bg-sauna-surface border-b border-sauna-border">
                    <div className="min-w-0">
                        <h2 className="text-base font-semibold text-sauna-ink truncate">
                            {reciénCobrada ? 'Cobro registrado' : 'Boleta'}
                        </h2>
                        {reciénCobrada && (
                            <p className="text-xs text-sauna-ink-secondary leading-tight">
                                Entrega el ticket al cliente
                            </p>
                        )}
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Cerrar"
                        className="shrink-0 p-2 rounded-control text-sauna-ink-muted hover:bg-sauna-control hover:text-sauna-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Cuerpo */}
                <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-4 py-4 flex flex-col items-center gap-3">
                    {isLoading && <div className="py-12"><Spinner size="lg" /></div>}

                    {isError && (
                        <div className="py-10 px-4 text-center">
                            <AlertTriangle className="w-8 h-8 mx-auto text-sauna-warning mb-2" />
                            <p className="text-sm font-semibold text-sauna-ink">No se pudo cargar la boleta</p>
                            <p className="text-xs text-sauna-ink-secondary mt-1">
                                El cobro sí quedó registrado. Búscala en Ventas y comprobantes.
                            </p>
                        </div>
                    )}

                    {data && (
                        <>
                            {/*
                                El estado del comprobante va ARRIBA, antes del
                                ticket. Debajo quedaba fuera de la pantalla: en
                                un diálogo de 80 mm de ancho el ticket ocupa todo
                                el alto visible, y había que desplazarse para ver
                                si la boleta llegó a SUNAT o falló. Justo el dato
                                que hay que mirar sin buscarlo.
                            */}
                            <div className="w-full max-w-[80mm]">
                                <ComprobanteSunat boletaId={boletaId} />
                            </div>

                            {/* La sombra es solo de pantalla: en papel estorba. */}
                            <div className="shadow-sm border border-sauna-border w-full max-w-[80mm] print:shadow-none print:border-0">
                                <TicketBoleta cabecera={data.cabecera} items={data.items} />
                            </div>
                        </>
                    )}
                </div>

                {/* Pie con la acción principal */}
                <div className="print-hidden shrink-0 px-4 py-3 bg-sauna-surface border-t border-sauna-border flex gap-2">
                    <button
                        onClick={onClose}
                        className="h-11 px-4 rounded-xl border border-sauna-border text-sm font-semibold text-sauna-ink-secondary hover:bg-sauna-control transition-colors"
                    >
                        Cerrar
                    </button>
                    <button
                        onClick={imprimir}
                        disabled={!data}
                        autoFocus
                        className="flex-1 h-11 rounded-xl bg-sauna-green text-sauna-on-accent text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] transition-[transform,opacity] disabled:opacity-40"
                    >
                        <Printer className="w-4 h-4" />
                        Imprimir ticket
                    </button>
                </div>
            </div>
        </div>
    );
}
