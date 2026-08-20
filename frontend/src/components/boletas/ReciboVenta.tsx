// frontend/src/components/boletas/ReciboVenta.tsx
import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Printer, ArrowLeft, AlertTriangle, Clock, ShieldCheck, RefreshCw, FileCheck2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Spinner } from '../ui';
import api from '../../api/axios.config';
import { useEsAdmin } from '../../hooks/useEsAdmin';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

/**
 * El recibo de una venta: el ticket de siempre, y la boleta electrónica si el
 * cliente la pide.
 *
 * Vive aparte de `BoletaViewPage` porque tiene DOS sitios donde aparecer:
 * la ruta `/boleta/:id` de toda la vida —para reimprimir desde el historial—
 * y, ahora, un modal que se abre en el sitio justo después de cobrar, sin
 * salir de la pantalla de caja. Es el mismo contenido en los dos casos, así
 * que vive en un solo componente y cada uno pone alrededor lo que le hace
 * falta —página completa o modal— y decide qué hacer con `onVolver`.
 *
 * ── La boleta electrónica es opcional, no automática ──────────────────────
 *
 * El comprobante interno de aquí abajo es lo único que sale siempre, igual
 * que antes de que existiera la facturación electrónica. La boleta SUNAT solo
 * se emite si alguien la pide —el botón `SolicitarBoletaElectronica`— porque
 * no todos los clientes la necesitan y cada una gasta cuota del plan.
 */

type EstadoSunat = {
    estado: string;
    habilitada: boolean;
    numero_completo?: string | null;
    sunat_description?: string | null;
    ultimo_error?: string | null;
    pdf_disponible?: boolean;
};

