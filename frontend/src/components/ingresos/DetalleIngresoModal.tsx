import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Modal, Button, Badge, Spinner } from '../ui';
import { Key, Package, RotateCcw, Clock, Play, Trash2, ShoppingBag } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';
import { ServicioTimer } from '../timers/ServicioTimer';
import { useTimers } from '../../context/TimerContext';

interface Props {
    ingresoId: number;
    isOpen: boolean;
    onClose: () => void;
}

export function DetalleIngresoModal({ ingresoId, isOpen, onClose }: Props) {
    const queryClient = useQueryClient();
    const { refreshTimers } = useTimers();
    const [startingService, setStartingService] = useState<number | null>(null);
    const { currentRole } = useAuthStore();
    const isCocina = currentRole?.nombre?.toUpperCase() === 'COCINA';
    const [deletingId, setDeletingId] = useState<number | null>(null);

    // 1. Obtener Consumos
    const { data: consumos } = useQuery({
        queryKey: ['consumos', ingresoId],
        queryFn: async () => {
            const res = await api.get(`/consumos?ingreso_id=${ingresoId}`);
            return res.data.data;
        }
    });

    // 2. Obtener Info del Ingreso (Estado de llaves)
    const { data: ingreso } = useQuery({
        queryKey: ['ingreso', ingresoId],
        queryFn: async () => {
            const res = await api.get('/ingresos/activos');
            const found = res.data.data.find((i: any) => i.id === ingresoId);
            return found || {};
        },
        refetchInterval: 5000
    });

    // 3. Obtener Timers de este ingreso
    const { data: timers, refetch: refetchTimers } = useQuery({
        queryKey: ['timers-ingreso', ingresoId],
        queryFn: async () => {
            const res = await api.get(`/ingresos/timers?ingreso_id=${ingresoId}`);
            return res.data.data;
        },
        refetchInterval: 10000
    });

    const returnKeyMutation = useMutation({
        mutationFn: () => api.post('/ingresos/devolver-llaves', {
            ingreso_id: ingresoId,
            cantidad: 1
        }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['ingreso'] });
            queryClient.invalidateQueries({ queryKey: ['activos'] });
            toast.success('Llave devuelta');
        },
        onError: (err: any) => toast.error(err.response?.data?.error?.message || 'Error al devolver llave')
    });

    const returnItemMutation = useMutation({
        mutationFn: (data: { id: number, estado: string }) =>
            api.post('/consumos/devolver', { consumo_id: data.id, estado: data.estado }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['consumos'] });
            toast.success('Item actualizado');
        },
        onError: () => toast.error('Error al actualizar item')
    });

    const deleteConsumoMutation = useMutation({
        mutationFn: (id: number) => api.delete(`/consumos/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['consumos', ingresoId] });
            queryClient.invalidateQueries({ queryKey: ['activos'] });
            toast.success('Consumo eliminado correctamente');
        },
        onError: () => toast.error('Error al eliminar el consumo')
    });

    const handleStartService = async (consumoId: number) => {
        setStartingService(consumoId);
        try {
            await api.post('/consumos/iniciar-servicio', { consumo_id: consumoId });
            toast.success('¡Servicio iniciado!');
            refetchTimers();
            refreshTimers();
        } catch (error: any) {
            const msg = error.response?.data?.error?.message || 'Error al iniciar el servicio';
            toast.error(msg);
        } finally {
            setStartingService(null);
        }
    };

    const handleDeleteConsumo = async (id: number) => {
        if (!confirm('¿Estás seguro de eliminar este consumo?')) return;
        setDeletingId(id);
        try {
            await deleteConsumoMutation.mutateAsync(id);
        } finally {
            setDeletingId(null);
        }
    };

    if (!isOpen) return null;

    const alquileres = consumos?.filter((c: any) => c.tipo === 'ALQUILER');
    const llavesPendientes = (ingreso?.llaves_entregadas || 0) - (ingreso?.llaves_devueltas || 0);

    // Servicios con timers
    const pendienteTimers = timers?.filter((t: any) => t.estado === 'PENDIENTE') || [];
    const activeTimers = timers?.filter((t: any) => t.estado !== 'PENDIENTE') || [];
    const hasTimers = timers && timers.length > 0;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Detalle de Cuenta: ${ingreso?.codigo || '...'}`}>
            <div className="space-y-6">

                {/* Sección Servicios - Mostrar primero si hay timers */}
                {hasTimers && (
                    <div className="bg-emerald-50/50 p-5 rounded-2xl border border-emerald-100">
                        <h3 className="text-sm font-bold text-emerald-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <Clock className="w-4 h-4" /> Servicios
                            {pendienteTimers.length > 0 && (
                                <span className="bg-amber-100 text-amber-700 text-[10px] font-black px-2 py-0.5 rounded-full ml-auto">
                                    {pendienteTimers.length} POR INICIAR
                                </span>
                            )}
                        </h3>

                        <div className="space-y-3">
                            {/* Servicios PENDIENTES - con botón Iniciar grande */}
                            {pendienteTimers.map((timer: any) => (
                                <div key={timer.consumo_id} className="flex items-center justify-between p-3 bg-white border border-amber-200 rounded-xl shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                                        <div>
                                            <p className="font-bold text-stone-800 text-sm">{timer.producto_nombre}</p>
                                            <span className="text-[10px] font-bold text-amber-600 uppercase bg-amber-50 px-1.5 py-0.5 rounded">
                                                No Iniciado • {timer.minutos_restantes} min
                                            </span>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleStartService(timer.consumo_id)}
                                        disabled={startingService === timer.consumo_id}
                                        className="flex items-center gap-2 h-9 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold uppercase shadow-md shadow-emerald-500/20 transition-all disabled:opacity-50"
                                    >
                                        {startingService === timer.consumo_id ? (
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        ) : (
                                            <Play className="w-3.5 h-3.5 fill-current" />
                                        )}
                                        Iniciar
                                    </button>
                                </div>
                            ))}

                            {/* Servicios EN_CURSO - con timer countdown */}
                            {activeTimers.map((timer: any) => (
                                <div key={timer.consumo_id} className="flex items-center justify-between p-3 bg-white border border-emerald-200 rounded-xl shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-2 h-2 rounded-full ${timer.vencido ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'}`} />
                                        <p className="font-bold text-stone-800 text-sm">{timer.producto_nombre}</p>
                                    </div>
                                    <ServicioTimer
                                        consumoId={timer.consumo_id}
                                        showLabel={false}
                                        className="text-xs font-black"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Sección Llaves */}
                {!isCocina && (
                    <div className="bg-stone-50 p-5 rounded-2xl border border-stone-100">
                        <h3 className="text-sm font-bold text-stone-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <Key className="w-4 h-4" /> Control de Llaves
                        </h3>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <p className="text-2xl md:text-3xl font-black text-stone-800">
                                    {llavesPendientes} <span className="text-sm font-medium text-stone-400">/ {ingreso?.llaves_entregadas || 0}</span>
                                </p>
                                <p className="text-xs font-bold text-amber-600 uppercase mt-1">
                                    {llavesPendientes > 0 ? 'Pendientes de devolución' : 'Todas devueltas'}
                                </p>
                            </div>

                            <Button
                                variant="secondary"
                                disabled={llavesPendientes <= 0 || returnKeyMutation.isPending}
                                onClick={() => returnKeyMutation.mutate()}
                                isLoading={returnKeyMutation.isPending}
                                className={llavesPendientes > 0 ? 'bg-amber-100 text-amber-800 hover:bg-amber-200 border-amber-200' : ''}
                            >
                                <RotateCcw className="w-4 h-4 mr-2" />
                                Devolver 1 Llave
                            </Button>
                        </div>
                    </div>
                )}

                {/* Sección Alquileres */}
                {!isCocina && (
                    <div>
                        <h3 className="text-sm font-bold text-stone-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <Package className="w-4 h-4" /> Prendas en Alquiler
                        </h3>

                        {alquileres?.length === 0 ? (
                            <div className="text-center py-8 bg-stone-50 rounded-xl border border-dashed border-stone-200">
                                <p className="text-stone-400 font-medium">No hay prendas alquiladas en esta cuenta</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {alquileres?.map((item: any) => (
                                    <div key={item.id} className="flex justify-between items-center p-3 bg-white border border-stone-100 rounded-xl shadow-sm">
                                        <div>
                                            <p className="font-bold text-stone-800">{item.producto_nombre}</p>
                                            <Badge variant={item.estado_alquiler === 'EN_USO' ? 'warning' : item.estado_alquiler === 'DEVUELTO' ? 'success' : 'error'}>
                                                {item.estado_alquiler}
                                            </Badge>
                                        </div>

                                        {item.estado_alquiler === 'EN_USO' && (
                                            <div className="flex gap-2">
                                                <Button
                                                    size="sm"
                                                    variant="secondary"
                                                    className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200"
                                                    onClick={() => returnItemMutation.mutate({ id: item.id, estado: 'DEVUELTO' })}
                                                    disabled={returnItemMutation.isPending}
                                                >
                                                    Devolver
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="secondary"
                                                    className="bg-red-50 text-red-700 hover:bg-red-100 border-red-200"
                                                    onClick={() => {
                                                        if (confirm('¿Marcar como PERDIDO? Esto no genera cobro automático aún, pero cambia el estado.')) {
                                                            returnItemMutation.mutate({ id: item.id, estado: 'PERDIDO' });
                                                        }
                                                    }}
                                                    disabled={returnItemMutation.isPending}
                                                >
                                                    Perdido
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Sección Consumos de Productos (Nueva para Cocina y General) */}
                <div>
                    <h3 className="text-sm font-bold text-stone-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                        <ShoppingBag className="w-4 h-4" /> Productos y Bebidas
                    </h3>

                    {consumos?.filter((c: any) => c.tipo === 'VENTA').length === 0 ? (
                        <div className="text-center py-8 bg-stone-50 rounded-xl border border-dashed border-stone-200">
                            <p className="text-stone-400 font-medium">No hay productos registrados</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {consumos?.filter((c: any) => c.tipo === 'VENTA').map((item: any) => (
                                <div key={item.id} className="flex justify-between items-center p-3 bg-white border border-stone-100 rounded-xl shadow-sm group">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-stone-50 flex items-center justify-center text-stone-400 font-bold text-xs">
                                            {item.cantidad}x
                                        </div>
                                        <div>
                                            <p className="font-bold text-stone-800 text-sm">{item.producto_nombre}</p>
                                            {!isCocina && (
                                                <span className="text-[10px] text-stone-400 font-bold uppercase">
                                                    S/ {parseFloat(item.total).toFixed(2)}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Cocina no ve papelera en el historial completo.
                                        Su «deshacer» vive en el panel de agregar
                                        consumo y solo alcanza a lo que acaba de
                                        meter; corregir lo antiguo es de Recepción.
                                        El servidor aplica la misma regla, así que
                                        esconder el botón no es la protección: es
                                        no ofrecer algo que responderá 403. */}
                                    {!isCocina && (
                                        <button
                                            onClick={() => handleDeleteConsumo(item.id)}
                                            disabled={deletingId === item.id}
                                            className="p-2 text-stone-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100 disabled:opacity-50"
                                            title="Eliminar este consumo"
                                        >
                                            {deletingId === item.id ? <Spinner size="sm" /> : <Trash2 className="w-4 h-4" />}
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex justify-end pt-4 border-t border-stone-100">
                    <Button variant="primary" onClick={onClose}>
                        Cerrar
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
