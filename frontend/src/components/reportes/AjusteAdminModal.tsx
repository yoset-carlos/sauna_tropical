import { useState, useEffect, useMemo } from 'react';
import { Modal, BusquedaDiferida } from '../ui';
import api from '../../api/axios.config';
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
                // Pequeña espera para asegurar que los datos en BD se han refrescado antes de imprimir
                setTimeout(() => {
                    window.open(`/boleta/${boleta.boleta_id}`, '_blank');
                }, 500);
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

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Ajuste Directo de Venta - ${boleta?.comprobante}`}
            size={(accion === 'METODO' || accion === 'MONTO' || accion === 'CANCELAR') ? 'lg' : '2xl'}
        >
            {/* Los márgenes negativos cancelan el padding del Modal, que es p-4 en móvil y p-10 desde sm */}
            <div className={`-m-4 sm:-m-10 flex flex-col lg:flex-row overflow-hidden rounded-b-2xl transition-all duration-300 ${(accion === 'METODO' || accion === 'MONTO' || accion === 'CANCELAR') ? 'min-h-[350px]' : 'min-h-[600px]'}`}>
                <AnimatePresence mode="wait">
                    {!accion ? (
                        <div className="flex-1 p-6 md:p-12 bg-white">
                            <div className="mb-12">
                                <h2 className="text-sm font-black text-stone-400 uppercase tracking-[0.3em] mb-2">Panel de Control</h2>
                                <p className="text-2xl font-black text-stone-800 tracking-tighter">¿Qué desea ajustar en este registro?</p>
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
                                    className="group p-8 rounded-[2.5rem] bg-stone-50 hover:bg-emerald-600 transition-all duration-500 text-left relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-30 group-hover:scale-150 transition-all">
                                        <CreditCard className="w-20 h-20 text-stone-900 group-hover:text-white" />
                                    </div>
                                    <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 mb-6 group-hover:bg-white/20 group-hover:text-white transition-colors">
                                        <CreditCard className="w-6 h-6" />
                                    </div>
                                    <h3 className="font-black text-stone-800 text-lg uppercase tracking-tight group-hover:text-white transition-colors">Método de Pago</h3>
                                    <p className="text-[11px] text-stone-400 font-bold uppercase tracking-widest mt-2 group-hover:text-emerald-100 transition-colors">Cambiar entre Efectivo, Yape, etc.</p>
                                </button>

                                <button
                                    onClick={() => setAccion('MONTO')}
                                    className="group p-8 rounded-[2.5rem] bg-stone-50 hover:bg-emerald-600 transition-all duration-500 text-left relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-30 group-hover:scale-150 transition-all">
                                        <DollarSign className="w-20 h-20 text-stone-900 group-hover:text-white" />
                                    </div>
                                    <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 mb-6 group-hover:bg-white/20 group-hover:text-white transition-colors">
                                        <DollarSign className="w-6 h-6" />
                                    </div>
                                    <h3 className="font-black text-stone-800 text-lg uppercase tracking-tight group-hover:text-white transition-colors">Monto Total</h3>
                                    <p className="text-[11px] text-stone-400 font-bold uppercase tracking-widest mt-2 group-hover:text-emerald-100 transition-colors">Ajustar el precio final de la boleta.</p>
                                </button>

                                <button
                                    onClick={() => setAccion('DETALLE')}
                                    className="group p-8 rounded-[2.5rem] bg-stone-50 hover:bg-orange-500 transition-all duration-500 text-left relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-30 group-hover:scale-150 transition-all">
                                        <LayoutList className="w-20 h-20 text-stone-900 group-hover:text-white" />
                                    </div>
                                    <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center text-orange-600 mb-6 group-hover:bg-white/20 group-hover:text-white transition-colors">
                                        <LayoutList className="w-6 h-6" />
                                    </div>
                                    <h3 className="font-black text-stone-800 text-lg uppercase tracking-tight group-hover:text-white transition-colors">Detalle de Venta</h3>
                                    <p className="text-[11px] text-stone-400 font-bold uppercase tracking-widest mt-2 group-hover:text-orange-50 transition-colors">Editar visitantes y consumos.</p>
                                </button>

                                <button
                                    onClick={() => setAccion('CANCELAR')}
                                    className="group p-8 rounded-[2.5rem] bg-stone-50 hover:bg-red-600 transition-all duration-500 text-left relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-30 group-hover:scale-150 transition-all">
                                        <Trash2 className="w-20 h-20 text-stone-900 group-hover:text-white" />
                                    </div>
                                    <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center text-red-600 mb-6 group-hover:bg-white/20 group-hover:text-white transition-colors">
                                        <Trash2 className="w-6 h-6" />
                                    </div>
                                    <h3 className="font-black text-stone-800 text-lg uppercase tracking-tight group-hover:text-white transition-colors">Anular Registro</h3>
                                    <p className="text-[11px] text-stone-400 font-bold uppercase tracking-widest mt-2 group-hover:text-red-100 transition-colors">Eliminar venta y liberar stock.</p>
                                </button>
                            </motion.div>
                        </div>
                    ) : (
                        // flex-col por defecto: en fila, el hijo w-full empujaba al hermano fuera del modal
                        <div className={`flex flex-col lg:flex-row w-full transition-all duration-300 ${(accion === 'METODO' || accion === 'MONTO' || accion === 'CANCELAR') ? 'min-h-[350px]' : 'min-h-[600px]'}`}>
                            {/* Panel Izquierdo (Summary Style) */}
                            <div className={`bg-stone-50 flex flex-col shrink-0 border-b lg:border-b-0 lg:border-r border-stone-200 transition-all duration-300 ${(accion === 'METODO' || accion === 'MONTO' || accion === 'CANCELAR') ? 'w-full lg:w-[250px] p-4 sm:p-5' : 'w-full lg:w-[380px] p-5 sm:p-10'}`}>
                                <div className="flex items-center gap-3 mb-10">
                                    <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                                        <LayoutList className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h2 className="text-[10px] font-black text-stone-400 uppercase tracking-[0.2em] leading-none mb-1">Registro</h2>
                                        <p className="text-sm font-black text-stone-800 tracking-tight">{boleta?.comprobante}</p>
                                    </div>
                                </div>

                                <div className="space-y-6 flex-1 overflow-y-auto custom-scrollbar pr-2 py-4">
                                    {/* Visitantes Summary Section */}
                                    <div className="p-6 bg-orange-50/50 border border-orange-100 rounded-3xl">
                                        <div className="flex items-center gap-2 mb-4">
                                            <div className="w-1.5 h-4 bg-orange-400 rounded-full" />
                                            <h3 className="text-[10px] font-black text-stone-600 uppercase tracking-widest">Subtotal Acceso</h3>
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
                                                    <div key={key} className="flex justify-between items-center text-[11px] group/item">
                                                        <div className="flex items-center gap-2">
                                                            {accion === 'DETALLE' && val > 0 && (
                                                                <button
                                                                    onClick={() => setCounts((prev: any) => ({ ...prev, [key]: 0 }))}
                                                                    className="p-1 hover:bg-red-100 text-red-500 rounded transition-colors"
                                                                    title="Eliminar"
                                                                >
                                                                    <Trash2 className="w-3 h-3" />
                                                                </button>
                                                            )}
                                                            <span className="font-bold text-stone-500 uppercase tracking-widest">{label}</span>
                                                        </div>
                                                        <span className="font-black text-stone-800 bg-white px-3 py-1 rounded-lg border border-orange-100 shadow-sm">{val} Pax</span>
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
                                                    <div className="w-1.5 h-4 bg-emerald-500 rounded-full" />
                                                    <h3 className="text-[10px] font-black text-stone-800 uppercase tracking-widest">Consumos & Alquiler</h3>
                                                </div>
                                                <div className="space-y-2">
                                                    {items.map((c) => {
                                                        const originalIndex = consumosEdit.findIndex(orig => orig === c);
                                                        return (
                                                            <motion.div
                                                                layout
                                                                key={`${c.producto_id}-${originalIndex}`}
                                                                className="p-3 bg-white border border-stone-100 rounded-2xl flex items-center justify-between group shadow-sm hover:shadow-md transition-all"
                                                            >
                                                                <div className="flex items-center gap-2.5">
                                                                    <div className="w-7 h-7 bg-emerald-500 rounded-lg flex items-center justify-center text-white text-[10px] font-black">{c.cantidad}</div>
                                                                    <div>
                                                                        <p className="text-[9.5px] font-black text-stone-800 uppercase tracking-tighter truncate max-w-[120px] leading-tight">{c.nombre}</p>
                                                                        <p className="text-[8px] font-bold text-emerald-500">S/ {(c.cantidad * c.precio_unitario).toFixed(2)}</p>
                                                                    </div>
                                                                </div>
                                                                {accion === 'DETALLE' && (
                                                                    <div className="flex gap-1.5 items-center">
                                                                        <button onClick={() => setConsumosEdit(prev => prev.map((item, idx) => idx === originalIndex ? { ...item, cantidad: Math.max(1, item.cantidad - 1) } : item))} className="w-7 h-7 rounded-xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition-all active:scale-90 shadow-sm"><Minus className="w-3 h-3" /></button>
                                                                        <button onClick={() => setConsumosEdit(prev => prev.map((item, idx) => idx === originalIndex ? { ...item, cantidad: item.cantidad + 1 } : item))} className="w-7 h-7 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 flex items-center justify-center transition-all active:scale-90 shadow-sm"><Plus className="w-3 h-3" /></button>
                                                                        <button onClick={() => setConsumosEdit(prev => prev.filter((_, idx) => idx !== originalIndex))} className="w-7 h-7 rounded-xl bg-red-100 hover:bg-red-200 flex items-center justify-center text-red-600 transition-all active:scale-90 ml-1 shadow-sm"><Trash2 className="w-3 h-3" /></button>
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
                                                    <div className="w-1.5 h-4 bg-emerald-500 rounded-full" />
                                                    <h3 className="text-[10px] font-black text-stone-800 uppercase tracking-widest">Servicios (Saunas)</h3>
                                                </div>
                                                <div className="space-y-2">
                                                    {items.map((c) => {
                                                        const originalIndex = consumosEdit.findIndex(orig => orig === c);
                                                        return (
                                                            <motion.div
                                                                layout
                                                                key={`${c.producto_id}-${originalIndex}`}
                                                                className="p-3 bg-white border border-emerald-50 rounded-2xl flex items-center justify-between group shadow-sm hover:shadow-md transition-all"
                                                            >
                                                                <div className="flex items-center gap-2.5">
                                                                    <div className="w-7 h-7 bg-emerald-500 rounded-lg flex items-center justify-center text-white text-[10px] font-black">{c.cantidad}</div>
                                                                    <div>
                                                                        <p className="text-[9.5px] font-black text-stone-800 uppercase tracking-tighter truncate max-w-[120px] leading-tight">{c.nombre}</p>
                                                                        <p className="text-[8px] font-bold text-emerald-500">S/ {(c.cantidad * c.precio_unitario).toFixed(2)}</p>
                                                                    </div>
                                                                </div>
                                                                {accion === 'DETALLE' && (
                                                                    <div className="flex gap-1.5 items-center">
                                                                        <button onClick={() => setConsumosEdit(prev => prev.map((item, idx) => idx === originalIndex ? { ...item, cantidad: Math.max(1, item.cantidad - 1) } : item))} className="w-7 h-7 rounded-xl bg-emerald-50 hover:bg-emerald-100 flex items-center justify-center text-emerald-600 transition-all active:scale-90 shadow-sm"><Minus className="w-3 h-3" /></button>
                                                                        <button onClick={() => setConsumosEdit(prev => prev.map((item, idx) => idx === originalIndex ? { ...item, cantidad: item.cantidad + 1 } : item))} className="w-7 h-7 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 flex items-center justify-center transition-all active:scale-90 shadow-sm"><Plus className="w-3 h-3" /></button>
                                                                        <button onClick={() => setConsumosEdit(prev => prev.filter((_, idx) => idx !== originalIndex))} className="w-7 h-7 rounded-xl bg-red-100 hover:bg-red-200 flex items-center justify-center text-red-600 transition-all active:scale-90 ml-1 shadow-sm"><Trash2 className="w-3 h-3" /></button>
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
                                        <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-[1.5rem] mt-4">
                                            <div className="flex justify-between items-center text-[10px] font-black tracking-widest text-emerald-600">
                                                <span className="uppercase tracking-widest">Pagado al Inicio (-)</span>
                                                <span className="text-sm font-black tracking-tight">S/ {parseFloat(boleta.monto_pagado_inicio || 0).toFixed(2)}</span>
                                            </div>
                                        </div>
                                    )}

                                </div>

                                {/* Cuadro de Total Negro (Más pequeño y compacto) */}
                                {accion !== 'METODO' && (
                                    <div className="mt-4 p-5 bg-zinc-900 rounded-[1.8rem] shadow-xl relative overflow-hidden group">
                                        <div className="absolute top-0 right-0 w-16 h-16 bg-white/5 rounded-full -mr-8 -mt-8 transition-transform duration-700 group-hover:scale-150" />
                                        <div className="relative z-10">
                                            <span className="text-[8px] font-black text-zinc-500 uppercase tracking-[0.3em] mb-2 block">Total Estimado</span>
                                            <div className="flex items-baseline justify-between gap-1 text-white">
                                                <span className="text-sm font-black text-zinc-400">S/</span>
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
                            <div className={`flex-1 bg-white flex flex-col relative overflow-hidden transition-all duration-300 ${(accion === 'METODO' || accion === 'MONTO' || accion === 'CANCELAR') ? 'p-5' : 'p-10'}`}>
                                <button
                                    onClick={() => { setAccion(null); setCounts({}); setConsumosEdit([]); }}
                                    className="absolute top-8 right-8 p-3 hover:bg-stone-50 rounded-2xl text-stone-400 transition-colors"
                                >
                                    <Minus className="w-6 h-6 rotate-90" />
                                </button>

                                <div className="mb-8 pr-12">
                                    <div className="inline-flex items-center gap-2 bg-emerald-50 px-4 py-2 rounded-2xl border border-emerald-100 text-emerald-600 mb-4">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em]">Configuración Actual</span>
                                    </div>
                                    <h3 className="text-2xl font-black text-stone-800 tracking-tighter">
                                        {accion === 'DETALLE' ? 'Ajustar Detalle de Venta' : accion?.replace('_', ' ')}
                                    </h3>
                                </div>

                                <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                                    {accion === 'METODO' && (
                                        <div className="space-y-4">
                                            <div>
                                                <p className="text-[11px] font-bold text-stone-400 uppercase tracking-widest pl-2 mb-4">Seleccione el nuevo medio de pago para esta venta</p>
                                                <div className="grid grid-cols-2 gap-3">
                                                    {['EFECTIVO', 'YAPE'].map(m => (
                                                        <button
                                                            key={m}
                                                            onClick={() => setNuevoMetodo(m)}
                                                            className={`p-4 rounded-[2rem] border-2 text-xs font-black transition-all flex flex-col items-center gap-2 ${nuevoMetodo === m
                                                                ? 'bg-stone-900 text-white border-stone-900 shadow-xl scale-[1.02]'
                                                                : 'bg-white text-stone-600 border-stone-100 hover:border-emerald-500 hover:bg-emerald-50/20'
                                                                }`}
                                                        >
                                                            <CreditCard className={`w-5 h-5 ${nuevoMetodo === m ? 'text-emerald-400' : 'text-stone-300'}`} />
                                                            {m}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="pt-4">
                                                <div className="flex gap-3">
                                                    <button
                                                        onClick={() => setAccion(null)}
                                                        className="flex-1 py-4 bg-white border border-stone-100 text-stone-400 font-black text-[11px] rounded-[1.8rem] hover:bg-stone-50 hover:text-stone-600 uppercase tracking-[0.2em] transition-all"
                                                    >
                                                        Regresar
                                                    </button>
                                                    <button
                                                        onClick={handleAjuste}
                                                        disabled={loading}
                                                        className="flex-[2] py-4 bg-emerald-500 text-white font-black text-[11px] rounded-[1.8rem] hover:bg-emerald-600 shadow-xl shadow-emerald-500/10 uppercase tracking-[0.2em] transition-all active:scale-95 disabled:opacity-50"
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
                                                    <h4 className="text-[11px] font-black text-stone-400 uppercase tracking-widest">Ingrese el nuevo valor</h4>
                                                    <p className="text-[10px] text-stone-400">Se aplicará un ajuste de descuento automático.</p>
                                                </div>
                                                <div className="relative group">
                                                    <span className="absolute left-6 top-1/2 -translate-y-1/2 font-black text-stone-300 text-2xl sm:text-3xl group-focus-within:text-emerald-500 transition-colors">S/</span>
                                                    <input
                                                        type="text"
                                                        inputMode="decimal"
                                                        className="w-full pl-12 sm:pl-16 pr-4 sm:pr-8 py-4 sm:py-6 rounded-[2rem] border-2 border-stone-100 focus:border-emerald-500 focus:ring-[10px] focus:ring-emerald-500/5 font-black text-3xl sm:text-5xl text-stone-800 outline-none transition-all shadow-inner bg-stone-50/50 focus:bg-white"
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
                                                                    <div className={`p-4 rounded-2xl flex items-center justify-between ${isDiscount ? 'bg-emerald-50 text-emerald-700' : 'bg-orange-50 text-orange-700'}`}>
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
                                                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest pl-2">
                                                            Motivo / Observación
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={motivoAnulacion}
                                                            onChange={(e) => setMotivoAnulacion(e.target.value)}
                                                            placeholder="Ej: Descuento autorizado, Error de tipeo..."
                                                            className="w-full p-4 rounded-2xl bg-stone-50 border-2 border-transparent focus:bg-white focus:border-stone-200 outline-none text-sm font-bold text-stone-700 transition-all placeholder:text-stone-300"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="pt-2 border-t border-stone-100 w-full">
                                                <div className="flex gap-3">
                                                    <button
                                                        onClick={() => setAccion(null)}
                                                        className="flex-1 py-4 bg-white border border-stone-100 text-stone-400 font-black text-[11px] rounded-[1.8rem] hover:bg-stone-50 hover:text-stone-600 uppercase tracking-[0.2em] transition-all"
                                                    >
                                                        Regresar
                                                    </button>
                                                    <button
                                                        onClick={handleAjuste}
                                                        disabled={loading}
                                                        className="flex-[2] py-4 bg-emerald-500 text-white font-black text-[11px] rounded-[1.8rem] hover:bg-emerald-600 shadow-xl shadow-emerald-500/10 uppercase tracking-[0.2em] transition-all active:scale-95 disabled:opacity-50"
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
                                                <div className="p-4 bg-red-50 border border-red-100 rounded-[2rem] flex items-center gap-4">
                                                    <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-red-500 shadow-sm shrink-0">
                                                        <Trash2 className="w-6 h-6" />
                                                    </div>
                                                    <div>
                                                        <h4 className="text-[11px] font-black text-red-600 uppercase tracking-widest mb-1">Confirmar Anulación</h4>
                                                        <p className="text-[10px] text-red-400 font-medium leading-tight">Esta acción revertirá la venta y el stock.</p>
                                                    </div>
                                                </div>

                                                <div className="space-y-3 px-2">
                                                    <label className="flex items-center gap-3 p-3 rounded-2xl border border-stone-100 bg-stone-50 cursor-pointer group hover:bg-white hover:border-red-100 transition-all">
                                                        <input type="checkbox" defaultChecked className="w-5 h-5 rounded-md border-gray-300 text-red-500 focus:ring-red-500 accent-red-500" />
                                                        <div>
                                                            <span className="block text-[10px] font-black text-stone-600 uppercase tracking-wider group-hover:text-red-600">Retornar Productos</span>
                                                            <span className="block text-[9px] text-stone-400">Devolver items al inventario físico</span>
                                                        </div>
                                                    </label>

                                                    <div className="space-y-2">
                                                        <label className="text-[9px] font-black text-stone-400 uppercase tracking-widest pl-2">Motivo Obligatorio</label>
                                                        <textarea
                                                            className="w-full p-4 rounded-3xl border-2 border-stone-100 focus:border-red-500 focus:ring-[4px] focus:ring-red-500/5 min-h-[80px] outline-none transition-all font-bold text-sm text-stone-700 bg-stone-50/30 focus:bg-white resize-none placeholder:text-stone-300 placeholder:font-medium"
                                                            placeholder="Explique la razón..."
                                                            value={motivoAnulacion}
                                                            onChange={(e) => setMotivoAnulacion(e.target.value)}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="pt-2 border-t border-stone-100">
                                                <div className="flex gap-3">
                                                    <button
                                                        onClick={() => setAccion(null)}
                                                        className="flex-1 py-4 bg-white border border-stone-100 text-stone-400 font-black text-[11px] rounded-[1.8rem] hover:bg-stone-50 hover:text-stone-600 uppercase tracking-[0.2em] transition-all"
                                                    >
                                                        Regresar
                                                    </button>
                                                    <button
                                                        onClick={handleAjuste}
                                                        disabled={loading || !motivoAnulacion.trim()}
                                                        className="flex-[2] py-4 bg-red-500 text-white font-black text-[11px] rounded-[1.8rem] hover:bg-red-600 shadow-xl shadow-red-500/10 uppercase tracking-[0.2em] transition-all active:scale-95 disabled:opacity-50 disabled:bg-stone-200 disabled:text-stone-400"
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
                                                    <div className="w-1.5 h-4 bg-orange-400 rounded-full" />
                                                    <h4 className="text-[9px] font-black text-stone-400 uppercase tracking-[0.2em]">Personalización de Afluencia</h4>
                                                </div>
                                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                                    {(tarifas || []).map((t: any) => {
                                                        const key = tarifaToKey(t.categoria);
                                                        const val = counts[key] || 0;
                                                        const configs: Record<string, any> = {
                                                            cantidad_ninos: { label: 'Niño', icon: Baby, color: 'text-blue-500' },
                                                            cantidad_adolescentes: { label: 'Adolescente', icon: User, color: 'text-teal-500' },
                                                            cantidad_adultos: { label: 'Adultos', icon: Users, color: 'text-emerald-500' },
                                                            cantidad_academia: { label: 'Academia', icon: Star, color: 'text-amber-500' },
                                                            cantidad_adultos_mayores: { label: 'Adulto Mayor', icon: Users, color: 'text-stone-500' },
                                                        };
                                                        const config = configs[key] || { label: t.categoria, icon: User, color: 'text-stone-500' };

                                                        return (
                                                            <div key={key} className="p-4 bg-stone-50/50 rounded-[2rem] border border-stone-100 group transition-all hover:bg-white hover:shadow-lg hover:shadow-orange-500/5 hover:border-orange-200">
                                                                <div className="flex items-center gap-2 mb-3">
                                                                    <config.icon className={`w-4 h-4 ${config.color}`} />
                                                                    <span className="text-[9px] font-black text-stone-500 uppercase tracking-widest">{config.label}</span>
                                                                </div>
                                                                <div className="flex items-center justify-between">
                                                                    <span className="text-2xl font-black text-stone-800 tracking-tighter">{val}</span>
                                                                    <div className="flex gap-1.5">
                                                                        <button onClick={() => setCounts((prev: any) => ({ ...prev, [key]: Math.max(0, val - 1) }))} className="w-8 h-8 rounded-xl bg-white border border-stone-100 flex items-center justify-center text-stone-400"><Minus className="w-3 h-3" /></button>
                                                                        <button onClick={() => setCounts((prev: any) => ({ ...prev, [key]: val + 1 }))} className="w-8 h-8 rounded-xl bg-stone-900 flex items-center justify-center text-white"><Plus className="w-3.5 h-3.5" /></button>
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
                                                    <div className="relative p-5 bg-white border-2 border-dashed border-stone-200 rounded-[2rem] transition-all duration-500 hover:border-emerald-500 hover:bg-emerald-50/20 active:scale-[0.98] overflow-hidden">
                                                        <div className="relative z-10 flex flex-col items-center">
                                                            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center text-white shadow-lg mb-3 transition-transform duration-500 group-hover:scale-110">
                                                                <Search className="w-5 h-5" />
                                                            </div>
                                                            <h3 className="text-sm font-black text-stone-800 tracking-tighter uppercase mb-0.5">Explorar Catálogo</h3>
                                                            <p className="text-stone-400 font-bold text-[8px] uppercase tracking-widest leading-relaxed">
                                                                +2,000 PRODUCTOS
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* 3. Print Controls (Reordered below catalog) */}
                                            <div className="flex items-center justify-between p-4 bg-stone-50/50 border border-stone-100 rounded-3xl group scale-95 mt-2">
                                                <div className="flex items-center gap-3 cursor-pointer" onClick={() => setImprimir(!imprimir)}>
                                                    <div className={`p-2 rounded-xl transition-all ${imprimir ? 'bg-emerald-500 text-white' : 'bg-stone-200 text-stone-400'}`}>
                                                        <Printer className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-black text-stone-800 uppercase tracking-tighter">Imprimir al Guardar</p>
                                                        <p className="text-[9px] font-medium text-stone-400">Generar ticket automáticamente</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); window.open(`/boleta/${boleta.id}`, '_blank'); }}
                                                        className="px-4 py-2 bg-white border border-stone-200 rounded-xl text-[9px] font-black text-stone-600 hover:bg-stone-900 hover:text-white hover:border-stone-900 transition-all shadow-sm uppercase tracking-tighter"
                                                    >
                                                        Imprimir Ahora
                                                    </button>
                                                    <div className={`w-10 h-5 rounded-full transition-all relative cursor-pointer ${imprimir ? 'bg-emerald-500' : 'bg-stone-200'}`} onClick={() => setImprimir(!imprimir)}>
                                                        <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${imprimir ? 'right-1' : 'left-1'}`} />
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
                                                    <div className="p-5 bg-stone-50 border-b border-stone-100 shrink-0">
                                                        <div className="relative group max-w-2xl mx-auto">
                                                            <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-300 group-focus-within:text-emerald-500 transition-colors" />
                                                            <BusquedaDiferida onBuscar={setBusqueda}>
                                                                {(texto, setTexto) => (
                                                                    <input
                                                                        type="text"
                                                                        className="w-full pl-14 pr-10 py-4 bg-white border border-stone-200 rounded-2xl focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/5 font-bold text-sm text-stone-800 outline-none transition-all shadow-sm"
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
                                                    <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-white">
                                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                                                            {productosFiltrados?.map((p: any) => (
                                                                <button
                                                                    key={p.id}
                                                                    onClick={() => {
                                                                        const existing = consumosEdit.find(c => c.producto_id === p.id);
                                                                        if (existing) setConsumosEdit(prev => prev.map(c => c.producto_id === p.id ? { ...c, cantidad: c.cantidad + 1 } : c));
                                                                        else setConsumosEdit(prev => [...prev, { producto_id: p.id, nombre: p.nombre, cantidad: 1, precio_unitario: p.precio_venta || p.precio_alquiler, tipo: p.tipo || 'VENTA' }]);
                                                                        toast.success(`${p.nombre} añadido`, {
                                                                            icon: '🛒',
                                                                            style: { background: '#10b981', color: '#fff', fontWeight: 'bold', borderRadius: '15px' }
                                                                        });
                                                                    }}
                                                                    className="flex flex-col items-center p-4 bg-stone-50 border border-stone-100 rounded-[1.5rem] hover:bg-white hover:border-emerald-500 hover:shadow-xl transition-all group scale-[0.98] hover:scale-100 text-center"
                                                                >
                                                                    <div className={`p-3 rounded-xl mb-3 group-hover:bg-emerald-50 transition-colors ${p.ubicacion === 'COCINA' ? 'bg-orange-100 text-orange-600' : 'bg-emerald-100 text-emerald-600'}`}>
                                                                        {p.ubicacion === 'COCINA' ? <Coffee className="w-6 h-6" /> : <Apple className="w-6 h-6" />}
                                                                    </div>
                                                                    <span className="text-[10px] font-black text-stone-800 uppercase tracking-tighter leading-tight mb-1 line-clamp-2 h-7">{p.nombre}</span>
                                                                    <div className="flex flex-col gap-0.5">
                                                                        <span className="text-[7px] font-bold text-stone-400 uppercase tracking-widest">{p.tipo || 'VENTA'}</span>
                                                                        <span className="text-[10px] font-bold text-emerald-600">S/ {(Number(p.precio_venta) || Number(p.precio_alquiler) || 0).toFixed(2)}</span>
                                                                    </div>
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>

                                                    {/* Footer del Selector */}
                                                    <div className="p-8 bg-stone-50 border-t border-stone-100 flex justify-between items-center shrink-0">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-12 h-12 bg-zinc-900 rounded-2xl flex items-center justify-center text-white font-black text-lg">
                                                                {consumosEdit.length}
                                                            </div>
                                                            <div>
                                                                <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest leading-none mb-1">Items en canasta</p>
                                                                <p className="text-sm font-black text-stone-800">Presiona para añadir más productos</p>
                                                            </div>
                                                        </div>
                                                        <button
                                                            onClick={() => setShowSelector(false)}
                                                            className="px-12 py-5 bg-emerald-500 text-white font-black uppercase tracking-[0.3em] text-xs rounded-2xl hover:bg-emerald-600 shadow-xl shadow-emerald-500/20 active:scale-95 transition-all"
                                                        >
                                                            Listo, Volver al Resumen
                                                        </button>
                                                    </div>
                                                </div>
                                            </Modal>

                                            {/* Final Action Buttons */}
                                            <div className="pt-2 border-t border-stone-100">
                                                <div className="flex gap-3">
                                                    <button
                                                        onClick={() => { setAccion(null); setCounts({}); setConsumosEdit([]); }}
                                                        className="flex-1 py-4 bg-white border border-stone-100 text-stone-400 font-black text-[11px] rounded-[1.8rem] hover:bg-stone-50 hover:text-stone-600 uppercase tracking-[0.2em] transition-all"
                                                    >
                                                        Regresar
                                                    </button>
                                                    <button
                                                        onClick={handleAjuste}
                                                        disabled={loading}
                                                        className="flex-[2] py-4 bg-emerald-500 text-white font-black text-[11px] rounded-[1.8rem] hover:bg-emerald-600 shadow-xl shadow-emerald-500/10 uppercase tracking-[0.2em] transition-all active:scale-95 disabled:opacity-50"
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
