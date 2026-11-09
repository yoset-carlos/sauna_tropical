// frontend/src/pages/BoletaViewPage.tsx
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Printer, ArrowLeft } from 'lucide-react';
import { Spinner } from '../components/ui';
import { TicketBoleta } from '../components/boletas/TicketBoleta';
import { ComprobanteSunat } from '../components/boletas/ComprobanteSunat';
import api from '../api/axios.config';

/**
 * La boleta en su propia página.
 *
 * **Ya no la abre nadie de forma automática.** Desde que el ticket se muestra
 * en un diálogo dentro de la aplicación (`BoletaModal`), esta ruta queda para
 * enlaces guardados y para abrirla a mano si hace falta. Se mantiene porque
 * borrarla rompería cualquier marcador y no cuesta nada tenerla.
 *
 * El ticket y las reglas de impresión son los mismos que usa el diálogo: viven
 * en `TicketBoleta` y en el bloque `@media print` de `index.css`.
 */
export default function BoletaViewPage() {
    const { id } = useParams();

    const { data, isLoading } = useQuery({
        queryKey: ['boleta', id],
        queryFn: async () => (await api.get(`/boletas/detalle?id=${id}`)).data.data,
    });

    if (isLoading) {
        return <div className="h-screen flex items-center justify-center"><Spinner size="lg" /></div>;
    }

    if (!data) {
        return (
            <div className="h-screen flex items-center justify-center text-sauna-ink-secondary">
                No se encontró la boleta.
            </div>
        );
    }

    return (
        <div className="bg-sauna-canvas min-h-screen p-8 flex flex-col items-center gap-4">
            <div className="w-full max-w-[80mm] flex justify-between items-center print-hidden">
                <button
                    type="button"
                    onClick={() => (window.history.length > 1 ? window.history.back() : window.close())}
                    className="flex items-center gap-2 px-3 py-2 bg-sauna-surface text-sauna-ink-secondary rounded-control border border-sauna-border hover:bg-sauna-control transition-colors text-sm font-bold uppercase"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Volver</span>
                </button>

                <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex items-center gap-2 px-4 py-2 bg-sauna-accent-soft text-sauna-accent rounded-control font-bold uppercase text-sm hover:bg-sauna-accent hover:text-sauna-on-accent transition-colors"
                >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir</span>
                </button>
            </div>

            {/* Mismo orden que el diálogo: primero el estado, luego el papel. */}
            <div className="w-full max-w-[80mm]">
                <ComprobanteSunat boletaId={id!} />
            </div>

            <div className="shadow-sm border border-sauna-border w-full max-w-[80mm]">
                <TicketBoleta cabecera={data.cabecera} items={data.items} />
            </div>
        </div>
    );
}
