// frontend/src/pages/BoletaViewPage.tsx
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Printer, ArrowLeft } from 'lucide-react';
import { Spinner } from '../components/ui';
import api from '../api/axios.config';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function BoletaViewPage() {
    const { id } = useParams();

    const { data, isLoading } = useQuery({
        queryKey: ['boleta', id],
        queryFn: async () => {
            const res = await api.get(`/boletas/detalle?id=${id}`);
            return res.data.data;
        }
    });

    if (isLoading) return <div className="h-screen flex items-center justify-center"><Spinner size="lg" /></div>;

    const { cabecera, items } = data;

    return (
        <div className="bg-stone-100 p-8 flex flex-col items-center gap-6 font-mono text-black">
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
            <div className="w-full max-w-[80mm] flex justify-between items-center print-hidden mb-2 z-50">
                <button
                    type="button"
                    className="flex items-center gap-2 px-3 py-2 bg-white text-stone-600 rounded-lg border border-stone-300 hover:bg-stone-50 transition-all text-xs font-bold uppercase"
                    onClick={() => {
                        window.history.length > 1 ? window.history.back() : window.close();
                    }}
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