export function ReciboVenta({ boletaId, onVolver }: { boletaId: number | string; onVolver: () => void }) {
    const { data, isLoading } = useQuery({
        queryKey: ['boleta', boletaId],
        queryFn: async () => {
            const res = await api.get(`/boletas/detalle?id=${boletaId}`);
            return res.data.data;
        }
    });

    const { data: sunat } = useQuery<EstadoSunat>({
        queryKey: ['boleta-sunat', boletaId],
        queryFn: async () => {
            const res = await api.get(`/boletas/sunat?id=${boletaId}`);
            return res.data.data;
        },
        // Mientras esté en camino se vuelve a preguntar sola. En cuanto SUNAT
        // resuelve —o si nadie la ha pedido todavía— deja de sondear.
        refetchInterval: (query) => {
            const estado = query.state.data?.estado;
            return estado === 'PENDIENTE' || estado === 'EMITIDA' ? 5000 : false;
        },
    });

    if (isLoading || !data) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-stone-100">
                <Spinner size="lg" />
            </div>
        );
    }

    const { cabecera, items } = data;

    if (sunat?.pdf_disponible) {
        return <ComprobanteSunat id={String(boletaId)} sunat={sunat} onVolver={onVolver} />;
    }

    return (
        <div className="w-full h-full overflow-y-auto bg-stone-100 p-4 sm:p-8 flex flex-col items-center gap-4 font-mono text-black">
            <style>{`
                @media print {
                    @page {
                        margin: 0;
                        size: 80mm auto;
                    }
                    html, body {
                        height: auto !important;
                        min-height: auto !important;
                        background: white !important;
                        -webkit-print-color-adjust: exact;
                        margin: 0 !important;
                        padding: 0 !important;
                    }
                    .print-hidden { display: none !important; }
                    .receipt-container {
                        box-shadow: none !important;
                        border: none !important;
                        width: 80mm !important;
                        max-width: 80mm !important;
                        padding: 4mm !important;
                        margin: 0 !important;
                        background: white !important;
                        page-break-after: avoid !important;
                    }
                    /* Forzar color negro real para impresoras térmicas */
                    * { color: black !important; border-color: black !important; }
                }
            `}</style>

            {/* Action Buttons */}
            <div className="w-full max-w-[80mm] flex justify-between items-center print-hidden">
                <button
                    type="button"
                    className="flex items-center gap-2 px-3 py-2 bg-white text-stone-600 rounded-lg border border-stone-300 hover:bg-stone-50 transition-all text-xs font-bold uppercase"
                    onClick={onVolver}
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Volver</span>
                </button>

                <button
                    className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-lg font-bold uppercase text-xs hover:bg-stone-800 transition-all shadow-lg"
                    onClick={() => window.print()}
                >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir</span>
                </button>
            </div>

            {sunat?.habilitada && sunat.estado === 'SIN_EMITIR' && (
                <SolicitarBoletaElectronica boletaId={boletaId} />
            )}

            {sunat && <AvisoSunat id={String(boletaId)} sunat={sunat} />}

            {/* Receipt Container - Estilo Ticket Legible */}
            <div className="receipt-container bg-white w-full max-w-[80mm] p-4 shadow-xl text-xs leading-normal font-mono">

                {/* Header */}
                <div className="text-center mb-2">
                    <h1 className="font-bold text-base uppercase mb-1">SAUNA & PISCINA TROPICAL</h1>
                    <div className="text-[11px] leading-tight space-y-0.5">
                        <p>RUC: 10480425109</p>
                        <p>Cel: 981 776 888</p>
                        <p>AV. Confederación N° 646</p>
                        <p className="font-bold">SICUANI-CUSCO-PERÚ</p>
                    </div>
                </div>

                <div className="border-b border-dashed border-black my-2"></div>

                {/* Info Ticket */}
                <div className="text-[11px] mb-2 leading-tight space-y-0.5">
                    <div className="flex justify-between">
                        <span className="font-bold">FECHA:</span>
                        <span>{format(new Date(cabecera.creado_at || new Date()), "dd/MM/yy HH:mm", { locale: es })}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="font-bold">BOLETA:</span>
                        <span>{cabecera.numero_boleta}</span>
                    </div>
                    <div className="mt-1 flex gap-1">
                        <span className="font-bold whitespace-nowrap">CLIENTE:</span>
                        <span className="uppercase truncate">{cabecera.cliente_nombre || 'CLIENTE VARIOS'}</span>
                    </div>
                    {cabecera.cliente_dni && (
                        <div className="flex gap-1">
                            <span className="font-bold">DNI:</span>
                            <span>{cabecera.cliente_dni}</span>
                        </div>
                    )}
                </div>

                <div className="border-b border-black border-dashed mb-2"></div>

                {/* Items Table */}
                <table className="w-full text-[11px] mb-2">
                    <thead>
                        <tr className="text-left border-b border-black">
                            <th className="pb-1 w-full font-bold">DESCRIPCIÓN</th>
                            <th className="pb-1 text-center font-bold whitespace-nowrap px-1">CANT</th>
                            <th className="pb-1 text-right font-bold whitespace-nowrap">TOTAL</th>
                        </tr>
                    </thead>
                    <tbody className="divide-stone-400">
                        {items.map((item: any, idx: number) => (
                            <tr key={idx}>
                                <td className="py-1 align-top pr-1 leading-tight">
                                    {item.es_perdida && <span className="font-bold mr-1">[*P]</span>}
                                    {item.descripcion}
                                </td>
                                <td className="py-1 align-top text-center font-bold px-1">
                                    {item.cantidad}
                                </td>
                                <td className="py-1 align-top text-right font-bold whitespace-nowrap">
                                    {parseFloat(item.total || (item.cantidad * item.precio)).toFixed(2)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="border-b border-black border-dashed mb-2"></div>

                {/* Totals */}
                <div className="space-y-0.5 text-xs">
                    {(() => {
                        const subtotalItems = items.reduce((acc: number, item: any) => acc + (parseFloat(item.total) || (item.cantidad * item.precio)), 0);
                        const pagadoInicio = cabecera.pagado_inicio ? parseFloat(cabecera.monto_pagado_inicio || 0) : 0;
                        const descuento = parseFloat(cabecera.descuento || 0);
                        const totalFinal = parseFloat(cabecera.total);

                        return (
                            <>
                                <div className="flex justify-between">
                                    <span>SUBTOTAL:</span>
                                    <span>{subtotalItems.toFixed(2)}</span>
                                </div>

                                {descuento > 0 && (
                                    <div className="flex justify-between">
                                        <span>DESCUENTO:</span>
                                        <span>- {descuento.toFixed(2)}</span>
                                    </div>
                                )}

                                {pagadoInicio > 0 && (
                                    <div className="flex justify-between">
                                        <span>ADELANTO:</span>
                                        <span>- {pagadoInicio.toFixed(2)}</span>
                                    </div>
                                )}

                                <div className="flex justify-between font-bold text-sm mt-2 pt-1 border-t border-black">
                                    <span>TOTAL A PAGAR:</span>
                                    <span>S/ {totalFinal.toFixed(2)}</span>
                                </div>

                                {/* Desglose de Pago */}
                                <div className="mt-2 pt-1 text-[10px] border-t border-dotted border-black leading-tight">
                                    <div className="flex justify-between font-bold mb-1">
                                        <span>MÉTODO DE PAGO:</span>
                                    </div>
                                    {parseFloat(cabecera.monto_efectivo) > 0 && (
                                        <div className="flex justify-between">
                                            <span>EFECTIVO:</span>
                                            <span>{parseFloat(cabecera.monto_efectivo).toFixed(2)}</span>
                                        </div>
                                    )}
                                    {parseFloat(cabecera.monto_yape) > 0 && (
                                        <div className="flex justify-between">
                                            <span>YAPE:</span>
                                            <span>{parseFloat(cabecera.monto_yape).toFixed(2)}</span>
                                        </div>
                                    )}

                                </div>
                            </>
                        );
                    })()}
                </div>

                {/* Footer */}
                <div className="text-center mt-4 border-t border-black pt-2">
                    <p className="font-bold text-[11px] uppercase">¡Gracias por su preferencia!</p>
                </div>
            </div>
        </div>
    );
}

/**
 * El pedido del cliente: «¿me da mi boleta electrónica?».
 *
 * Aparece solo cuando nadie la ha pedido todavía (`estado === 'SIN_EMITIR'`) y
 * la facturación está configurada. Cualquier cajero con sesión puede pulsarlo
 * —no hace falta ser administrador—, igual que puede cobrar: es atender un
 * pedido del mostrador, no una corrección de gestión.
 */
function SolicitarBoletaElectronica({ boletaId }: { boletaId: number | string }) {
    const queryClient = useQueryClient();
    const [emitiendo, setEmitiendo] = useState(false);

    const emitir = async () => {
        setEmitiendo(true);
        try {
            await api.post('/boletas/emitir', { id: Number(boletaId) });
            await queryClient.invalidateQueries({ queryKey: ['boleta-sunat', boletaId] });
            toast.success('Emitiendo boleta electrónica…');
        } catch (e: any) {
            toast.error(e.response?.data?.error?.message || 'No se pudo emitir la boleta electrónica');
        } finally {
            setEmitiendo(false);
        }
    };

    return (
        <div className="print-hidden w-full max-w-[80mm] rounded-xl border border-slate-200 bg-white px-3 py-2.5 flex items-center gap-3 shadow-sm">
            <FileCheck2 className="w-4 h-4 text-slate-400 shrink-0" />
            <div className="flex-1 min-w-0">
                <p className="text-[12px] font-semibold text-slate-700">¿El cliente pide boleta electrónica?</p>
                <p className="text-[11px] text-slate-400 leading-tight">Este ticket ya vale como comprobante. Solo emite la de SUNAT si la pide.</p>
            </div>
            <button
                type="button"
                onClick={emitir}
                disabled={emitiendo}
                className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[10px] font-bold uppercase hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
                {emitiendo ? <Spinner size="sm" /> : 'Emitir'}
            </button>
        </div>
    );
}

/**
 * El comprobante con valor fiscal, tal cual lo genera la API.
 *
 * Se descarga como blob y no se enlaza directamente porque el PDF viaja
 * autenticado con el JWT en la cabecera: un `<iframe src="/boletas/pdf?...">`
 * a secas iría sin token y devolvería un 401.
 */
function ComprobanteSunat({ id, sunat, onVolver }: { id: string; sunat: EstadoSunat; onVolver: () => void }) {
    const marco = useRef<HTMLIFrameElement>(null);
    const [error, setError] = useState<string | null>(null);

    const { data: pdfUrl, isLoading } = useQuery({
        queryKey: ['boleta-pdf', id],
        queryFn: async () => {
            const res = await api.get(`/boletas/pdf?id=${id}`, { responseType: 'blob' });
            return URL.createObjectURL(res.data);
        },
        // El PDF se genera al firmar el XML, así que en los primeros segundos
        // tras emitir la API responde 409. Se reintenta en vez de dar el
        // comprobante por perdido.
        retry: 4,
        retryDelay: 2000,
        staleTime: Infinity,
        gcTime: Infinity,
    });

    // Sin esto, cada visita deja un blob colgado en memoria hasta recargar.
    useEffect(() => () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl); }, [pdfUrl]);

    const imprimir = () => {
        const ventana = marco.current?.contentWindow;
        try {
            if (!ventana) throw new Error('sin marco');
            ventana.focus();
            ventana.print();
        } catch {
            // Algunos navegadores no dejan imprimir un PDF incrustado. Abrirlo
            // aparte siempre funciona.
            if (pdfUrl) window.open(pdfUrl, '_blank');
        }
    };

    return (
        <div className="w-full h-full flex flex-col bg-stone-100">
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-white border-b border-stone-200">
                <button
                    type="button"
                    className="flex items-center gap-2 px-3 py-2 bg-white text-stone-600 rounded-lg border border-stone-300 hover:bg-stone-50 transition-all text-xs font-bold uppercase"
                    onClick={onVolver}
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Volver</span>
                </button>

                <div className="flex items-center gap-2 text-xs text-emerald-700 font-bold uppercase truncate">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                        {sunat.numero_completo ?? 'Boleta electrónica'}
                        {sunat.estado === 'ACEPTADA' && ' · aceptada por SUNAT'}
                        {sunat.estado === 'EMITIDA' && ' · enviada a SUNAT'}
                    </span>
                </div>

                <button
                    className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-lg font-bold uppercase text-xs hover:bg-stone-800 transition-all shadow-lg disabled:opacity-40"
                    onClick={imprimir}
                    disabled={!pdfUrl}
                >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir</span>
                </button>
            </div>

            {isLoading && (
                <div className="flex-1 flex flex-col items-center justify-center gap-3 text-stone-500">
                    <Spinner size="lg" />
                    <p className="text-xs uppercase font-bold">Preparando el comprobante…</p>
                </div>
            )}

            {!isLoading && !pdfUrl && (
                <div className="flex-1 flex flex-col items-center justify-center gap-2 text-stone-600 px-6 text-center">
                    <AlertTriangle className="w-8 h-8 text-amber-500" />
                    <p className="text-sm font-bold">No se pudo traer el comprobante</p>
                    <p className="text-xs">{error ?? 'Vuelve a intentarlo en unos segundos.'}</p>
                </div>
            )}

            {pdfUrl && (
                <iframe
                    ref={marco}
                    src={pdfUrl}
                    title="Boleta electrónica"
                    className="flex-1 w-full border-0"
                    onError={() => setError('El visor no pudo abrir el PDF.')}
                />
            )}
        </div>
    );
}

/**
 * El aviso que acompaña al ticket cuando ya se pidió la boleta electrónica
 * pero SUNAT todavía no la resuelve, o la rechazó.
 *
 * Importa que el cajero sepa distinguir «va en camino» de «SUNAT la
 * rechazó»: lo primero se resuelve solo, lo segundo necesita que alguien mire.
 * No aparece si nadie la ha pedido —ese caso lo cubre
 * `SolicitarBoletaElectronica`— ni si ya está aceptada o solo enviada, que
 * tienen su propia pantalla (`ComprobanteSunat`).
 */
function AvisoSunat({ id, sunat }: { id: string; sunat: EstadoSunat }) {
    const queryClient = useQueryClient();
    const [reintentando, setReintentando] = useState(false);
    const esAdmin = useEsAdmin();

    if (!sunat.habilitada || sunat.estado === 'SIN_EMITIR') return null;
    if (sunat.estado === 'ACEPTADA' || sunat.estado === 'EMITIDA') return null;

    const enCamino = sunat.estado === 'PENDIENTE';

    const reemitir = async () => {
        setReintentando(true);
        try {
            await api.post('/boletas/reemitir', { id: Number(id) });
            await queryClient.invalidateQueries({ queryKey: ['boleta-sunat', id] });
            toast.success('Reintento lanzado');
        } catch (e: any) {
            toast.error(e.response?.data?.error?.message || 'No se pudo reintentar');
        } finally {
            setReintentando(false);
        }
    };

    return (
        <div
            className={`print-hidden w-full max-w-[80mm] rounded-lg border p-3 text-[11px] leading-tight ${
                enCamino
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
        >
            <div className="flex items-start gap-2">
                {enCamino ? <Clock className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
                <div className="flex-1">
                    <p className="font-bold uppercase">
                        {enCamino ? 'Boleta electrónica en camino' : 'Boleta electrónica no emitida'}
                    </p>
                    <p className="mt-1">
                        {enCamino
                            ? 'Este ticket vale como comprobante de lo cobrado. El comprobante de SUNAT aparecerá aquí solo, en cuanto se emita.'
                            : (sunat.sunat_description || sunat.ultimo_error || 'Revisa el estado con el administrador.')}
                    </p>

                    {!enCamino && esAdmin && (
                        <button
                            type="button"
                            onClick={reemitir}
                            disabled={reintentando}
                            className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-rose-600 text-white font-bold uppercase text-[10px] disabled:opacity-50"
                        >
                            <RefreshCw className={`w-3 h-3 ${reintentando ? 'animate-spin' : ''}`} />
                            Reintentar emisión
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
