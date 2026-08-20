// frontend/src/components/cuentas/CheckoutModal.tsx
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Wallet, X, CheckCircle, AlertTriangle, Key, Package, Plus, Trash2, Users, Smartphone } from 'lucide-react';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/useAuthStore';
import { ReciboVenta } from '../boletas/ReciboVenta';

interface Props {
    ingreso: any;
    onClose: () => void;
    initialPayValues?: {
        efectivo?: number;
        yape?: number;
    };
}

export function CheckoutModal({ ingreso: initialIngreso, onClose, initialPayValues }: Props) {
    const [efectivo, setEfectivo] = useState(initialPayValues?.efectivo?.toString() || '0');
    const [yape, setYape] = useState(initialPayValues?.yape?.toString() || '0');
    const [penalidad, setPenalidad] = useState('0');
    const [descuento, setDescuento] = useState('0');

    /*
     * Una vez cobrado, este mismo modal deja de mostrar el formulario de pago
     * y muestra el recibo — ya no hay nada que cobrar. `null` = seguimos en el
     * formulario; un número = la boleta interna recién creada.
     */
    const [boletaAbierta, setBoletaAbierta] = useState<number | null>(null);

    // Estado para rastrear items perdidos con detalles - Inicializado vacío
    const [pendingIncidence, setPendingIncidence] = useState<{ tipo: string, nombre: string, precio: string }>({ tipo: 'ALQUILER', nombre: '', precio: '0' });
    interface ItemPerdido {
        tipo: 'LLAVE' | 'ALQUILER';
        nombre: string;
        cantidad: number;
        precio_unitario: number;
        total: number;
    }
    const [itemsPerdidos, setItemsPerdidos] = useState<ItemPerdido[]>([]);
    /** Una fila del detalle de acceso: categoría, columna `cantidad_*`, precio y cantidad. */
    interface LineaPersonas { l: string; k: string; p: number; c: number }
    const cargoPorPerdida = itemsPerdidos.reduce((sum, item) => sum + item.total, 0);

    const PRECIO_LLAVE_CANDADO = 10; // Precio por llave/candado perdido
    const queryClient = useQueryClient();
    const user = useAuthStore(state => state.user);

    // 1. Fetch fresh data to ensure we have real-time status of returns
    const { data: ingresoData } = useQuery({
        queryKey: ['ingreso_checkout', initialIngreso.id],
        queryFn: async () => {
            const res = await api.get('/ingresos/activos');
            return res.data.data.find((i: any) => i.id === initialIngreso.id) || initialIngreso;
        },
        // Se detiene en cuanto se cobra: la cuenta ya está cerrada, y seguir
        // preguntando cada 2 s mientras se ve el recibo no sirve de nada.
        refetchInterval: boletaAbierta ? false : 2000
    });

    const { data: consumos } = useQuery({
        queryKey: ['consumos_checkout', initialIngreso.id],
        queryFn: async () => {
            const res = await api.get(`/consumos?ingreso_id=${initialIngreso.id}`);
            return res.data.data;
        }
    });

    // Obtener productos de alquiler para la sección de pérdidas
    const { data: productosAlquiler } = useQuery({
        queryKey: ['productos_alquiler'],
        queryFn: async () => {
            const res = await api.get('/productos');
            return res.data.data.filter((p: any) => p.tipo === 'ALQUILER');
        }
    });

    const { data: tarifas } = useQuery({
        queryKey: ['tarifas'],
        queryFn: async () => {
            const res = await api.get('/tarifas');
            return res.data.data;
        }
    });

    const tarifaToKey = (categoria: string): string => {
        const cat = categoria.toUpperCase().trim();
        if (cat.includes('ADULTO') && !cat.includes('MAYOR')) return 'cantidad_adultos';
        if (cat.includes('NI') && !cat.includes('NIVEL')) return 'cantidad_ninos';
        if (cat.includes('ADOLESC')) return 'cantidad_adolescentes';
        if (cat.includes('MAYOR')) return 'cantidad_adultos_mayores';
        if (cat.includes('ACADEMIA')) return 'cantidad_academia';
        return 'cantidad_' + categoria.toLowerCase().trim().replace(/[^a-z0-9_]+/g, '_');
    };

    const ingreso = ingresoData || initialIngreso;

    // Calculate pending items - Include ALQUILER or anything marked as 'EN_USO' (utensils, etc)
    const alquileres = consumos?.filter((c: any) => c.tipo === 'ALQUILER' || c.estado_alquiler === 'EN_USO') || [];
    const alquileresPendientes = alquileres.filter((c: any) => c.estado_alquiler === 'EN_USO');
    const llavesPendientes = (ingreso.llaves_entregadas || 0) - (ingreso.llaves_devueltas || 0);

    const hasPendingItems = llavesPendientes > 0 || alquileresPendientes.length > 0;

    const totalBruto = parseFloat(ingreso.subtotal_acceso || 0) +
        parseFloat(ingreso.subtotal_consumos || 0) +
        parseFloat(ingreso.subtotal_servicios || 0);

    // Cantidad pendiente de pagar
    const pagadoPreviamente = parseFloat(ingreso.monto_pagado_inicio || 0);

    // Helper to parse price strings safely
    const parseVal = (v: any) => {
        if (typeof v === 'number') return v;
        return parseFloat(v?.toString().replace(',', '.') || '0') || 0;
    };

    const totalConRecargos = totalBruto + parseVal(penalidad) + cargoPorPerdida - parseVal(descuento);

    // El total a cobrar ahora es la diferencia
    const totalPagar = Math.max(0, totalConRecargos - pagadoPreviamente);

    const totalInput = parseVal(efectivo) + parseVal(yape);
    const faltante = Math.max(0, totalPagar - totalInput);

    /*
     * No se puede cerrar una cuenta con activos sin devolver. Punto.
     *
     * Había un interruptor «Autorizar salida» que saltaba este bloqueo y dejaba
     * la cuenta en `PENDIENTE_DEVOLUCION`. Al volver el cliente con la llave, el
     * segundo checkout la cobraba ENTERA otra vez, porque el descuento de lo ya
     * pagado dependía del flag `pagado_inicio`, que solo se escribe al abrir la
     * cuenta. Cuatro clientes pagaron el doble (S/ 191). Las dos salidas legítimas
     * siguen en el panel de Devoluciones: recibir el activo, o marcarlo perdido
     * —que además cobra la multa—.
     */
    const bloqueadoPorPendientes = hasPendingItems;

    /** Nombra el activo que falta: «Resolver pendientes» no decía qué hacer. */
    const textoBloqueo = llavesPendientes > 0 && alquileresPendientes.length > 0
        ? 'Recibe la llave y las prendas'
        : llavesPendientes > 0
            ? `Recibe ${llavesPendientes === 1 ? 'la llave' : `las ${llavesPendientes} llaves`}`
            : alquileresPendientes.length === 1
                ? `Recibe ${alquileresPendientes[0].producto_nombre}`
                : `Recibe las ${alquileresPendientes.length} prendas`;

    const checkoutMutation = useMutation({
        mutationFn: (data: any) => api.post('/checkout', data),
        onSuccess: (res) => {
            /*
             * Cobrar cambia tres números del dashboard a la vez: personas
             * dentro (la cuenta se cierra), ingresos de hoy y total caja. Sin
             * esta invalidación el panel seguía mostrando el estado de antes
             * del cobro hasta que pasaban los 30 s de `refetchInterval` — el
             * cajero cobraba, miraba el dashboard y el número no se había
             * movido.
             */
            queryClient.invalidateQueries({ queryKey: ['activos'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });

            if (res.data.data.boleta_id) {
                /*
                 * El recibo se muestra AQUÍ MISMO, en este modal — no en una
                 * pestaña nueva. `boletaAbierta` hace que el `return` de abajo
                 * cambie de la pantalla de cobro a `ReciboVenta`; el modal
                 * sigue abierto hasta que el cajero pulsa Volver, que es quien
                 * llama a `onClose` de verdad.
                 */
                setBoletaAbierta(res.data.data.boleta_id);
                toast.success('¡Pago exitoso!');
            } else {
                toast.success('Salida finalizada. Todo cubierto.');
                onClose();
            }
        },
        onError: (error: any) => {
            console.error('Checkout error:', error);
            const message = error.response?.data?.error?.message || error.message || 'Error al procesar el pago';
            toast.error(message);
        }
    });

    const returnKeyMutation = useMutation({
        mutationFn: () => api.post('/ingresos/devolver-llaves', {
            ingreso_id: ingreso.id,
            cantidad: 1
        }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['ingreso_checkout'] });
            queryClient.invalidateQueries({ queryKey: ['activos'] });
            toast.success('Llave devuelta');
        },
        onError: (err: any) => toast.error(err.response?.data?.error?.message || 'Error al devolver llave')
    });

    const returnItemMutation = useMutation({
        mutationFn: (data: { id: number, estado: string }) =>
            api.post('/consumos/devolver', { consumo_id: data.id, estado: data.estado }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['consumos_checkout'] });
            toast.success('Item actualizado');
        },
        onError: () => toast.error('Error al actualizar item')
    });

    const deleteConsumoMutation = useMutation({
        mutationFn: (id: number) => api.post('/consumos/delete', { id }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['consumos_checkout'] });
            queryClient.invalidateQueries({ queryKey: ['activos'] });
            queryClient.invalidateQueries({ queryKey: ['ingreso_checkout'] });
            toast.success('Item eliminado');
        },
        onError: () => toast.error('Error al eliminar item')
    });

    /*
     * Quitar una línea de personas de la cuenta.
     *
     * No hace falta endpoint nuevo: `/ingresos/agregar-personas` ya acepta
     * cantidades negativas —hace `max(0, actual + delta)` por columna y suma el
     * delta al `subtotal_acceso`—, así que mandar el negado de la cantidad actual
     * deja la línea en cero. `total_personas` es GENERATED y se recalcula sola.
     */
    const quitarPersonasMutation = useMutation({
        mutationFn: (data: { columna: string, cantidad: number }) => api.post('/ingresos/agregar-personas', {
            ingreso_id: ingreso.id,
            [data.columna]: -data.cantidad,
        }),
        onSuccess: (res) => {
            queryClient.invalidateQueries({ queryKey: ['ingreso_checkout'] });
            queryClient.invalidateQueries({ queryKey: ['activos'] });
            /*
             * `agregar-personas` recorre las tarifas ACTIVAS. Si la línea viene de
             * una tarifa desactivada después de abrir la cuenta, su columna no está
             * en el mapa, el endpoint responde «No hay cambios» y no toca nada: sin
             * este aviso el cajero vería un toast de éxito y la línea seguiría ahí.
             */
            if (res.data?.data?.message === 'No hay cambios') {
                toast.error('Esa tarifa ya no está activa: ajústala desde Historial / Reajuste.');
                return;
            }
            toast.success('Línea quitada de la cuenta');
        },
        onError: (err: any) => toast.error(
            err.response?.data?.error?.message || 'No se pudo quitar la línea'
        )
    });


    // ... (other state)

    const handleCheckout = () => {
        // Validation logic
        // If returning all, we don't care about pending items check because they will be cleared.
        if (bloqueadoPorPendientes) {
            toast.error('Falta recibir un activo. Márcalo como devuelto o como perdido.');
            return;
        }

        if (faltante > 0) {
            toast.error('El monto pagado es insuficiente');
            return;
        }

        checkoutMutation.mutate({
            ingreso_id: ingreso.id,
            monto_efectivo: parseVal(efectivo),
            monto_yape: parseVal(yape),
            monto_plin: 0,
            monto_transferencia: 0,
            monto_tarjeta: 0,
            recargo_penalidad: parseVal(penalidad),
            descuento: parseVal(descuento),
            permitir_pendientes: false,
            devolver_todo: false,
            cargo_perdida: cargoPorPerdida,
            items_perdidos: itemsPerdidos,
            usuario_id: user?.id
        });
    };



    /*
     * Ya se cobró: este modal muda de piel. En vez del formulario de pago,
     * muestra el recibo —mismo `ReciboVenta` que usa la página de reimpresión
     * del historial— dentro de la MISMA ventana modal, no en una pestaña
     * nueva. `onVolver` cierra el modal entero: es cuando el cajero ya
     * terminó con esta venta y `onClose` avisa al padre para refrescar la
     * lista de cuentas.
     */
    if (boletaAbierta) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
                <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-all" onClick={onClose} />
                <div className="relative w-full max-w-md sm:max-w-lg h-full sm:h-[92vh] bg-stone-100 rounded-none sm:rounded-3xl shadow-2xl overflow-hidden ring-1 ring-black/5">
                    <ReciboVenta boletaId={boletaAbierta} onVolver={onClose} />
                </div>
            </div>
        );
    }

    /*
     * Mismo criterio que la pantalla de ingreso: una sola escala tipográfica,
     * nada por debajo de 10px, `font-black` reservado para nada (el peso máximo
     * es `bold`) y cuatro colores con significado fijo — emerald = efectivo y
     * acción, sky = digital, amber = advertencia, rose = falta o multa.
     */
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
            {/* Fondo */}
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-all" onClick={onClose} />

            {/* En móvil los dos paneles se apilan y el scroll lo lleva este contenedor;
                desde md vuelven a ser dos columnas con scroll interno independiente. */}
            <div className="relative w-full max-w-7xl h-full sm:h-[92vh] bg-slate-50 rounded-none sm:rounded-3xl shadow-2xl flex flex-col md:flex-row overflow-y-auto md:overflow-hidden ring-1 ring-black/5">

                {/* ------------------------------------------------------------------
                 * IZQUIERDA · Devoluciones, incidencias y detalle de la cuenta
                 * ------------------------------------------------------------------ */}
                <div className="w-full md:w-[60%] flex flex-col h-auto md:h-full min-h-0 relative z-10 bg-slate-50">

                    <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex justify-between items-center sticky top-0 z-20">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                <Users className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                                <h1 className="text-base font-bold text-slate-900 leading-tight truncate">
                                    {ingreso.cliente_nombre || 'Cliente general'}
                                </h1>
                                <div className="flex items-center gap-2 mt-0.5">
                                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-medium text-slate-500">
                                        Locker #{ingreso.codigo.split('-')[1]}
                                    </span>
                                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                        En servicio
                                    </span>
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            aria-label="Cerrar"
                            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-700 transition-colors shrink-0"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 custom-scrollbar">

                        {/* 1 · Devoluciones ------------------------------------------ */}
                        <section className="bg-white rounded-2xl border border-slate-200 p-4">
                            <div className="flex items-center justify-between gap-3 mb-3">
                                <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                                    <Key className="w-3.5 h-3.5" /> Devoluciones
                                </h3>
                                {hasPendingItems && (
                                    <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-700 text-[10px] font-semibold uppercase tracking-wide">
                                        Revisión requerida
                                    </span>
                                )}
                            </div>

                            {!hasPendingItems ? (
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2.5 flex items-center gap-2.5">
                                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <p className="text-[13px] text-emerald-800">
                                        Todo recibido: locker y prendas en orden.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {llavesPendientes > 0 && (
                                        <div className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-amber-500 shrink-0">
                                                    <Key className="w-4 h-4" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-[13px] font-medium text-slate-800">Llave del locker</p>
                                                    <p className="text-[11px] text-slate-400">
                                                        Cantidad {llavesPendientes} · obligatorio
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <button
                                                    onClick={() => returnKeyMutation.mutate()}
                                                    className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium transition-colors active:scale-95 flex items-center gap-1.5"
                                                >
                                                    <CheckCircle className="w-3.5 h-3.5" /> Recibir
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        if (confirm('¿Reportar pérdida de llave?')) {
                                                            returnKeyMutation.mutate();
                                                            setItemsPerdidos(p => [...p, { tipo: 'LLAVE', nombre: 'Llave perdida', cantidad: 1, precio_unitario: PRECIO_LLAVE_CANDADO, total: PRECIO_LLAVE_CANDADO }]);
                                                            toast('Multa agregada', { icon: '🏷️' });
                                                        }
                                                    }}
                                                    title="Reportar pérdida"
                                                    className="w-9 h-9 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 flex items-center justify-center transition-colors"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {alquileresPendientes.map((item: any) => (
                                        <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-sky-500 shrink-0">
                                                    <Package className="w-4 h-4" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-[13px] font-medium text-slate-800 truncate">{item.producto_nombre}</p>
                                                    <p className="text-[11px] text-slate-400">Alquiler · en uso</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <button
                                                    onClick={() => returnItemMutation.mutate({ id: item.id, estado: 'DEVUELTO' })}
                                                    className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white text-slate-600 text-[13px] font-medium hover:border-emerald-500 hover:text-emerald-600 transition-colors active:scale-95 flex items-center gap-1.5"
                                                >
                                                    <CheckCircle className="w-3.5 h-3.5" /> Recibir
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        const p = parseFloat(item.precio_unitario) || 15;
                                                        if (confirm(`¿Reportar pérdida de ${item.producto_nombre}?`)) {
                                                            returnItemMutation.mutate({ id: item.id, estado: 'PERDIDO' });
                                                            setItemsPerdidos(prev => [...prev, { tipo: 'ALQUILER', nombre: item.producto_nombre, cantidad: 1, precio_unitario: p, total: p }]);
                                                            toast('Multa agregada', { icon: '🏷️' });
                                                        }
                                                    }}
                                                    title="Reportar pérdida"
                                                    className="w-9 h-9 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 flex items-center justify-center transition-colors"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* 2 · Incidencias y multas ---------------------------------- */}
                        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                            <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                                <AlertTriangle className="w-3.5 h-3.5" /> Incidencias y multas
                            </h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] font-medium text-slate-500 mb-1.5">Plantilla de cobro</label>
                                    <div className="relative">
                                        <select
                                            className="w-full h-10 pl-3 pr-9 text-[13px] text-slate-700 bg-white border border-slate-200 rounded-xl outline-none appearance-none cursor-pointer hover:border-slate-300 focus:border-emerald-500 transition-colors"
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                if (value === 'CUSTOM') {
                                                    setPendingIncidence({ tipo: 'ALQUILER', nombre: '', precio: '0' });
                                                    e.target.value = '';
                                                    return;
                                                }
                                                const [t, n] = value.split('|');
                                                if (t) {
                                                    setPendingIncidence({ tipo: t, nombre: n, precio: '0' });
                                                    e.target.value = '';
                                                }
                                            }}
                                            defaultValue=""
                                        >
                                            <option value="" disabled>Seleccione un motivo…</option>
                                            <optgroup label="General">
                                                <option value="CUSTOM">✏️ Limpiar / manual</option>
                                                <option value="LLAVE|Llave/Candado">🔐 Llave del locker</option>
                                            </optgroup>
                                            <optgroup label="Menaje / utensilios">
                                                <option value="ALQUILER|Vaso">🥛 Vaso de vidrio</option>
                                                <option value="ALQUILER|Plato">🍽️ Plato</option>
                                                <option value="ALQUILER|Jarra">🏺 Jarra</option>
                                                <option value="ALQUILER|Cerveza (Botella/Envase)">🍺 Cerveza (envase)</option>
                                            </optgroup>
                                            {productosAlquiler?.length > 0 && (
                                                <optgroup label="Prendas de alquiler">
                                                    {Array.from(new Set(productosAlquiler.map((p: any) => p.nombre))).map(name => {
                                                        const prod = productosAlquiler.find((p: any) => p.nombre === name);
                                                        return (
                                                            <option key={prod.id} value={`ALQUILER|${prod.nombre}`}>📦 {prod.nombre}</option>
                                                        );
                                                    })}
                                                </optgroup>
                                            )}
                                        </select>
                                        <Package className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[11px] font-medium text-slate-500 mb-1.5">Monto de la multa</label>
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1 h-10 flex items-center bg-white border border-slate-200 rounded-xl overflow-hidden focus-within:border-emerald-500 transition-colors">
                                            <span className="pl-3 pr-1 text-[13px] text-slate-400">S/</span>
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                className="w-full pr-3 bg-transparent text-sm font-semibold text-slate-800 tabular-nums outline-none placeholder:font-normal placeholder:text-slate-300"
                                                value={pendingIncidence.precio === '0' ? '' : pendingIncidence.precio}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    if (/^[0-9.,]*$/.test(val)) setPendingIncidence({ ...pendingIncidence, precio: val });
                                                }}
                                                placeholder="0.00"
                                            />
                                        </div>
                                        <button
                                            onClick={() => {
                                                const pNum = parseVal(pendingIncidence.precio);
                                                if (!pendingIncidence.nombre || pNum <= 0) {
                                                    toast.error('Ingrese nombre y precio válido');
                                                    return;
                                                }
                                                setItemsPerdidos(prev => [...prev, { tipo: pendingIncidence.tipo as ItemPerdido['tipo'], nombre: pendingIncidence.nombre, cantidad: 1, precio_unitario: pNum, total: pNum }]);
                                                toast.success('Multa agregada');
                                                setPendingIncidence({ tipo: 'ALQUILER', nombre: '', precio: '0' });
                                            }}
                                            disabled={!pendingIncidence.nombre || parseVal(pendingIncidence.precio) <= 0}
                                            aria-label="Agregar multa"
                                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${(!pendingIncidence.nombre || parseVal(pendingIncidence.precio) <= 0)
                                                ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                                : 'bg-emerald-600 text-white hover:bg-emerald-700 active:scale-95'}`}
                                        >
                                            <Plus className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-medium text-slate-500 mb-1.5">Descripción del motivo</label>
                                <input
                                    type="text"
                                    className="w-full h-10 px-3 text-[13px] text-slate-800 bg-white border border-slate-200 rounded-xl outline-none focus:border-emerald-500 transition-colors placeholder:text-slate-400"
                                    value={pendingIncidence.nombre}
                                    onChange={(e) => setPendingIncidence({ ...pendingIncidence, nombre: e.target.value })}
                                    placeholder="Ej: plato roto, llave extraviada…"
                                />
                            </div>

                            {itemsPerdidos.length > 0 && (
                                <div className="space-y-2 pt-1 animate-in fade-in slide-in-from-top-2 duration-300">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-500">
                                            Faltantes confirmados
                                        </span>
                                        <span className="text-[11px] text-slate-400">{itemsPerdidos.length} ítems</span>
                                    </div>
                                    {itemsPerdidos.map((item, idx) => (
                                        <div key={`lost-${idx}`} className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/50">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <Package className="w-4 h-4 text-rose-500 shrink-0" />
                                                <div className="min-w-0">
                                                    <p className="text-[13px] font-medium text-slate-800 truncate">{item.nombre}</p>
                                                    <p className="text-[11px] text-slate-400">
                                                        Multa · {item.tipo === 'LLAVE' ? 'accesorio' : 'inventario'}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className="text-[13px] font-semibold text-slate-900 tabular-nums">
                                                    S/ {item.total.toFixed(2)}
                                                </span>
                                                <button
                                                    onClick={() => setItemsPerdidos(prev => prev.filter((_, i) => i !== idx))}
                                                    title="Quitar"
                                                    className="w-7 h-7 rounded-lg text-slate-400 hover:bg-rose-100 hover:text-rose-600 flex items-center justify-center transition-colors"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* 3 · Detalle de la cuenta ---------------------------------- */}
                        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                            <div className="px-4 py-2.5 border-b border-slate-100 flex justify-between items-center">
                                <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                                    Detalle de consumos
                                </h3>
                                <span className="text-[11px] text-slate-400 tabular-nums">#{ingreso.id}</span>
                            </div>

                            <div className="p-2 max-h-[280px] overflow-y-auto custom-scrollbar">
                                {(tarifas || [])
                                    .map((t: any) => ({
                                        l: t.categoria,
                                        k: tarifaToKey(t.categoria),
                                        p: parseFloat(t.precio) || 0,
                                        c: parseInt(ingreso[tarifaToKey(t.categoria)] || 0),
                                    }))
                                    .filter((x: LineaPersonas) => x.c > 0)
                                    .map((item: LineaPersonas) => (
                                        <div key={item.k} className="px-2 py-2 flex justify-between items-center gap-3 rounded-lg hover:bg-slate-50 transition-colors">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <span className="w-6 h-6 rounded bg-slate-100 text-slate-600 text-[11px] font-semibold tabular-nums flex items-center justify-center shrink-0">
                                                    {item.c}
                                                </span>
                                                <span className="text-[13px] text-slate-700 truncate">{item.l}</span>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className="text-[13px] font-semibold text-slate-900 tabular-nums">
                                                    S/ {(item.c * item.p).toFixed(2)}
                                                </span>
                                                <button
                                                    onClick={() => {
                                                        if (confirm(`¿Quitar ${item.c} × ${item.l} de la cuenta?`)) {
                                                            quitarPersonasMutation.mutate({ columna: item.k, cantidad: item.c });
                                                        }
                                                    }}
                                                    disabled={quitarPersonasMutation.isPending}
                                                    aria-label={`Quitar ${item.l}`}
                                                    className="w-7 h-7 rounded-lg text-slate-400 hover:bg-rose-100 hover:text-rose-600 disabled:opacity-40 flex items-center justify-center transition-colors"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}

                                <div className="px-2 py-2 my-1 flex justify-between items-center rounded-lg bg-slate-50">
                                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Subtotal acceso</span>
                                    <span className="text-[13px] font-semibold text-slate-800 tabular-nums">
                                        S/ {parseFloat(ingreso.subtotal_acceso).toFixed(2)}
                                    </span>
                                </div>

                                {consumos?.filter((c: any) => ['VENTA', 'ALQUILER', 'SERVICIO'].includes(c.tipo)).map((c: any) => (
                                    <div key={c.id} className="px-2 py-2 flex justify-between items-center gap-3 rounded-lg hover:bg-slate-50 transition-colors">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded tabular-nums shrink-0">
                                                x{c.cantidad}
                                            </span>
                                            <span className="text-[13px] text-slate-700 truncate">{c.producto_nombre}</span>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <span className="text-[13px] font-semibold text-slate-900 tabular-nums">
                                                S/ {(c.cantidad * c.precio_unitario).toFixed(2)}
                                            </span>
                                            <button
                                                onClick={() => { if (confirm('¿Eliminar este consumo?')) deleteConsumoMutation.mutate(c.id) }}
                                                aria-label={`Eliminar ${c.producto_nombre}`}
                                                className="w-7 h-7 rounded-lg text-slate-400 hover:bg-rose-100 hover:text-rose-600 flex items-center justify-center transition-colors"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))}

                                {pagadoPreviamente > 0 && (
                                    <div className="px-2 py-2 mt-1 flex justify-between items-center rounded-lg bg-emerald-50 border border-emerald-100">
                                        <span className="flex items-center gap-1.5 text-[13px] text-emerald-700">
                                            <CheckCircle className="w-3.5 h-3.5" /> Adelanto
                                        </span>
                                        <span className="text-[13px] font-semibold text-emerald-700 tabular-nums">
                                            − S/ {pagadoPreviamente.toFixed(2)}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex justify-between items-baseline">
                                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Total calculado</span>
                                <span className="text-lg font-bold text-slate-900 tabular-nums">S/ {totalPagar.toFixed(2)}</span>
                            </div>
                        </section>
                    </div>
                </div>

                {/* ------------------------------------------------------------------
                 * DERECHA · Terminal de caja
                 * ------------------------------------------------------------------ */}
                <div className="w-full md:w-[40%] bg-white flex flex-col min-h-0 z-20 border-t md:border-t-0 md:border-l border-slate-200">

                    <div className="flex-1 overflow-y-auto custom-scrollbar">

                        {/*
                         * El saldo va `sticky`: antes se perdía al hacer scroll para
                         * llegar a Yape o a los ajustes, justo cuando el cajero lo
                         * necesita para contar el vuelto.
                         */}
                        <div className="sticky top-0 z-10 bg-white border-b border-slate-100 px-4 sm:px-6 pt-4 pb-4">
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <h2 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                                    <Wallet className="w-3.5 h-3.5" /> Terminal de caja
                                </h2>
                                <div className="flex gap-1.5">
                                    {parseVal(descuento) > 0 && (
                                        <span className="px-2 py-0.5 rounded-md bg-rose-50 border border-rose-100 text-[11px] font-medium text-rose-600 tabular-nums">
                                            Desc. −S/ {parseVal(descuento).toFixed(2)}
                                        </span>
                                    )}
                                    {pagadoPreviamente > 0 && (
                                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-100 text-[11px] font-medium text-emerald-700 tabular-nums">
                                            Abono S/ {pagadoPreviamente.toFixed(2)}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-1.5 text-[13px]">
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Total de la sesión</span>
                                    <span className="font-medium text-slate-800 tabular-nums">S/ {totalConRecargos.toFixed(2)}</span>
                                </div>
                                {pagadoPreviamente > 0 && (
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Abono recibido</span>
                                        <span className="font-medium text-emerald-600 tabular-nums">− S/ {pagadoPreviamente.toFixed(2)}</span>
                                    </div>
                                )}
                            </div>

                            <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 py-3 text-center">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                                    Saldo neto a cobrar
                                </p>
                                <p className="text-3xl font-bold text-slate-900 tabular-nums leading-tight mt-0.5">
                                    S/ {totalPagar.toFixed(2)}
                                </p>
                            </div>
                        </div>

                        <div className="px-4 sm:px-6 py-5">
                            {totalPagar > 0 ? (
                                <div className="space-y-4">

                                    {/* Efectivo */}
                                    <div className="rounded-2xl border border-slate-200 p-4 focus-within:border-emerald-500 transition-colors">
                                        <div className="flex items-center gap-3 mb-3">
                                            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                                                <Wallet className="w-4 h-4" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <label className="block text-[11px] font-medium text-slate-500 mb-0.5">Efectivo recibido</label>
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-sm text-slate-400">S/</span>
                                                    <input
                                                        type="text"
                                                        inputMode="decimal"
                                                        value={efectivo === '0' ? '' : efectivo}
                                                        onChange={e => {
                                                            const val = e.target.value;
                                                            if (/^[0-9.,]*$/.test(val)) setEfectivo(val);
                                                        }}
                                                        className="w-full bg-transparent text-xl font-bold text-slate-900 tabular-nums outline-none placeholder:font-normal placeholder:text-slate-300"
                                                        placeholder="0.00"
                                                        autoFocus
                                                        onFocus={(e) => e.target.select()}
                                                    />
                                                </div>
                                            </div>
                                            {parseVal(efectivo) > 0 && (
                                                <button
                                                    onClick={() => setEfectivo('0')}
                                                    aria-label="Limpiar efectivo"
                                                    className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-500 text-slate-400 flex items-center justify-center transition-colors shrink-0"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>
                                        <div className="flex gap-1.5">
                                            {[10, 20, 50, 100].map(opt => (
                                                <button
                                                    key={opt}
                                                    onClick={() => setEfectivo(opt.toString())}
                                                    className="flex-1 h-9 rounded-lg border border-slate-200 bg-white text-[13px] font-medium text-slate-600 tabular-nums hover:border-emerald-400 hover:text-emerald-600 transition-colors"
                                                >
                                                    {opt}
                                                </button>
                                            ))}
                                            <button
                                                onClick={() => setEfectivo(Math.max(0, totalPagar - parseVal(yape.toString())).toString())}
                                                className="px-3 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium transition-colors active:scale-95"
                                            >
                                                Exacto
                                            </button>
                                        </div>
                                    </div>

                                    {/* Yape / digital */}
                                    <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 flex items-center justify-between gap-3 focus-within:border-sky-400 transition-colors">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-10 h-10 rounded-xl bg-white border border-sky-100 flex items-center justify-center text-sky-500 shrink-0">
                                                <Smartphone className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <label className="block text-[11px] font-medium text-sky-700/70 mb-0.5">Yape / Plin / transf.</label>
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-sm text-sky-400">S/</span>
                                                    <input
                                                        type="text"
                                                        inputMode="decimal"
                                                        value={yape === '0' ? '' : yape}
                                                        onChange={e => {
                                                            const val = e.target.value;
                                                            if (/^[0-9.,]*$/.test(val)) setYape(val);
                                                        }}
                                                        className="w-28 bg-transparent text-xl font-bold text-sky-900 tabular-nums outline-none placeholder:font-normal placeholder:text-sky-200"
                                                        placeholder="0.00"
                                                        onFocus={(e) => e.target.select()}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setYape(Math.max(0, totalPagar - parseVal(efectivo.toString())).toString())}
                                            title="Completar con el saldo restante"
                                            className="h-9 px-3.5 rounded-lg bg-white border border-sky-200 text-sky-600 text-[13px] font-medium hover:bg-sky-500 hover:text-white hover:border-sky-500 transition-colors active:scale-95 shrink-0"
                                        >
                                            Exacto
                                        </button>
                                    </div>

                                    {/* Ajustes */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-medium text-slate-500 mb-1.5">Descuento</label>
                                            <div className="h-10 flex items-center px-3 rounded-xl border border-slate-200 focus-within:border-emerald-500 transition-colors">
                                                <span className="text-[13px] text-slate-400 mr-1.5">S/</span>
                                                <input
                                                    type="text"
                                                    inputMode="decimal"
                                                    value={descuento !== '0' ? descuento : ''}
                                                    onChange={e => {
                                                        const val = e.target.value;
                                                        if (/^[0-9.,]*$/.test(val)) setDescuento(val);
                                                    }}
                                                    className="w-full bg-transparent text-sm font-semibold text-slate-800 tabular-nums outline-none placeholder:font-normal placeholder:text-slate-300"
                                                    placeholder="0.00"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-medium text-slate-500 mb-1.5">Recargo / extra</label>
                                            <div className="h-10 flex items-center px-3 rounded-xl border border-slate-200 focus-within:border-rose-400 transition-colors">
                                                <span className="text-[13px] text-slate-400 mr-1.5">S/</span>
                                                <input
                                                    type="text"
                                                    inputMode="decimal"
                                                    value={penalidad !== '0' ? penalidad : ''}
                                                    onChange={e => {
                                                        const val = e.target.value;
                                                        if (/^[0-9.,]*$/.test(val)) setPenalidad(val);
                                                    }}
                                                    className="w-full bg-transparent text-sm font-semibold text-rose-600 tabular-nums outline-none placeholder:font-normal placeholder:text-slate-300"
                                                    placeholder="0.00"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-12 text-center animate-in fade-in duration-300">
                                    <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 mb-4">
                                        <CheckCircle className="w-8 h-8" />
                                    </div>
                                    <h3 className="text-base font-bold text-slate-900 mb-1">Cuenta saldada</h3>
                                    <p className="text-[13px] text-slate-500 max-w-[220px]">
                                        {hasPendingItems
                                            ? 'Falta completar la recepción de activos.'
                                            : 'Todos los saldos y activos están cubiertos.'}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Pie: faltante o vuelto, y la acción */}
                    <div className="px-4 sm:px-6 py-4 bg-white border-t border-slate-200 flex flex-col gap-3">
                        <div className="flex items-baseline justify-between">
                            {faltante > 0 ? (
                                <>
                                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Falta</span>
                                    <span className="text-lg font-bold text-rose-600 tabular-nums">S/ {faltante.toFixed(2)}</span>
                                </>
                            ) : (
                                <>
                                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Vuelto</span>
                                    <span className="text-lg font-bold text-emerald-600 tabular-nums">
                                        S/ {Math.abs(totalPagar - totalInput).toFixed(2)}
                                    </span>
                                </>
                            )}
                        </div>

                        <button
                            onClick={handleCheckout}
                            disabled={checkoutMutation.isPending || bloqueadoPorPendientes}
                            className={`w-full h-12 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all active:scale-[0.98] ${faltante > 0.01
                                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                : bloqueadoPorPendientes
                                    ? 'bg-amber-50 text-amber-700 border border-amber-200 cursor-not-allowed'
                                    : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-600/20'}`}
                        >
                            {checkoutMutation.isPending ? (
                                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : bloqueadoPorPendientes ? (
                                <><AlertTriangle className="w-4 h-4" /> {textoBloqueo}</>
                            ) : (
                                <><CheckCircle className="w-4 h-4" /> Finalizar y generar boleta</>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
