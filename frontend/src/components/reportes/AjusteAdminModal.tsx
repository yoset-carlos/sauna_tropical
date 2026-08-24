import { useState, useEffect, useMemo } from 'react';
import { Modal, BusquedaDiferida } from '../ui';
import api from '../../api/axios.config';
import { BoletaModal } from '../boletas/BoletaModal';
import toast from 'react-hot-toast';
import { Trash2, CreditCard, DollarSign, LayoutList, Plus, Minus, Search, Users, Baby, User, Star, Coffee, Apple, Printer } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatCurrency } from '../../utils/exportUtils';
import { motion, AnimatePresence } from 'framer-motion';

interface AjusteAdminModalProps {
    isOpen: boolean;
    onClose: () => void;
    boleta: any;
}

export default function AjusteAdminModal({ isOpen, onClose, boleta }: AjusteAdminModalProps) {
    const queryClient = useQueryClient();
    const [loading, setLoading] = useState(false);
    const [accion, setAccion] = useState<'METODO' | 'MONTO' | 'DETALLE' | 'CANCELAR' | null>(null);
    const [imprimir, setImprimir] = useState(true);

    /*
     * Ticket a la vista. Se pinta EN LUGAR de este modal —no encima— porque el
     * ajuste ya terminó cuando aparece: apilarlo dejaría detrás un formulario
     * que ya no se puede usar.
     */
    const [ticketId, setTicketId] = useState<number | null>(null);
    const [nuevoMetodo, setNuevoMetodo] = useState('EFECTIVO');
    const [motivoAnulacion, setMotivoAnulacion] = useState('');
    const [nuevoMonto, setNuevoMonto] = useState('');
    const [counts, setCounts] = useState<any>({});
    const [consumosEdit, setConsumosEdit] = useState<any[]>([]);
    const [busqueda, setBusqueda] = useState('');
    const [showSelector, setShowSelector] = useState(false);

    const { data: itemsData } = useQuery({
        queryKey: ['ajuste-items', boleta?.id],
        queryFn: async () => {
            const res = await api.get(`/boletas/items?id=${boleta.id}`);
            return res.data.data;
        },
        enabled: accion === 'DETALLE' && !!boleta?.id
    });

    const { data: productos } = useQuery({
        queryKey: ['productos'],
        queryFn: async () => {
            const res = await api.get('/productos');
            return res.data.data;
        }
    });

    const { data: tarifas } = useQuery({
        queryKey: ['tarifas'],
        queryFn: async () => {
            const res = await api.get('/tarifas');
            return res.data.data;
        }
    });

    // Memoizado y sacado del JSX: eran ~277 productos refiltrados en cada render
    // del modal, y el modal se re-renderiza con cada cambio del formulario.
    const productosFiltrados = useMemo(() => {
        const termino = busqueda.toLowerCase();
        return productos?.filter((p: any) =>
            (p.nombre || '').toLowerCase().includes(termino) && p.ubicacion !== 'COCINA'
        );
    }, [productos, busqueda]);

    const tarifaToKey = (categoria: string): string => {
        const cat = categoria.toUpperCase().trim();
        if (cat.includes('ADULTO') && !cat.includes('MAYOR')) return 'cantidad_adultos';
        if (cat.includes('NI') && !cat.includes('NIVEL')) return 'cantidad_ninos';
        if (cat.includes('ADOLESC')) return 'cantidad_adolescentes';
        if (cat.includes('MAYOR')) return 'cantidad_adultos_mayores';
        if (cat.includes('ACADEMIA')) return 'cantidad_academia';
        return 'cantidad_' + categoria.toLowerCase().trim().replace(/[^a-z0-9_]+/g, '_');
    };

    useEffect(() => {
        if (itemsData && accion === 'DETALLE') {
            setCounts(itemsData.counts || {});
            setConsumosEdit(itemsData.consumos || []);
        }
        if (accion === 'MONTO' && boleta?.total) {
            setNuevoMonto(boleta.total.toString());
        }
    }, [itemsData, accion, boleta]);

    const handleAjuste = async () => {
        setLoading(true);
        try {
            if (accion === 'CANCELAR') {
                if (!motivoAnulacion.trim()) {
                    toast.error('Debes indicar un motivo para anular');
                    return;
                }
                await api.post('/boletas/anular', { id: boleta.id, motivo: motivoAnulacion });
                toast.success('Venta anulada correctamente');
            } else if (accion === 'METODO') {
                await api.post('/boletas/cambiar-metodo', { id: boleta.id, metodo: nuevoMetodo });
                toast.success('Método de pago actualizado');
            } else if (accion === 'MONTO') {
                if (!nuevoMonto || isNaN(Number(nuevoMonto)) || Number(nuevoMonto) < 0) {
                    toast.error('Ingrese un monto válido');
                    return;
                }
                await api.post('/boletas/cambiar-monto', { id: boleta.id, monto: Number(nuevoMonto) });
                toast.success('Monto actualizado correctamente');
            } else if (accion === 'DETALLE') {
                await api.post('/boletas/items/update', {
                    ingreso_id: boleta.id,
                    counts,
                    consumos: consumosEdit
                });
                toast.success('Detalle de venta actualizado correctamente');
            }
            queryClient.invalidateQueries({ queryKey: ['boletas'] });
            queryClient.invalidateQueries({ queryKey: ['historial-ventas'] });
            queryClient.invalidateQueries({ queryKey: ['boleta', boleta.boleta_id] });
            queryClient.invalidateQueries({ queryKey: ['ajuste-items', boleta.id] });

            if (imprimir) {
                /*
                 * El ticket sale en un diálogo, no en una pestaña nueva, y este
                 * modal NO se cierra todavía: lo hace cuando se cierre el ticket.
                 * Cerrarlo antes desmontaría el diálogo recién abierto.
                 *
                 * La espera se conserva: los datos acaban de escribirse y el
                 * ticket los relee de la base.
                 */
                setTimeout(() => setTicketId(boleta.boleta_id), 500);
                return;
            }

            onClose();
        } catch (error: any) {
            const errData = error.response?.data?.error;
            const errMsg = errData?.message || errData || 'Error al procesar el ajuste';
            toast.error(typeof errMsg === 'string' ? errMsg : 'Error al procesar el ajuste');
        } finally {
            setLoading(false);
        }
    };

    /*
     * Al cerrar el ticket se cierra también el ajuste: el guardado que lo abrió
     * ya se completó, y `onClose()` estaba pospuesto justo para este momento.
     */
    if (ticketId !== null) {
        return (
            <BoletaModal
                boletaId={ticketId}
                onClose={() => {
                    setTicketId(null);
                    onClose();
                }}
            />
        );
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Ajuste Directo de Venta - ${boleta?.comprobante}`}
            size={(accion === 'METODO' || accion === 'MONTO' || accion === 'CANCELAR') ? 'lg' : '2xl'}
        >
            {/* Los márgenes negativos cancelan el padding del Modal, que es p-4 en móvil y p-10 desde sm */}
            <div className={`-m-4 sm:-m-10 flex flex-col lg:flex-row overflow-hidden rounded-b-card transition-colors duration-300 ${(accion === 'METODO' || accion === 'MONTO' || accion === 'CANCELAR') ? 'min-h-[350px]' : 'min-h-[600px]'}`}>
                <AnimatePresence mode="wait">
                    {!accion ? (
                        <div className="flex-1 p-6 md:p-12 bg-sauna-surface">
                            <div className="mb-12">
                                <h2 className="text-sm font-black text-sauna-ink-muted uppercase tracking-[0.3em] mb-2">Panel de Control</h2>
                                <p className="text-2xl font-black text-sauna-ink tracking-tighter">¿Qué desea ajustar en este registro?</p>
                            </div>

                            <motion.div
                                key="options"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className="grid grid-cols-1 sm:grid-cols-2 gap-6"
                            >
                                <button
                                    onClick={() => setAccion('METODO')}
                                    className="group p-8 rounded-modal bg-sauna-control hover:bg-sauna-green-hover transition-colors duration-500 text-left relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-30 transition-opacity">
                                        <CreditCard className="w-20 h-20 text-sauna-ink group-hover:text-sauna-on-accent" />
                                    </div>
                                    <div className="w-12 h-12 bg-sauna-green-soft rounded-card flex items-center justify-center text-sauna-green mb-6 group-hover:bg-sauna-on-accent/20 group-hover:text-sauna-on-accent transition-colors">
                                        <CreditCard className="w-6 h-6" />
                                    </div>
                                    <h3 className="font-black text-sauna-ink text-lg uppercase tracking-tight group-hover:text-sauna-on-accent transition-colors">Método de Pago</h3>
                                    <p className="text-xs text-sauna-ink-muted font-bold uppercase tracking-widest mt-2 group-hover:text-sauna-on-accent/80 transition-colors">Cambiar entre Efectivo, Yape, etc.</p>
                                </button>

                                <button
                                    onClick={() => setAccion('MONTO')}
                                    className="group p-8 rounded-modal bg-sauna-control hover:bg-sauna-green-hover transition-colors duration-500 text-left relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-30 transition-opacity">
                                        <DollarSign className="w-20 h-20 text-sauna-ink group-hover:text-sauna-on-accent" />
                                    </div>
                                    <div className="w-12 h-12 bg-sauna-green-soft rounded-card flex items-center justify-center text-sauna-green mb-6 group-hover:bg-sauna-on-accent/20 group-hover:text-sauna-on-accent transition-colors">
                                        <DollarSign className="w-6 h-6" />
                                    </div>
                                    <h3 className="font-black text-sauna-ink text-lg uppercase tracking-tight group-hover:text-sauna-on-accent transition-colors">Monto Total</h3>
                                    <p className="text-xs text-sauna-ink-muted font-bold uppercase tracking-widest mt-2 group-hover:text-sauna-on-accent/80 transition-colors">Ajustar el precio final de la boleta.</p>
                                </button>

                                <button
                                    onClick={() => setAccion('DETALLE')}
                                    className="group p-8 rounded-modal bg-sauna-control hover:bg-sauna-warning transition-colors duration-500 text-left relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-30 transition-opacity">
                                        <LayoutList className="w-20 h-20 text-sauna-ink group-hover:text-sauna-on-accent" />
                                    </div>
                                    <div className="w-12 h-12 bg-sauna-warning-soft rounded-card flex items-center justify-center text-sauna-warning mb-6 group-hover:bg-sauna-on-accent/20 group-hover:text-sauna-on-accent transition-colors">
                                        <LayoutList className="w-6 h-6" />
                                    </div>
                                    <h3 className="font-black text-sauna-ink text-lg uppercase tracking-tight group-hover:text-sauna-on-accent transition-colors">Detalle de Venta</h3>
                                    <p className="text-xs text-sauna-ink-muted font-bold uppercase tracking-widest mt-2 group-hover:text-sauna-on-accent/80 transition-colors">Editar visitantes y consumos.</p>
                                </button>

                                <button
                                    onClick={() => setAccion('CANCELAR')}
                                    className="group p-8 rounded-modal bg-sauna-control hover:bg-sauna-danger transition-colors duration-500 text-left relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-30 transition-opacity">
                                        <Trash2 className="w-20 h-20 text-sauna-ink group-hover:text-sauna-on-accent" />
                                    </div>
                                    <div className="w-12 h-12 bg-sauna-danger-soft rounded-card flex items-center justify-center text-sauna-danger mb-6 group-hover:bg-sauna-on-accent/20 group-hover:text-sauna-on-accent transition-colors">
                                        <Trash2 className="w-6 h-6" />
                                    </div>
                                    <h3 className="font-black text-sauna-ink text-lg uppercase tracking-tight group-hover:text-sauna-on-accent transition-colors">Anular Registro</h3>
                                    <p className="text-xs text-sauna-ink-muted font-bold uppercase tracking-widest mt-2 group-hover:text-sauna-on-accent/80 transition-colors">Eliminar venta y liberar stock.</p>
                                </button>
                            </motion.div>
                        </div>
                    ) : (
                        // flex-col por defecto: en fila, el hijo w-full empujaba al hermano fuera del modal
                        <div className={`flex flex-col lg:flex-row w-full transition-colors duration-300 ${(accion === 'METODO' || accion === 'MONTO' || accion === 'CANCELAR') ? 'min-h-[350px]' : 'min-h-[600px]'}`}>
                            {/* Panel Izquierdo (Summary Style) */}
                            <div className={`bg-sauna-control flex flex-col shrink-0 border-b lg:border-b-0 lg:border-r border-sauna-border transition-colors duration-300 ${(accion === 'METODO' || accion === 'MONTO' || accion === 'CANCELAR') ? 'w-full lg:w-[250px] p-4 sm:p-5' : 'w-full lg:w-[380px] p-5 sm:p-10'}`}>
                                <div className="flex items-center gap-3 mb-10">
                                    <div className="w-10 h-10 bg-sauna-green rounded-xl flex items-center justify-center text-sauna-on-accent shadow-lg">
                                        <LayoutList className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h2 className="text-2xs font-black text-sauna-ink-muted uppercase tracking-[0.2em] leading-none mb-1">Registro</h2>
                                        <p className="text-sm font-black text-sauna-ink tracking-tight">{boleta?.comprobante}</p>
                                    </div>
                                </div>

                                <div className="space-y-6 flex-1 overflow-y-auto custom-scrollbar pr-2 py-4">
                                    {/* Visitantes Summary Section */}
                                    <div className="p-6 bg-sauna-warning-soft/50 border border-sauna-warning/20 rounded-modal">
                                        <div className="flex items-center gap-2 mb-4">
                                            <div className="w-1.5 h-4 bg-sauna-warning rounded-full" />
                                            <h3 className="text-2xs font-black text-sauna-ink-secondary uppercase tracking-widest">Subtotal Acceso</h3>
                                        </div>
                                        <div className="space-y-3">
                                            {['cantidad_adultos', 'cantidad_ninos', 'cantidad_adolescentes', 'cantidad_academia'].map((key) => {
                                                const val = counts[key] || 0;
                                                const label = {
                                                    cantidad_ninos: 'Niños',
                                                    cantidad_adolescentes: 'Adolescentes',
                                                    cantidad_adultos: 'Adultos',
                                                    cantidad_academia: 'Academia'
                                                }[key];

                                                if (val === 0 && accion !== 'DETALLE') return null;

                                                return (
                                                    <div key={key} className="flex justify-between items-center text-xs group/item">
                                                        <div className="flex items-center gap-2">
                                                            {accion === 'DETALLE' && val > 0 && (
                                                                <button
                                                                    onClick={() => setCounts((prev: any) => ({ ...prev, [key]: 0 }))}
                                                                    className="p-1 hover:bg-sauna-danger-soft text-sauna-danger rounded transition-colors"
                                                                    title="Eliminar"
                                                                >
                                                                    <Trash2 className="w-3 h-3" />
                                                                </button>
                                                            )}
                                                            <span className="font-bold text-sauna-ink-secondary uppercase tracking-widest">{label}</span>
                                                        </div>
                                                        <span className="font-black text-sauna-ink bg-sauna-surface px-3 py-1 rounded-control border border-sauna-warning/20 shadow-sm">{val} Pax</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* SECCIÓN: CONSUMOS & ALQUILER */}
                                    {(() => {
                                        const items = consumosEdit.filter(c => c.tipo === 'VENTA' || c.tipo === 'ALQUILER');
                                        if (items.length === 0 && accion !== 'DETALLE') return null;
                                        return (
                                            <div className="space-y-4">
                                                <div className="flex items-center gap-2 pt-2 px-2">
                                                    <div className="w-1.5 h-4 bg-sauna-green rounded-full" />
                                                    <h3 className="text-2xs font-black text-sauna-ink uppercase tracking-widest">Consumos & Alquiler</h3>
                                                </div>
                                                <div className="space-y-2">
                                                    {items.map((c) => {
                                                        const originalIndex = consumosEdit.findIndex(orig => orig === c);
                                                        return (
                                                            <motion.div
                                                                layout
                                                                key={`${c.producto_id}-${originalIndex}`}
                                                                className="p-3 bg-sauna-surface border border-sauna-border rounded-card flex items-center justify-between group shadow-sm hover:shadow-md transition-colors"
                                                            >
                                                                <div className="flex items-center gap-2.5">
                                                                    <div className="w-7 h-7 bg-sauna-green rounded-control flex items-center justify-center text-sauna-on-accent text-2xs font-black">{c.cantidad}</div>
                                                                    <div>
                                                                        <p className="text-3xs font-black text-sauna-ink uppercase tracking-tighter truncate max-w-[120px] leading-tight">{c.nombre}</p>
                                                                        <p className="text-3xs font-bold text-sauna-green">S/ {(c.cantidad * c.precio_unitario).toFixed(2)}</p>
                                                                    </div>
                                                                </div>
                                                                {accion === 'DETALLE' && (
                                                                    <div className="flex gap-1.5 items-center">
                                                                        <button onClick={() => setConsumosEdit(prev => prev.map((item, idx) => idx === originalIndex ? { ...item, cantidad: Math.max(1, item.cantidad - 1) } : item))} className="w-7 h-7 rounded-xl bg-sauna-control hover:bg-sauna-border flex items-center justify-center text-sauna-ink-secondary transition-[color,background-color,border-color,transform] active:scale-90 shadow-sm"><Minus className="w-3 h-3" /></button>
                                                                        <button onClick={() => setConsumosEdit(prev => prev.map((item, idx) => idx === originalIndex ? { ...item, cantidad: item.cantidad + 1 } : item))} className="w-7 h-7 rounded-xl bg-sauna-ink text-sauna-canvas hover:opacity-90 flex items-center justify-center transition-[transform,opacity] active:scale-90 shadow-sm"><Plus className="w-3 h-3" /></button>
                                                                        <button onClick={() => setConsumosEdit(prev => prev.filter((_, idx) => idx !== originalIndex))} className="w-7 h-7 rounded-xl bg-sauna-danger-soft hover:bg-sauna-danger flex items-center justify-center text-sauna-danger transition-[color,background-color,border-color,transform] active:scale-90 ml-1 shadow-sm"><Trash2 className="w-3 h-3" /></button>
                                                                    </div>
                                                                )}
                                                            </motion.div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    {/* SECCIÓN: SERVICIOS */}
                                    {(() => {
                                        const items = consumosEdit.filter(c => c.tipo === 'SERVICIO');
                                        if (items.length === 0 && accion !== 'DETALLE') return null;
                                        return (
                                            <div className="space-y-4">
                                                <div className="flex items-center gap-2 pt-2 px-2">
                                                    <div className="w-1.5 h-4 bg-sauna-green rounded-full" />
                                                    <h3 className="text-2xs font-black text-sauna-ink uppercase tracking-widest">Servicios (Saunas)</h3>
                                                </div>
                                                <div className="space-y-2">
                                                    {items.map((c) => {
                                                        const originalIndex = consumosEdit.findIndex(orig => orig === c);
                                                        return (
                                                            <motion.div
                                                                layout
                                                                key={`${c.producto_id}-${originalIndex}`}
                                                                className="p-3 bg-sauna-surface border border-sauna-green/20 rounded-card flex items-center justify-between group shadow-sm hover:shadow-md transition-colors"
                                                            >
                                                                <div className="flex items-center gap-2.5">
                                                                    <div className="w-7 h-7 bg-sauna-green rounded-control flex items-center justify-center text-sauna-on-accent text-2xs font-black">{c.cantidad}</div>
                                                                    <div>
                                                                        <p className="text-3xs font-black text-sauna-ink uppercase tracking-tighter truncate max-w-[120px] leading-tight">{c.nombre}</p>
                                                                        <p className="text-3xs font-bold text-sauna-green">S/ {(c.cantidad * c.precio_unitario).toFixed(2)}</p>
                                                                    </div>
                                                                </div>
                                                                {accion === 'DETALLE' && (
                                                                    <div className="flex gap-1.5 items-center">
                                                                        <button onClick={() => setConsumosEdit(prev => prev.map((item, idx) => idx === originalIndex ? { ...item, cantidad: Math.max(1, item.cantidad - 1) } : item))} className="w-7 h-7 rounded-xl bg-sauna-green-soft hover:bg-sauna-green-soft flex items-center justify-center text-sauna-green transition-[color,background-color,border-color,transform] active:scale-90 shadow-sm"><Minus className="w-3 h-3" /></button>
                                                                        <button onClick={() => setConsumosEdit(prev => prev.map((item, idx) => idx === originalIndex ? { ...item, cantidad: item.cantidad + 1 } : item))} className="w-7 h-7 rounded-xl bg-sauna-green text-sauna-on-accent hover:bg-sauna-green-hover flex items-center justify-center transition-[color,background-color,border-color,transform] active:scale-90 shadow-sm"><Plus className="w-3 h-3" /></button>
                                                                        <button onClick={() => setConsumosEdit(prev => prev.filter((_, idx) => idx !== originalIndex))} className="w-7 h-7 rounded-xl bg-sauna-danger-soft hover:bg-sauna-danger flex items-center justify-center text-sauna-danger transition-[color,background-color,border-color,transform] active:scale-90 ml-1 shadow-sm"><Trash2 className="w-3 h-3" /></button>
                                                                    </div>
                                                                )}
                                                            </motion.div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    {/* SECCIÓN: PAGO ANTICIPADO */}
                                    {boleta?.pagado_inicio && (
                                        <div className="p-4 bg-sauna-green-soft/50 border border-sauna-green/20 rounded-modal mt-4">
                                            <div className="flex justify-between items-center text-2xs font-black tracking-widest text-sauna-green">
                                                <span className="uppercase tracking-widest">Pagado al Inicio (-)</span>
                                                <span className="text-sm font-black tracking-tight">S/ {parseFloat(boleta.monto_pagado_inicio || 0).toFixed(2)}</span>
                                            </div>
                                        </div>
                                    )}

                                </div>

                                {/* Cuadro de Total Negro (Más pequeño y compacto) */}
                                {accion !== 'METODO' && (
                                    <div className="mt-4 p-5 bg-sauna-ink rounded-modal shadow-xl relative overflow-hidden group">
                                        <div className="absolute top-0 right-0 w-16 h-16 bg-sauna-canvas/10 rounded-full -mr-8 -mt-8 transition-transform duration-700 group-hover:scale-150" />
                                        <div className="relative z-10">
                                            <span className="text-3xs font-black text-sauna-canvas/70 uppercase tracking-[0.3em] mb-2 block">Total Estimado</span>
                                            <div className="flex items-baseline justify-between gap-1 text-sauna-canvas">
                                                <span className="text-sm font-black text-sauna-canvas/70">S/</span>
                                                <span className="text-3xl font-black tracking-tighter">
                                                    {(() => {
                                                        // Si estamos editando el monto manual, mostrar eso en tiempo real
                                                        if (accion === 'MONTO') {
                                                            const val = parseFloat(nuevoMonto);
                                                            return isNaN(val) ? '0.00' : val.toFixed(2);
                                                        }

                                                        // Si no estamos editando detalles, mostrar el total original de la boleta
                                                        if (accion === 'CANCELAR' || (accion === null)) {
                                                            return (Number(boleta?.total) || 0).toFixed(2);
                                                        }

                                                        // Lógica completa solo para 'DETALLE'
                                                        let total = 0;
                                                        const tarMap: any = {};
                                                        tarifas?.forEach((t: any) => {
                                                            if (!t.categoria) return;
                                                            let cat = t.categoria.toUpperCase();
                                                            if (cat.startsWith('NI') && !cat.startsWith('NIVEL')) cat = 'NINO';
                                                            tarMap[cat] = Number(t.precio) || 0;
                                                        });

                                                        if (counts) {
                                                            total += (Number(counts.cantidad_ninos) || 0) * (tarMap['NINO'] || 0);
                                                            total += (Number(counts.cantidad_adolescentes) || 0) * (tarMap['ADOLESCENTE'] || 0);
                                                            total += (Number(counts.cantidad_adultos) || 0) * (tarMap['ADULTO'] || 0);
                                                            total += (Number(counts.cantidad_academia) || 0) * (tarMap['ACADEMIA'] || 0);
                                                        }

                                                        consumosEdit?.forEach(c => {
                                                            total += (Number(c.cantidad) || 0) * (Number(c.precio_unitario) || 0);
                                                        });

                                                        return formatCurrency(total).replace('S/ ', '');
                                                    })()}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {accion === 'METODO' && (
                                    <div className="mt-4 flex flex-col gap-3">
                                        {/* Buttons removed from sidebar */}
                                    </div>
                                )}
                            </div>

                            {/* Panel Derecho (Action Style) */}
                            <div className={`flex-1 bg-sauna-surface flex flex-col relative overflow-hidden transition-colors duration-300 ${(accion === 'METODO' || accion === 'MONTO' || accion === 'CANCELAR') ? 'p-5' : 'p-10'}`}>
                                <button
                                    onClick={() => { setAccion(null); setCounts({}); setConsumosEdit([]); }}
                                    className="absolute top-8 right-8 p-3 hover:bg-sauna-control rounded-card text-sauna-ink-muted transition-colors"
                                >
                                    <Minus className="w-6 h-6 rotate-90" />
                                </button>

                                <div className="mb-8 pr-12">
                                    <div className="inline-flex items-center gap-2 bg-sauna-green-soft px-4 py-2 rounded-card border border-sauna-green/20 text-sauna-green mb-4">
                                        <div className="w-2 h-2 rounded-full bg-sauna-green animate-pulse" />
                                        <span className="text-2xs font-black uppercase tracking-[0.2em]">Configuración Actual</span>
                                    </div>
                                    <h3 className="text-2xl font-black text-sauna-ink tracking-tighter">
                                        {accion === 'DETALLE' ? 'Ajustar Detalle de Venta' : accion?.replace('_', ' ')}
                                    </h3>
                                </div>

                                <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                                    {accion === 'METODO' && (
                                        <div className="space-y-4">
                                            <div>
                                                <p className="text-xs font-bold text-sauna-ink-muted uppercase tracking-widest pl-2 mb-4">Seleccione el nuevo medio de pago para esta venta</p>
                                                <div className="grid grid-cols-2 gap-3">
                                                    {['EFECTIVO', 'YAPE'].map(m => (
                                                        <button
                                                            key={m}
                                                            onClick={() => setNuevoMetodo(m)}
                                                            className={`p-4 rounded-modal border-2 text-xs font-black transition-colors flex flex-col items-center gap-2 ${nuevoMetodo === m
 ? 'bg-sauna-ink text-sauna-canvas border-sauna-ink shadow-xl scale-[1.02]'
 : 'bg-sauna-surface text-sauna-ink-secondary border-sauna-border hover:border-sauna-green hover:bg-sauna-green-soft/20'
 }`}
                                                        >
                                                            <CreditCard className={`w-5 h-5 ${nuevoMetodo === m ? 'text-sauna-green' : 'text-sauna-ink-muted'}`} />
                                                            {m}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="pt-4">
                                                <div className="flex gap-3">
                                                    <button
                                                        onClick={() => setAccion(null)}
                                                        className="flex-1 py-4 bg-sauna-surface border border-sauna-border text-sauna-ink-muted font-black text-xs rounded-modal hover:bg-sauna-control hover:text-sauna-ink-secondary uppercase tracking-[0.2em] transition-colors"
                                                    >
                                                        Regresar
                                                    </button>
                                                    <button
                                                        onClick={handleAjuste}
                                                        disabled={loading}
                                                        className="flex-[2] py-4 bg-sauna-green text-sauna-on-accent font-black text-xs rounded-modal hover:bg-sauna-green-hover shadow-xl uppercase tracking-[0.2em] transition-[color,background-color,border-color,transform,opacity] active:scale-95 disabled:opacity-50"
                                                    >
                                                        {loading ? 'Procesando...' : 'Confirmar Cambio'}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {accion === 'MONTO' && (
                                        <div className="space-y-4 max-w-md mx-auto flex flex-col h-full">
                                            <div className="flex-1 space-y-4">
                                                <div className="text-center space-y-2">
                                                    <h4 className="text-xs font-black text-sauna-ink-muted uppercase tracking-widest">Ingrese el nuevo valor</h4>
                                                    <p className="text-2xs text-sauna-ink-muted">Se aplicará un ajuste de descuento automático.</p>
                                                </div>
                                                <div className="relative group">
                                                    <span className="absolute left-6 top-1/2 -translate-y-1/2 font-black text-sauna-ink-muted text-2xl sm:text-3xl group-focus-within:text-sauna-green transition-colors">S/</span>
                                                    <input
                                                        type="text"
                                                        inputMode="decimal"
                                                        className="w-full pl-12 sm:pl-16 pr-4 sm:pr-8 py-4 sm:py-6 rounded-modal border-2 border-sauna-border focus:border-sauna-green focus:ring-[10px] focus:ring-sauna-green/5 font-black text-3xl text-sauna-ink outline-none transition-colors shadow-inner bg-sauna-control/50 focus:bg-sauna-surface"
                                                        placeholder="0.00"
                                                        value={nuevoMonto}
                                                        onChange={(e) => {
                                                            const val = e.target.value;
                                                            if (/^[0-9.,]*$/.test(val)) setNuevoMonto(val);
                                                        }}
                                                        autoFocus
                                                    />
                                                </div>

                                                <div className="space-y-4 px-4">
                                                    {/* Calculation Details */}
                                                    {(() => {
                                                        const current = parseFloat(nuevoMonto.replace(',', '.'));
                                                        const original = parseFloat(boleta?.total || 0);

                                                        if (!isNaN(current) && !isNaN(original)) {
                                                            const diff = original - current;
                                                            const isDiscount = diff > 0;

                                                            if (Math.abs(diff) > 0.01) {
                                                                return (
                                                                    <div className={`p-4 rounded-card flex items-center justify-between ${isDiscount ? 'bg-sauna-green-soft text-sauna-green' : 'bg-sauna-warning-soft text-sauna-warning'}`}>
                                                                        <span className="text-xs font-bold uppercase tracking-widest">
                                                                            {isDiscount ? 'Descuento Aplicado' : 'Aumento Aplicado'}
                                                                        </span>
                                                                        <span className="text-lg font-black">
                                                                            S/ {Math.abs(diff).toFixed(2)}
                                                                        </span>
                                                                    </div>
                                                                );
                                                            }
                                                        }
                                                        return null;
                                                    })()}

                                                    {/* Observation Input */}
                                                    <div className="space-y-2">
                                                        <label className="text-2xs font-black text-sauna-ink-muted uppercase tracking-widest pl-2">
                                                            Motivo / Observación
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={motivoAnulacion}
                                                            onChange={(e) => setMotivoAnulacion(e.target.value)}
                                                            placeholder="Ej: Descuento autorizado, Error de tipeo..."
                                                            className="w-full p-4 rounded-card bg-sauna-control border-2 border-transparent focus:bg-sauna-surface focus:border-sauna-border outline-none text-sm font-bold text-sauna-ink-secondary transition-colors placeholder:text-sauna-ink-muted"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="pt-2 border-t border-sauna-border w-full">
                                                <div className="flex gap-3">
                                                    <button
                                                        onClick={() => setAccion(null)}
                                                        className="flex-1 py-4 bg-sauna-surface border border-sauna-border text-sauna-ink-muted font-black text-xs rounded-modal hover:bg-sauna-control hover:text-sauna-ink-secondary uppercase tracking-[0.2em] transition-colors"
                                                    >
                                                        Regresar
                                                    </button>
                                                    <button
                                                        onClick={handleAjuste}
                                                        disabled={loading}
                                                        className="flex-[2] py-4 bg-sauna-green text-sauna-on-accent font-black text-xs rounded-modal hover:bg-sauna-green-hover shadow-xl uppercase tracking-[0.2em] transition-[color,background-color,border-color,transform,opacity] active:scale-95 disabled:opacity-50"
                                                    >
                                                        {loading ? 'Procesando...' : 'Confirmar Monto'}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {accion === 'CANCELAR' && (
                                        <div className="space-y-4 flex flex-col h-full max-w-md mx-auto">
                                            <div className="flex-1 space-y-4">
                                                <div className="p-4 bg-sauna-danger-soft border border-sauna-danger/20 rounded-modal flex items-center gap-4">
                                                    <div className="w-12 h-12 bg-sauna-surface rounded-card flex items-center justify-center text-sauna-danger shadow-sm shrink-0">
                                                        <Trash2 className="w-6 h-6" />
                                                    </div>
                                                    <div>
                                                        <h4 className="text-xs font-black text-sauna-danger uppercase tracking-widest mb-1">Confirmar Anulación</h4>
                                                        <p className="text-2xs text-sauna-danger font-medium leading-tight">Esta acción revertirá la venta y el stock.</p>
                                                    </div>
                                                </div>

                                                <div className="space-y-3 px-2">
                                                    <label className="flex items-center gap-3 p-3 rounded-card border border-sauna-border bg-sauna-control cursor-pointer group hover:bg-sauna-surface hover:border-sauna-danger/20 transition-colors">
                                                        <input type="checkbox" defaultChecked className="w-5 h-5 rounded-control border-sauna-border-strong text-sauna-danger focus:ring-sauna-danger accent-sauna-danger" />
                                                        <div>
                                                            <span className="block text-2xs font-black text-sauna-ink-secondary uppercase tracking-wider group-hover:text-sauna-danger">Retornar Productos</span>
                                                            <span className="block text-3xs text-sauna-ink-muted">Devolver items al inventario físico</span>
                                                        </div>
                                                    </label>

                                                    <div className="space-y-2">
                                                        <label className="text-3xs font-black text-sauna-ink-muted uppercase tracking-widest pl-2">Motivo Obligatorio</label>
                                                        <textarea
                                                            className="w-full p-4 rounded-modal border-2 border-sauna-border focus:border-sauna-danger focus:ring-[4px] focus:ring-sauna-danger/5 min-h-[80px] outline-none transition-colors font-bold text-sm text-sauna-ink-secondary bg-sauna-control/30 focus:bg-sauna-surface resize-none placeholder:text-sauna-ink-muted placeholder:font-medium"
                                                            placeholder="Explique la razón..."
                                                            value={motivoAnulacion}
                                                            onChange={(e) => setMotivoAnulacion(e.target.value)}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="pt-2 border-t border-sauna-border">
                                                <div className="flex gap-3">
                                                    <button
                                                        onClick={() => setAccion(null)}
                                                        className="flex-1 py-4 bg-sauna-surface border border-sauna-border text-sauna-ink-muted font-black text-xs rounded-modal hover:bg-sauna-control hover:text-sauna-ink-secondary uppercase tracking-[0.2em] transition-colors"
                                                    >
                                                        Regresar
                                                    </button>
                                                    <button
                                                        onClick={handleAjuste}
                                                        disabled={loading || !motivoAnulacion.trim()}
                                                        className="flex-[2] py-4 bg-sauna-danger text-sauna-on-accent font-black text-xs rounded-modal hover:bg-sauna-danger shadow-xl uppercase tracking-[0.2em] transition-[color,background-color,border-color,transform,opacity] active:scale-95 disabled:opacity-50 disabled:bg-sauna-border disabled:text-sauna-ink-muted"
                                                    >
                                                        {loading ? 'Procesando...' : 'Confirmar Anulación'}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {accion === 'DETALLE' && (
                                        <div className="space-y-6 h-full flex flex-col">
                                            {/* 1. Visitantes Control (Interactive) */}
                                            <div className="space-y-3">
                                                <div className="flex items-center gap-2 mb-1 px-1">
                                                    <div className="w-1.5 h-4 bg-sauna-warning rounded-full" />
                                                    <h4 className="text-3xs font-black text-sauna-ink-muted uppercase tracking-[0.2em]">Personalización de Afluencia</h4>
                                                </div>
                                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                                    {(tarifas || []).map((t: any) => {
                                                        const key = tarifaToKey(t.categoria);
                                                        const val = counts[key] || 0;
                                                        const configs: Record<string, any> = {
                                                            cantidad_ninos: { label: 'Niño', icon: Baby, color: 'text-sauna-info' },
                                                            cantidad_adolescentes: { label: 'Adolescente', icon: User, color: 'text-sauna-green' },
                                                            cantidad_adultos: { label: 'Adultos', icon: Users, color: 'text-sauna-green' },
                                                            cantidad_academia: { label: 'Academia', icon: Star, color: 'text-sauna-warning' },
                                                            cantidad_adultos_mayores: { label: 'Adulto Mayor', icon: Users, color: 'text-sauna-ink-secondary' },
                                                        };
                                                        const config = configs[key] || { label: t.categoria, icon: User, color: 'text-sauna-ink-secondary' };

                                                        return (
                                                            <div key={key} className="p-4 bg-sauna-control/50 rounded-modal border border-sauna-border group transition-colors hover:bg-sauna-surface hover:shadow-lg hover:border-sauna-warning/20">
                                                                <div className="flex items-center gap-2 mb-3">
                                                                    <config.icon className={`w-4 h-4 ${config.color}`} />
                                                                    <span className="text-3xs font-black text-sauna-ink-secondary uppercase tracking-widest">{config.label}</span>
                                                                </div>
                                                                <div className="flex items-center justify-between">
                                                                    <span className="text-2xl font-black text-sauna-ink tracking-tighter">{val}</span>
                                                                    <div className="flex gap-1.5">
                                                                        <button onClick={() => setCounts((prev: any) => ({ ...prev, [key]: Math.max(0, val - 1) }))} className="w-8 h-8 rounded-xl bg-sauna-surface border border-sauna-border flex items-center justify-center text-sauna-ink-muted"><Minus className="w-3 h-3" /></button>
                                                                        <button onClick={() => setCounts((prev: any) => ({ ...prev, [key]: val + 1 }))} className="w-8 h-8 rounded-xl bg-sauna-ink flex items-center justify-center text-sauna-canvas"><Plus className="w-3.5 h-3.5" /></button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>


                                            {/* 2. Catalog Trigger (Ultra Compact Version) */}
                                            <div className="pt-2 flex-shrink-0 flex flex-col items-center justify-start text-center">
                                                <div
                                                    onClick={() => setShowSelector(true)}
                                                    className="w-full max-w-sm group cursor-pointer"
                                                >
                                                    <div className="relative p-5 bg-sauna-surface border-2 border-dashed border-sauna-border rounded-modal transition-[color,background-color,border-color,transform] duration-500 hover:border-sauna-green hover:bg-sauna-green-soft/20 active:scale-[0.98] overflow-hidden">
                                                        <div className="relative z-10 flex flex-col items-center">
                                                            <div className="w-10 h-10 bg-sauna-green rounded-xl flex items-center justify-center text-sauna-on-accent shadow-lg mb-3 transition-transform duration-500 group-hover:scale-110">
                                                                <Search className="w-5 h-5" />
                                                            </div>
                                                            <h3 className="text-sm font-black text-sauna-ink tracking-tighter uppercase mb-0.5">Explorar Catálogo</h3>
                                                            <p className="text-sauna-ink-muted font-bold text-3xs uppercase tracking-widest leading-relaxed">
                                                                +2,000 PRODUCTOS
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* 3. Print Controls (Reordered below catalog) */}
                                            <div className="flex items-center justify-between p-4 bg-sauna-control/50 border border-sauna-border rounded-modal group scale-95 mt-2">
                                                <div className="flex items-center gap-3 cursor-pointer" onClick={() => setImprimir(!imprimir)}>
                                                    <div className={`p-2 rounded-xl transition-colors ${imprimir ? 'bg-sauna-green text-sauna-on-accent' : 'bg-sauna-border text-sauna-ink-muted'}`}>
                                                        <Printer className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <p className="text-2xs font-black text-sauna-ink uppercase tracking-tighter">Imprimir al Guardar</p>
                                                        <p className="text-3xs font-medium text-sauna-ink-muted">Generar ticket automáticamente</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); setTicketId(boleta.id); }}
                                                        className="px-4 py-2 bg-sauna-surface border border-sauna-border rounded-xl text-3xs font-black text-sauna-ink-secondary hover:bg-sauna-ink hover:text-sauna-canvas hover:border-sauna-ink transition-colors shadow-sm uppercase tracking-tighter"
                                                    >
                                                        Imprimir Ahora
                                                    </button>
                                                    <div className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${imprimir ? 'bg-sauna-green' : 'bg-sauna-border'}`} onClick={() => setImprimir(!imprimir)}>
                                                        <div className={`absolute top-1 w-3 h-3 bg-sauna-surface rounded-full transition-colors ${imprimir ? 'right-1' : 'left-1'}`} />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Modal de Selector Pro */}
                                            <Modal
                                                isOpen={showSelector}
                                                onClose={() => setShowSelector(false)}
                                                title="Catálogo Maestro de Productos"
                                                size="xl"
                                            >
                                                <div className="flex flex-col h-[75vh]">
                                                    {/* Buscador Superior Refinado */}
                                                    <div className="p-5 bg-sauna-control border-b border-sauna-border shrink-0">
                                                        <div className="relative group max-w-2xl mx-auto">
                                                            <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-sauna-ink-muted group-focus-within:text-sauna-green transition-colors" />
                                                            <BusquedaDiferida onBuscar={setBusqueda}>
                                                                {(texto, setTexto) => (
                                                                    <input
                                                                        type="text"
                                                                        className="w-full pl-14 pr-10 py-4 bg-sauna-surface border border-sauna-border rounded-card focus:border-sauna-green focus:ring-4 focus:ring-sauna-green/5 font-bold text-sm text-sauna-ink outline-none transition-colors shadow-sm"
                                                                        placeholder="Buscar producto a vender o alquilar..."
                                                                        value={texto}
                                                                        onChange={(e) => setTexto(e.target.value)}
                                                                        autoFocus
                                                                    />
                                                                )}
                                                            </BusquedaDiferida>
                                                        </div>
                                                    </div>

                                                    {/* Grid de Productos con Scroll */}
                                                    <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-sauna-surface">
                                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                                                            {productosFiltrados?.map((p: any) => (
                                                                <button
                                                                    key={p.id}
                                                                    onClick={() => {
                                                                        const existing = consumosEdit.find(c => c.producto_id === p.id);
                                                                        if (existing) setConsumosEdit(prev => prev.map(c => c.producto_id === p.id ? { ...c, cantidad: c.cantidad + 1 } : c));
                                                                        else setConsumosEdit(prev => [...prev, { producto_id: p.id, nombre: p.nombre, cantidad: 1, precio_unitario: p.precio_venta || p.precio_alquiler, tipo: p.tipo || 'VENTA' }]);
                                                                        // Sin `style`: llevaba un verde ajeno a la paleta,
                                                                        // blanco fijo encima -ilegible en tema oscuro- y un
                                                                        // radio de 15 px que no existe en el sistema. El
                                                                        // `Toaster` de `App` ya tematiza con tokens.
                                                                        toast.success(`${p.nombre} añadido`, {
                                                                            icon: '🛒',
                                                                        });
                                                                    }}
                                                                    className="flex flex-col items-center p-4 bg-sauna-control border border-sauna-border rounded-modal hover:bg-sauna-surface hover:border-sauna-green hover:shadow-xl transition-colors group scale-[0.98] text-center"
                                                                >
                                                                    <div className={`p-3 rounded-xl mb-3 group-hover:bg-sauna-green-soft transition-colors ${p.ubicacion === 'COCINA' ? 'bg-sauna-warning-soft text-sauna-warning' : 'bg-sauna-green-soft text-sauna-green'}`}>
                                                                        {p.ubicacion === 'COCINA' ? <Coffee className="w-6 h-6" /> : <Apple className="w-6 h-6" />}
                                                                    </div>
                                                                    <span className="text-2xs font-black text-sauna-ink uppercase tracking-tighter leading-tight mb-1 line-clamp-2 h-7">{p.nombre}</span>
                                                                    <div className="flex flex-col gap-0.5">
                                                                        <span className="text-3xs font-bold text-sauna-ink-muted uppercase tracking-widest">{p.tipo || 'VENTA'}</span>
                                                                        <span className="text-2xs font-bold text-sauna-green">S/ {(Number(p.precio_venta) || Number(p.precio_alquiler) || 0).toFixed(2)}</span>
                                                                    </div>
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>

                                                    {/* Footer del Selector */}
                                                    <div className="p-8 bg-sauna-control border-t border-sauna-border flex justify-between items-center shrink-0">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-12 h-12 bg-sauna-ink rounded-card flex items-center justify-center text-sauna-canvas font-black text-lg">
                                                                {consumosEdit.length}
                                                            </div>
                                                            <div>
                                                                <p className="text-2xs font-black text-sauna-ink-muted uppercase tracking-widest leading-none mb-1">Items en canasta</p>
                                                                <p className="text-sm font-black text-sauna-ink">Presiona para añadir más productos</p>
                                                            </div>
                                                        </div>
                                                        <button
                                                            onClick={() => setShowSelector(false)}
                                                            className="px-12 py-5 bg-sauna-green text-sauna-on-accent font-black uppercase tracking-[0.3em] text-xs rounded-card hover:bg-sauna-green-hover shadow-xl active:scale-95 transition-[color,background-color,border-color,transform]"
                                                        >
                                                            Listo, Volver al Resumen
                                                        </button>
                                                    </div>
                                                </div>
                                            </Modal>

                                            {/* Final Action Buttons */}
                                            <div className="pt-2 border-t border-sauna-border">
                                                <div className="flex gap-3">
                                                    <button
                                                        onClick={() => { setAccion(null); setCounts({}); setConsumosEdit([]); }}
                                                        className="flex-1 py-4 bg-sauna-surface border border-sauna-border text-sauna-ink-muted font-black text-xs rounded-modal hover:bg-sauna-control hover:text-sauna-ink-secondary uppercase tracking-[0.2em] transition-colors"
                                                    >
                                                        Regresar
                                                    </button>
                                                    <button
                                                        onClick={handleAjuste}
                                                        disabled={loading}
                                                        className="flex-[2] py-4 bg-sauna-green text-sauna-on-accent font-black text-xs rounded-modal hover:bg-sauna-green-hover shadow-xl uppercase tracking-[0.2em] transition-[color,background-color,border-color,transform,opacity] active:scale-95 disabled:opacity-50"
                                                    >
                                                        {loading ? 'Procesando...' : 'Confirmar Cambios'}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </AnimatePresence>
            </div >
        </Modal >
    );
}
