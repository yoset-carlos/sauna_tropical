// frontend/src/components/boletas/ComprobanteSunat.tsx
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, RefreshCw, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge, Spinner } from '../ui';
import api from '../../api/axios.config';
import { useAuthStore } from '../../store/useAuthStore';
import { PdfModal } from './PdfModal';
import { presentarEstadoSunat } from './estadoSunat';

/** El sobre de error del backend, tal y como lo arma `App\Support\Legacy`. */
interface ErrorApi {
    response?: { data?: { error?: { message?: string } } };
}

function isAxiosError(e: unknown): e is ErrorApi {
    return typeof e === 'object' && e !== null && 'response' in e;
}

interface EstadoSunat {
    sunat_id: number | null;
    sunat_numero: string | null;
    sunat_estado: string | null;
    sunat_mensaje: string | null;
    sunat_intentos: number;
}

/**
 * Estado de la boleta electrónica ante SUNAT.
 *
 * El envío es asíncrono en dos saltos: este sistema encola, la API firma y
 * manda, y SUNAT responde cuando puede. Por eso la pantalla consulta cada pocos
 * segundos mientras el comprobante siga en vuelo, y deja de hacerlo en cuanto
 * hay veredicto: `aceptado` y `rechazado` ya no cambian solos.
 *
 * Con `sunat_estado` a null no se pinta nada. Es el caso de las 1.665 boletas
 * anteriores a la facturación electrónica y de cualquier cobro hecho con el
 * módulo apagado: no tienen comprobante ni van a tenerlo, y anunciarlo sería
 * ruido en un ticket que se imprime.
 */
export function ComprobanteSunat({ boletaId }: { boletaId: number | string }) {
    const queryClient = useQueryClient();
    const esAdmin = useAuthStore((s) => s.currentRole?.nombre === 'ADMINISTRADOR');
    const [abriendoPdf, setAbriendoPdf] = useState(false);
    const [pdfUrl, setPdfUrl] = useState<string | null>(null);
    const [verPdf, setVerPdf] = useState(false);

    /*
     * La URL del blob se revoca al desmontar, no al cerrar el diálogo: cerrarlo
     * y volver a abrirlo es lo normal, y revocar en medio dejaría una hoja en
     * blanco. Aquí, en cambio, se sabe que ya no hace falta.
     */
    useEffect(() => () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl); }, [pdfUrl]);

    const { data, isLoading } = useQuery<EstadoSunat>({
        queryKey: ['boleta-sunat', boletaId],
        queryFn: async () => (await api.get(`/boletas/sunat?id=${boletaId}`)).data.data,
        // Mientras esté en vuelo se vuelve a preguntar; con veredicto, se para.
        refetchInterval: (query) => {
            const estado = query.state.data?.sunat_estado;
            return estado === 'pendiente' || estado === 'enviando' || estado === 'enviado' ? 5000 : false;
        },
    });

    const reintentar = useMutation({
        mutationFn: () => api.post('/boletas/sunat/reintentar', { id: boletaId }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['boleta-sunat', boletaId] });
            toast.success('Emisión reintentada');
        },
        onError: (e: unknown) => {
            // El backend envuelve los errores en `{ error: { message } }`; si el
            // fallo es de red no hay respuesta que leer.
            const mensaje = isAxiosError(e) ? e.response?.data?.error?.message : undefined;
            toast.error(mensaje || 'No se pudo reintentar');
        },
    });

    if (isLoading) return null;
    if (!data?.sunat_estado) return null;

    const estado = data.sunat_estado;

    // El mapa vive en `estadoSunat.ts` porque la tabla del historial pinta el
    // mismo badge y tienen que decir lo mismo.
    const { variant, texto } = presentarEstadoSunat(estado);
    const enVuelo = estado === 'pendiente' || estado === 'enviando' || estado === 'enviado';
    const conProblema = estado === 'error' || estado === 'rechazado' || estado === 'revisar';
    // Estados desde los que un administrador todavía puede conseguir el
    // comprobante. `omitido` entra aquí: por eso se marca en vez de dejarse en
    // NULL, para que haya camino de vuelta.
    const recuperable = conProblema || estado === 'omitido';

    /*
     * El PDF se pide a NUESTRO backend, que es quien lleva las credenciales de
     * la API de facturación; un enlace directo al servicio no llevaría el token
     * de sesión y además expondría el secreto.
     *
     * Llega como binario, se convierte en `blob:` y se enseña en un diálogo,
     * igual que el ticket. Antes abría una pestaña nueva, con los mismos
     * problemas de siempre en una caja: emergentes bloqueadas y foco perdido.
     */
    const abrirPdf = async () => {
        // Ya descargado: se reabre sin volver a pedirlo al servidor.
        if (pdfUrl) {
            setVerPdf(true);
            return;
        }

        setAbriendoPdf(true);
        try {
            const res = await api.get(`/boletas/sunat/pdf?id=${boletaId}`, { responseType: 'blob' });
            setPdfUrl(URL.createObjectURL(res.data));
            setVerPdf(true);
        } catch {
            toast.error('El PDF todavía no está disponible');
        } finally {
            setAbriendoPdf(false);
        }
    };

    return (
        <>
        <div className="print-hidden border border-sauna-border rounded-control p-3 text-left bg-sauna-surface">
            <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-bold uppercase tracking-wide text-sauna-ink-secondary">
                    Boleta electrónica
                </span>
                <Badge variant={variant} dots className={enVuelo ? 'animate-pulse' : undefined}>
                    {texto}
                </Badge>
            </div>

            {data.sunat_numero && (
                <p className="font-mono text-sm font-bold text-sauna-ink mb-1">{data.sunat_numero}</p>
            )}

            {conProblema && data.sunat_mensaje && (
                <p className="flex gap-1.5 text-xs text-sauna-danger leading-snug mb-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" />
                    <span>{data.sunat_mensaje}</span>
                </p>
            )}

            {estado === 'omitido' && (
                <p className="text-xs text-sauna-ink-secondary leading-snug mb-2">
                    Se cobró con la emisión desactivada, así que esta venta no tiene comprobante ante SUNAT.
                </p>
            )}

            {estado === 'revisar' && (
                <p className="text-xs text-sauna-ink-secondary leading-snug mb-2">
                    No se pudo confirmar si el comprobante llegó a crearse. <strong>Compruébalo en el panel de
                    facturación antes de reintentar</strong>: emitirlo dos veces obliga a anularlo ante SUNAT.
                </p>
            )}

            <div className="flex flex-wrap gap-2 mt-2">
                {data.sunat_id && (
                    <button
                        type="button"
                        onClick={abrirPdf}
                        disabled={abriendoPdf}
                        className="inline-flex items-center gap-1.5 min-h-10 px-3 rounded-control border border-sauna-border text-xs font-semibold text-sauna-ink hover:bg-sauna-control transition-colors duration-150 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                    >
                        {abriendoPdf ? <Spinner size="sm" /> : <FileText className="w-3.5 h-3.5" />}
                        Comprobante PDF
                    </button>
                )}

                {esAdmin && recuperable && (
                    <button
                        type="button"
                        onClick={() => reintentar.mutate()}
                        disabled={reintentar.isPending}
                        className="inline-flex items-center gap-1.5 min-h-10 px-3 rounded-control border border-sauna-border text-xs font-semibold text-sauna-ink hover:bg-sauna-control transition-colors duration-150 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                    >
                        {reintentar.isPending ? <Spinner size="sm" /> : <RefreshCw className="w-3.5 h-3.5" />}
                        {estado === 'omitido' ? 'Emitir comprobante' : 'Reintentar emisión'}
                    </button>
                )}
            </div>
        </div>

        <PdfModal
            url={verPdf ? pdfUrl : null}
            titulo={data.sunat_numero ? `Comprobante ${data.sunat_numero}` : 'Comprobante electrónico'}
            nombreArchivo={`${data.sunat_numero || 'comprobante'}.pdf`}
            onClose={() => setVerPdf(false)}
        />
        </>
    );
}
