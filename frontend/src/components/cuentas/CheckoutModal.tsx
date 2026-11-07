// frontend/src/components/cuentas/CheckoutModal.tsx
import { useState, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Wallet, X, CheckCircle, AlertTriangle, Key, Package, Plus, Trash2, Users, Smartphone, Receipt } from 'lucide-react';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';
import { BoletaModal } from '../boletas/BoletaModal';
import { useConfirmacion } from '../ui';
import { useDialogoModal } from '../../hooks/useDialogoModal';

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
    const confirmar = useConfirmacion();
    const [descuento, setDescuento] = useState('0');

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

    /*
     * Comprobante electrónico: se emite salvo que el cajero lo desactive.
     *
     * El valor por defecto es SÍ y se reinicia en cada apertura del modal —el
     * componente se desmonta al cerrarse—, para que apagarlo en un cobro no
     * arrastre la decisión al siguiente. Un interruptor pegajoso aquí dejaría
     * un turno entero de cobros sin comprobante sin que nadie lo notara.
     */
    const [emitirBoleta, setEmitirBoleta] = useState(true);

    /*
     * Boleta recién cobrada. Mientras tenga valor, este componente pinta el
     * ticket EN LUGAR del formulario de cobro: el cobro ya terminó y volver a
     * enseñar los importes solo invita a tocarlos.
     */
    const [boletaEmitida, setBoletaEmitida] = useState<number | null>(null);

    // `abierto` se apaga en cuanto hay boleta: a partir de ahi manda
    // `BoletaModal`, que trae su propio dialogo. Con los dos encendidos, un
    // Escape cerraria el ticket y el cobro a la vez.
    const dialogoRef = useRef<HTMLDivElement>(null);
    useDialogoModal({
        abierto: boletaEmitida === null,
        onCerrar: onClose,
        ref: dialogoRef,
    });

    /*
     * Si el módulo está apagado en el servidor no se enseña el interruptor: un
     * control que no hace nada engaña más que la ausencia del control.
     * `staleTime` alto porque esto solo cambia al tocar el `.env`.
     */
    const { data: facturacion } = useQuery<{ habilitada: boolean; serie: string }>({
        queryKey: ['facturacion-estado'],
        queryFn: async () => (await api.get('/facturacion')).data.data,
        staleTime: 10 * 60 * 1000,
    });
    /** Una fila del detalle de acceso: categoría, columna `cantidad_*`, precio y cantidad. */
    interface LineaPersonas { l: string; k: string; p: number; c: number }
    const cargoPorPerdida = itemsPerdidos.reduce((sum, item) => sum + item.total, 0);

    const PRECIO_LLAVE_CANDADO = 10; // Precio por llave/candado perdido
    const queryClient = useQueryClient();

    // 1. Fetch fresh data to ensure we have real-time status of returns
    const { data: ingresoData } = useQuery({
        queryKey: ['ingreso_checkout', initialIngreso.id],
        queryFn: async () => {
            const res = await api.get('/ingresos/activos');
            return res.data.data.find((i: any) => i.id === initialIngreso.id) || initialIngreso;
        },
        refetchInterval: 2000 // Polling rápido durante el checkout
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
        /*
         * Timeout propio, mayor que los 10 s de axios. El cobro ya no es una
         * operación puramente local: tras confirmar la transacción intenta
         * emitir el comprobante electrónico, y esa llamada tiene su propio
         * margen en el servidor. Si axios cortara antes, el cajero vería un
         * error de red sobre un cobro que SÍ se hizo.
         */
        mutationFn: (data: any) => api.post('/checkout', data, { timeout: 25000 }),
        onSuccess: (res) => {
            queryClient.invalidateQueries({ queryKey: ['activos'] });

            /*
             * El ticket ya NO se abre en una pestaña nueva.
             *
             * `window.open` en una caja es mal negocio: el navegador puede
             * bloquear la ventana emergente, quedan pestañas huérfanas que nadie
             * cierra, y el cajero pierde el foco justo cuando tiene que atender
             * al siguiente. Ahora el ticket sustituye a esta pantalla y al
             * cerrarlo se vuelve a las cuentas.
             *
             * Tampoco hay ya un toast de confirmación: el propio ticket es la
             * confirmación, y dos avisos para el mismo hecho enseñan a ignorar
             * los avisos.
             */
            if (res.data.data.boleta_id) {
                setBoletaEmitida(res.data.data.boleta_id);
                return;
            }

            toast.success('Salida finalizada. Todo cubierto.');
            onClose();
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
                toast.error('Esa tarifa ya no está activa: ajústala desde Ventas y comprobantes.');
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
            // Solo un `false` explícito desactiva la emisión; el servidor asume
            // que sí ante la ausencia del campo.
            emitir_boleta: emitirBoleta,
            // Sin `usuario_id`: el servidor lo saca del token. Era editable, y en
            // `boletas.usuario_id` esa columna es lo unico que dice quien vendio.
        });
    };



    /*
     * Cobrado: el ticket ocupa el sitio del formulario.
     *
     * Va DESPUÉS de todos los hooks —las reglas de React no admiten un `return`
     * antes— y sustituye la pantalla entera en vez de apilar un diálogo sobre
     * otro: dos velos superpuestos oscurecen el fondo el doble y dejan al cajero
     * sin saber cuál cierra con `Escape`.
     */
    if (boletaEmitida !== null) {
        return (
            <BoletaModal
                boletaId={boletaEmitida}
                reciénCobrada
                onClose={() => {
                    setBoletaEmitida(null);
                    onClose();
                }}
            />
        );
    }

    /*
     * Mismo criterio que la pantalla de ingreso: una sola escala tipográfica,
     * nada por debajo de 10px, `font-black` reservado para nada (el peso máximo
     * es `bold`) y cuatro colores con significado fijo — emerald = efectivo y
     * acción, sky = digital, amber = advertencia, rose = falta o multa.
     */
    return (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-0 sm:p-4">
            {/* Fondo */}
            <div className="absolute inset-0 bg-[var(--sauna-overlay)] transition-opacity" onClick={onClose} aria-hidden="true" />

            {/* En móvil los dos paneles se apilan y el scroll lo lleva este contenedor;
                desde md vuelven a ser dos columnas con scroll interno independiente. */}
            <div
                ref={dialogoRef}
                role="dialog"
                aria-modal="true"
                aria-label="Cobro y salida"
                tabIndex={-1}
                className="relative w-full max-w-7xl h-full sm:h-[92vh] bg-sauna-control rounded-none sm:rounded-modal sombra-flotante flex flex-col md:flex-row overflow-y-auto md:overflow-hidden outline-none anima-entrada"
            >

                {/* ------------------------------------------------------------------
                 * IZQUIERDA · Devoluciones, incidencias y detalle de la cuenta
                 * ------------------------------------------------------------------ */}
                <div className="w-full md:w-[60%] flex flex-col h-auto md:h-full min-h-0 relative z-10 bg-sauna-control">

                    <div className="px-5 py-3.5 bg-sauna-surface border-b border-sauna-border flex justify-between items-center sticky top-0 z-20">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-xl bg-sauna-green text-sauna-on-accent flex items-center justify-center shrink-0">
                                <Users className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                                <h1 className="text-base font-bold text-sauna-ink leading-tight truncate">
                                    {ingreso.cliente_nombre || 'Cliente general'}
                                </h1>
                                <div className="flex items-center gap-2 mt-0.5">
                                    <span className="px-1.5 py-0.5 rounded bg-sauna-control text-xs font-medium text-sauna-ink-secondary">
                                        Locker #{ingreso.codigo.split('-')[1]}
                                    </span>
                                    <span className="text-xs text-sauna-ink-muted flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-sauna-green" />
                                        En servicio
                                    </span>
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            aria-label="Cerrar"
                            className="w-10 h-10 rounded-control bg-sauna-control hover:bg-sauna-border flex items-center justify-center text-sauna-ink-secondary hover:text-sauna-ink transition-colors duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 custom-scrollbar">

                        {/* 1 · Devoluciones ------------------------------------------ */}
                        <section className="bg-sauna-surface rounded-card border border-sauna-border p-4">
                            <div className="flex items-center justify-between gap-3 mb-3">
                                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-sauna-ink-secondary">
                                    <Key className="w-3.5 h-3.5" /> Devoluciones
                                </h3>
                                {hasPendingItems && (
                                    <span className="px-2 py-0.5 rounded-control bg-sauna-warning-soft text-sauna-warning text-xs font-semibold uppercase tracking-wide">
                                        Revisión requerida
                                    </span>
                                )}
                            </div>

                            {!hasPendingItems ? (
                                <div className="rounded-xl border border-sauna-green/20 bg-sauna-green-soft/60 px-3 py-2.5 flex items-center gap-2.5">
                                    <CheckCircle className="w-4 h-4 text-sauna-green shrink-0" />
                                    <p className="text-sm text-sauna-green">
                                        Todo recibido: locker y prendas en orden.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {llavesPendientes > 0 && (
                                        <div className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-sauna-border bg-sauna-control/60">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-9 h-9 rounded-control bg-sauna-surface border border-sauna-border flex items-center justify-center text-sauna-warning shrink-0">
                                                    <Key className="w-4 h-4" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium text-sauna-ink">Llave del locker</p>
                                                    <p className="text-xs text-sauna-ink-muted">
                                                        Cantidad {llavesPendientes} · obligatorio
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <button
                                                    onClick={() => returnKeyMutation.mutate()}
                                                    className="h-9 px-3.5 rounded-control bg-sauna-green hover:bg-sauna-green-hover text-sauna-on-accent text-sm font-medium transition-colors active:scale-95 flex items-center gap-1.5"
                                                >
                                                    <CheckCircle className="w-3.5 h-3.5" /> Recibir
                                                </button>
                                                <button
                                                    onClick={async () => {
                                                        const { ok } = await confirmar({
                                                            titulo: 'Reportar una llave perdida',
                                                            descripcion: `Se añade a la cuenta una penalidad de S/ ${PRECIO_LLAVE_CANDADO.toFixed(2)} y la llave deja de estar pendiente.`,
                                                            tono: 'peligro',
                                                            textoConfirmar: 'Cobrar la pérdida',
                                                        });
                                                        if (!ok) return;

                                                        returnKeyMutation.mutate();
                                                        setItemsPerdidos(p => [...p, { tipo: 'LLAVE', nombre: 'Llave perdida', cantidad: 1, precio_unitario: PRECIO_LLAVE_CANDADO, total: PRECIO_LLAVE_CANDADO }]);
                                                    }}
                                                    title="Reportar pérdida"
                                                    className="w-9 h-9 rounded-control text-sauna-ink-muted hover:bg-sauna-danger-soft hover:text-sauna-danger flex items-center justify-center transition-colors"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {alquileresPendientes.map((item: any) => (
                                        <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-sauna-border bg-sauna-control/60">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-9 h-9 rounded-control bg-sauna-surface border border-sauna-border flex items-center justify-center text-sauna-info shrink-0">
                                                    <Package className="w-4 h-4" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium text-sauna-ink truncate">{item.producto_nombre}</p>
                                                    <p className="text-xs text-sauna-ink-muted">Alquiler · en uso</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <button
                                                    onClick={() => returnItemMutation.mutate({ id: item.id, estado: 'DEVUELTO' })}
                                                    className="h-9 px-3.5 rounded-control border border-sauna-border bg-sauna-surface text-sauna-ink-secondary text-sm font-medium hover:border-sauna-green hover:text-sauna-green transition-colors active:scale-95 flex items-center gap-1.5"
                                                >
                                                    <CheckCircle className="w-3.5 h-3.5" /> Recibir
                                                </button>
                                                <button
                                                    onClick={async () => {
                                                        const p = parseFloat(item.precio_unitario) || 15;
                                                        const { ok } = await confirmar({
                                                            titulo: `Reportar ${item.producto_nombre} como perdido`,
                                                            descripcion: `Se añade a la cuenta una penalidad de S/ ${p.toFixed(2)} y el alquiler deja de estar pendiente.`,
                                                            tono: 'peligro',
                                                            textoConfirmar: 'Cobrar la pérdida',
                                                        });
                                                        if (!ok) return;

                                                        returnItemMutation.mutate({ id: item.id, estado: 'PERDIDO' });
                                                        setItemsPerdidos(prev => [...prev, { tipo: 'ALQUILER', nombre: item.producto_nombre, cantidad: 1, precio_unitario: p, total: p }]);
                                                    }}
                                                    title="Reportar pérdida"
                                                    className="w-9 h-9 rounded-control text-sauna-ink-muted hover:bg-sauna-danger-soft hover:text-sauna-danger flex items-center justify-center transition-colors"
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
                        <section className="bg-sauna-surface rounded-card border border-sauna-border p-4 space-y-3">
                            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-sauna-ink-secondary">
                                <AlertTriangle className="w-3.5 h-3.5" /> Incidencias y multas
                            </h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sm font-medium text-sauna-ink-secondary mb-1.5">Plantilla de cobro</label>
                                    <div className="relative">
                                        <select
                                            className="w-full h-10 pl-3 pr-9 text-sm text-sauna-ink-secondary bg-sauna-surface border border-sauna-border rounded-xl outline-none appearance-none cursor-pointer hover:border-sauna-border-strong focus:border-sauna-green transition-colors"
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
                                        <Package className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-sauna-ink-muted" />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-sauna-ink-secondary mb-1.5">Monto de la multa</label>
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1 h-10 flex items-center bg-sauna-surface border border-sauna-border rounded-xl overflow-hidden focus-within:border-sauna-green transition-colors">
                                            <span className="pl-3 pr-1 text-base text-sauna-ink-muted">S/</span>
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                className="w-full pr-3 bg-transparent text-base font-semibold text-sauna-ink tabular-nums outline-none placeholder:font-normal placeholder:text-sauna-ink-muted"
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
                                                ? 'bg-sauna-control text-sauna-ink-muted cursor-not-allowed'
                                                : 'bg-sauna-green text-sauna-on-accent hover:bg-sauna-green-hover active:scale-95'}`}
                                        >
                                            <Plus className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-sauna-ink-secondary mb-1.5">Descripción del motivo</label>
                                <input
                                    type="text"
                                    className="w-full h-10 px-3 text-base text-sauna-ink bg-sauna-surface border border-sauna-border rounded-xl outline-none focus:border-sauna-green transition-colors placeholder:text-sauna-ink-muted"
                                    value={pendingIncidence.nombre}
                                    onChange={(e) => setPendingIncidence({ ...pendingIncidence, nombre: e.target.value })}
                                    placeholder="Ej: plato roto, llave extraviada…"
                                />
                            </div>

                            {itemsPerdidos.length > 0 && (
                                <div className="space-y-2 pt-1">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-sauna-danger">
                                            Faltantes confirmados
                                        </span>
                                        <span className="text-xs text-sauna-ink-muted">{itemsPerdidos.length} ítems</span>
                                    </div>
                                    {itemsPerdidos.map((item, idx) => (
                                        <div key={`lost-${idx}`} className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border border-sauna-danger/20 bg-sauna-danger-soft/50">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <Package className="w-4 h-4 text-sauna-danger shrink-0" />
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium text-sauna-ink truncate">{item.nombre}</p>
                                                    <p className="text-xs text-sauna-ink-muted">
                                                        Multa · {item.tipo === 'LLAVE' ? 'accesorio' : 'inventario'}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className="text-sm font-semibold text-sauna-ink tabular-nums">
                                                    S/ {item.total.toFixed(2)}
                                                </span>
                                                <button
                                                    onClick={() => setItemsPerdidos(prev => prev.filter((_, i) => i !== idx))}
                                                    title="Quitar"
                                                    className="w-7 h-7 rounded-control text-sauna-ink-muted hover:bg-sauna-danger-soft hover:text-sauna-danger flex items-center justify-center transition-colors"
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
                        <section className="bg-sauna-surface rounded-card border border-sauna-border overflow-hidden">
                            <div className="px-4 py-2.5 border-b border-sauna-border flex justify-between items-center">
                                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-sauna-ink-secondary">
                                    Detalle de consumos
                                </h3>
                                <span className="text-xs text-sauna-ink-muted tabular-nums">#{ingreso.id}</span>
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
                                        <div key={item.k} className="px-2 py-2 flex justify-between items-center gap-3 rounded-control hover:bg-sauna-control transition-colors">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <span className="w-6 h-6 rounded bg-sauna-control text-sauna-ink-secondary text-xs font-semibold tabular-nums flex items-center justify-center shrink-0">
                                                    {item.c}
                                                </span>
                                                <span className="text-sm text-sauna-ink-secondary truncate">{item.l}</span>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className="text-sm font-semibold text-sauna-ink tabular-nums">
                                                    S/ {(item.c * item.p).toFixed(2)}
                                                </span>
                                                <button
                                                    onClick={async () => {
                                                        const { ok } = await confirmar({
                                                            titulo: `Quitar ${item.c} × ${item.l}`,
                                                            descripcion: 'Se descuenta del acceso y el total baja.',
                                                            tono: 'peligro',
                                                            textoConfirmar: 'Quitar del acceso',
                                                        });
                                                        if (!ok) return;

                                                        quitarPersonasMutation.mutate({ columna: item.k, cantidad: item.c });
                                                    }}
                                                    disabled={quitarPersonasMutation.isPending}
                                                    aria-label={`Quitar ${item.l}`}
                                                    className="w-7 h-7 rounded-control text-sauna-ink-muted hover:bg-sauna-danger-soft hover:text-sauna-danger disabled:opacity-40 flex items-center justify-center transition-colors"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}

                                <div className="px-2 py-2 my-1 flex justify-between items-center rounded-control bg-sauna-control">
                                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-sauna-ink-secondary">Subtotal acceso</span>
                                    <span className="text-sm font-semibold text-sauna-ink tabular-nums">
                                        S/ {parseFloat(ingreso.subtotal_acceso).toFixed(2)}
                                    </span>
                                </div>

                                {consumos?.filter((c: any) => ['VENTA', 'ALQUILER', 'SERVICIO'].includes(c.tipo)).map((c: any) => (
                                    <div key={c.id} className="px-2 py-2 flex justify-between items-center gap-3 rounded-control hover:bg-sauna-control transition-colors">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <span className="text-sm font-semibold text-sauna-ink-secondary bg-sauna-control px-1.5 py-0.5 rounded tabular-nums shrink-0">
                                                x{c.cantidad}
                                            </span>
                                            <span className="text-sm text-sauna-ink-secondary truncate">{c.producto_nombre}</span>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <span className="text-sm font-semibold text-sauna-ink tabular-nums">
                                                S/ {(c.cantidad * c.precio_unitario).toFixed(2)}
                                            </span>
                                            <button
                                                onClick={async () => {
                                                    const { ok } = await confirmar({
                                                        titulo: `Quitar ${c.producto_nombre}`,
                                                        descripcion: 'Se descuenta de la cuenta y el stock vuelve a su sitio.',
                                                        tono: 'peligro',
                                                        textoConfirmar: 'Quitar consumo',
                                                    });
                                                    if (!ok) return;

                                                    deleteConsumoMutation.mutate(c.id);
                                                }}
                                                aria-label={`Eliminar ${c.producto_nombre}`}
                                                className="w-7 h-7 rounded-control text-sauna-ink-muted hover:bg-sauna-danger-soft hover:text-sauna-danger flex items-center justify-center transition-colors"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))}

                                {pagadoPreviamente > 0 && (
                                    <div className="px-2 py-2 mt-1 flex justify-between items-center rounded-control bg-sauna-green-soft border border-sauna-green/20">
                                        <span className="flex items-center gap-1.5 text-sm text-sauna-green">
                                            <CheckCircle className="w-3.5 h-3.5" /> Adelanto
                                        </span>
                                        <span className="text-sm font-semibold text-sauna-green tabular-nums">
                                            − S/ {pagadoPreviamente.toFixed(2)}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="px-4 py-3 border-t border-sauna-border bg-sauna-control flex justify-between items-baseline">
                                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-sauna-ink-secondary">Total calculado</span>
                                <span className="text-lg font-bold text-sauna-ink tabular-nums">S/ {totalPagar.toFixed(2)}</span>
                            </div>
                        </section>
                    </div>
                </div>

                {/* ------------------------------------------------------------------
                 * DERECHA · Terminal de caja
                 * ------------------------------------------------------------------ */}
                <div className="w-full md:w-[40%] bg-sauna-surface flex flex-col min-h-0 z-20 border-t md:border-t-0 md:border-l border-sauna-border">

                    <div className="flex-1 overflow-y-auto custom-scrollbar">

                        {/*
                         * El saldo va `sticky`: antes se perdía al hacer scroll para
                         * llegar a Yape o a los ajustes, justo cuando el cajero lo
                         * necesita para contar el vuelto.
                         */}
                        <div className="sticky top-0 z-10 bg-sauna-surface border-b border-sauna-border px-4 sm:px-6 pt-4 pb-4">
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-sauna-ink-secondary">
                                    <Wallet className="w-3.5 h-3.5" /> Terminal de caja
                                </h2>
                                <div className="flex gap-1.5">
                                    {parseVal(descuento) > 0 && (
                                        <span className="px-2 py-0.5 rounded-control bg-sauna-danger-soft border border-sauna-danger/20 text-sm font-medium text-sauna-danger tabular-nums">
                                            Desc. −S/ {parseVal(descuento).toFixed(2)}
                                        </span>
                                    )}
                                    {pagadoPreviamente > 0 && (
                                        <span className="px-2 py-0.5 rounded-control bg-sauna-green-soft border border-sauna-green/20 text-sm font-medium text-sauna-green tabular-nums">
                                            Abono S/ {pagadoPreviamente.toFixed(2)}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-1.5 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-sauna-ink-secondary">Total de la sesión</span>
                                    <span className="font-medium text-sauna-ink tabular-nums">S/ {totalConRecargos.toFixed(2)}</span>
                                </div>
                                {pagadoPreviamente > 0 && (
                                    <div className="flex justify-between">
                                        <span className="text-sauna-ink-secondary">Abono recibido</span>
                                        <span className="font-medium text-sauna-green tabular-nums">− S/ {pagadoPreviamente.toFixed(2)}</span>
                                    </div>
                                )}
                            </div>

                            <div className="mt-3 rounded-card border border-sauna-border bg-sauna-control py-3 text-center">
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sauna-ink-muted">
                                    Saldo neto a cobrar
                                </p>
                                <p className="text-3xl font-bold text-sauna-ink tabular-nums leading-tight mt-0.5">
                                    S/ {totalPagar.toFixed(2)}
                                </p>
                            </div>
                        </div>

                        <div className="px-4 sm:px-6 py-5">
                            {totalPagar > 0 ? (
                                <div className="space-y-4">

                                    {/* Efectivo */}
                                    <div className="rounded-card border border-sauna-border p-4 focus-within:border-sauna-green transition-colors">
                                        <div className="flex items-center gap-3 mb-3">
                                            <div className="w-10 h-10 rounded-xl bg-sauna-green-soft border border-sauna-green/20 flex items-center justify-center text-sauna-green shrink-0">
                                                <Wallet className="w-4 h-4" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <label className="block text-sm font-medium text-sauna-ink-secondary mb-0.5">Efectivo recibido</label>
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-base text-sauna-ink-muted">S/</span>
                                                    <input
                                                        type="text"
                                                        inputMode="decimal"
                                                        value={efectivo === '0' ? '' : efectivo}
                                                        onChange={e => {
                                                            const val = e.target.value;
                                                            if (/^[0-9.,]*$/.test(val)) setEfectivo(val);
                                                        }}
                                                        className="w-full bg-transparent text-xl font-bold text-sauna-ink tabular-nums outline-none placeholder:font-normal placeholder:text-sauna-ink-muted"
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
                                                    className="w-7 h-7 rounded-control bg-sauna-control hover:bg-sauna-danger-soft hover:text-sauna-danger text-sauna-ink-muted flex items-center justify-center transition-colors shrink-0"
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
                                                    className="flex-1 h-9 rounded-control border border-sauna-border bg-sauna-surface text-sm font-medium text-sauna-ink-secondary tabular-nums hover:border-sauna-green hover:text-sauna-green transition-colors"
                                                >
                                                    {opt}
                                                </button>
                                            ))}
                                            <button
                                                onClick={() => setEfectivo(Math.max(0, totalPagar - parseVal(yape.toString())).toString())}
                                                className="px-3 h-9 rounded-control bg-sauna-green hover:bg-sauna-green-hover text-sauna-on-accent text-sm font-medium transition-colors active:scale-95"
                                            >
                                                Exacto
                                            </button>
                                        </div>
                                    </div>

                                    {/* Yape / digital */}
                                    <div className="rounded-card border border-sauna-info/20 bg-sauna-info-soft/50 p-4 flex items-center justify-between gap-3 focus-within:border-sauna-info transition-colors">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-10 h-10 rounded-xl bg-sauna-surface border border-sauna-info/20 flex items-center justify-center text-sauna-info shrink-0">
                                                <Smartphone className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <label className="block text-sm font-medium text-sauna-info/70 mb-0.5">Yape / Plin / transf.</label>
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-base text-sauna-info">S/</span>
                                                    <input
                                                        type="text"
                                                        inputMode="decimal"
                                                        value={yape === '0' ? '' : yape}
                                                        onChange={e => {
                                                            const val = e.target.value;
                                                            if (/^[0-9.,]*$/.test(val)) setYape(val);
                                                        }}
                                                        className="w-28 bg-transparent text-xl font-bold text-sauna-info tabular-nums outline-none placeholder:font-normal placeholder:text-sauna-ink-muted"
                                                        placeholder="0.00"
                                                        onFocus={(e) => e.target.select()}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setYape(Math.max(0, totalPagar - parseVal(efectivo.toString())).toString())}
                                            title="Completar con el saldo restante"
                                            className="h-9 px-3.5 rounded-control bg-sauna-surface border border-sauna-info/20 text-sauna-info text-sm font-medium hover:bg-sauna-info hover:text-sauna-on-accent hover:border-sauna-info transition-colors active:scale-95 shrink-0"
                                        >
                                            Exacto
                                        </button>
                                    </div>

                                    {/* Ajustes */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-sm font-medium text-sauna-ink-secondary mb-1.5">Descuento</label>
                                            <div className="h-10 flex items-center px-3 rounded-xl border border-sauna-border focus-within:border-sauna-green transition-colors">
                                                <span className="text-base text-sauna-ink-muted mr-1.5">S/</span>
                                                <input
                                                    type="text"
                                                    inputMode="decimal"
                                                    value={descuento !== '0' ? descuento : ''}
                                                    onChange={e => {
                                                        const val = e.target.value;
                                                        if (/^[0-9.,]*$/.test(val)) setDescuento(val);
                                                    }}
                                                    className="w-full bg-transparent text-base font-semibold text-sauna-ink tabular-nums outline-none placeholder:font-normal placeholder:text-sauna-ink-muted"
                                                    placeholder="0.00"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-sauna-ink-secondary mb-1.5">Recargo / extra</label>
                                            <div className="h-10 flex items-center px-3 rounded-xl border border-sauna-border focus-within:border-sauna-danger transition-colors">
                                                <span className="text-base text-sauna-ink-muted mr-1.5">S/</span>
                                                <input
                                                    type="text"
                                                    inputMode="decimal"
                                                    value={penalidad !== '0' ? penalidad : ''}
                                                    onChange={e => {
                                                        const val = e.target.value;
                                                        if (/^[0-9.,]*$/.test(val)) setPenalidad(val);
                                                    }}
                                                    className="w-full bg-transparent text-base font-semibold text-sauna-danger tabular-nums outline-none placeholder:font-normal placeholder:text-sauna-ink-muted"
                                                    placeholder="0.00"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-12 text-center">
                                    <div className="w-16 h-16 rounded-card bg-sauna-green-soft border border-sauna-green/20 flex items-center justify-center text-sauna-green mb-4">
                                        <CheckCircle className="w-8 h-8" />
                                    </div>
                                    <h3 className="text-base font-bold text-sauna-ink mb-1">Cuenta saldada</h3>
                                    <p className="text-sm text-sauna-ink-secondary max-w-[220px]">
                                        {hasPendingItems
                                            ? 'Falta completar la recepción de activos.'
                                            : 'Todos los saldos y activos están cubiertos.'}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Pie: faltante o vuelto, y la acción */}
                    <div className="px-4 sm:px-6 py-4 bg-sauna-surface border-t border-sauna-border flex flex-col gap-3">
                        <div className="flex items-baseline justify-between">
                            {faltante > 0 ? (
                                <>
                                    <span className="text-sm font-semibold uppercase tracking-[0.14em] text-sauna-ink-muted">Falta</span>
                                    <span className="text-lg font-bold text-sauna-danger tabular-nums">S/ {faltante.toFixed(2)}</span>
                                </>
                            ) : (
                                <>
                                    <span className="text-sm font-semibold uppercase tracking-[0.14em] text-sauna-ink-muted">Vuelto</span>
                                    <span className="text-lg font-bold text-sauna-green tabular-nums">
                                        S/ {Math.abs(totalPagar - totalInput).toFixed(2)}
                                    </span>
                                </>
                            )}
                        </div>

                        {/*
                            Comprobante electrónico. Solo aparece si el módulo
                            está activo en el servidor; ver la consulta
                            `facturacion-estado` arriba.

                            El aviso en ámbar al apagarlo NO es decoración: un
                            cobro sin comprobante queda fuera del registro
                            fiscal, y esa consecuencia tiene que estar delante
                            del cajero en el momento de decidir, no escondida en
                            un manual.
                        */}
                        {facturacion?.habilitada && (
                            <div className={`rounded-xl border px-3 py-2.5 transition-colors ${emitirBoleta ? 'border-sauna-border' : 'border-sauna-warning bg-sauna-warning-soft/60'}`}>
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <Receipt className={`w-4 h-4 shrink-0 ${emitirBoleta ? 'text-sauna-info' : 'text-sauna-ink-muted'}`} />
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-sauna-ink leading-tight">
                                                Boleta electrónica
                                            </p>
                                            <p className="text-xs text-sauna-ink-secondary leading-tight">
                                                {emitirBoleta ? `Serie ${facturacion.serie}` : 'No se emitirá'}
                                            </p>
                                        </div>
                                    </div>

                                    {/*
                                        El interruptor lleva su estado ESCRITO al
                                        lado. En una caja, un cajero con prisa no
                                        se para a interpretar la posición de una
                                        bolita: «SÍ» y «NO» se leen de un vistazo
                                        y no dependen del color, que es además lo
                                        que pide el documento de estados.
                                    */}
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={emitirBoleta}
                                        aria-label="Emitir boleta electrónica"
                                        onClick={() => setEmitirBoleta(v => !v)}
                                        className="flex items-center gap-2 shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-sauna-info focus-visible:ring-offset-2"
                                    >
                                        <span className={`text-sm font-bold tabular-nums ${emitirBoleta ? 'text-sauna-info' : 'text-sauna-warning'}`}>
                                            {emitirBoleta ? 'SÍ' : 'NO'}
                                        </span>
                                        <span
                                            className={`relative block w-11 h-6 rounded-full transition-colors ${emitirBoleta ? 'bg-sauna-info' : 'bg-sauna-border-strong'}`}
                                        >
                                            {/*
                                                `left-0.5` explícito, no solo el
                                                `translate`: un `<button>` centra
                                                su contenido por defecto, así que
                                                sin anclaje la bolita partía del
                                                centro y el recorrido salía
                                                descuadrado.

                                                w-11 (44) − w-5 (20) − 2 de margen
                                                a cada lado = 20 de recorrido.
                                            */}
                                            <span
                                                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-sauna-surface shadow-sm transition-transform duration-200 ${emitirBoleta ? 'translate-x-5' : 'translate-x-0'}`}
                                            />
                                        </span>
                                    </button>
                                </div>

                                {!emitirBoleta && (
                                    <p className="flex gap-1.5 mt-2 pt-2 border-t border-sauna-border text-sm text-sauna-warning leading-snug">
                                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" />
                                        <span>Este cobro quedará <strong>sin comprobante ante SUNAT</strong>. Queda registrado como omitido y un administrador puede emitirlo después.</span>
                                    </p>
                                )}
                            </div>
                        )}

                        <button
                            onClick={handleCheckout}
                            disabled={checkoutMutation.isPending || bloqueadoPorPendientes}
                            className={`w-full h-12 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-[color,background-color,border-color,transform] active:scale-[0.98] ${faltante > 0.01
 ? 'bg-sauna-control text-sauna-ink-muted cursor-not-allowed'
 : bloqueadoPorPendientes
 ? 'bg-sauna-warning-soft text-sauna-warning border border-sauna-warning/20 cursor-not-allowed'
 : 'bg-sauna-gold text-sauna-gold-on border border-sauna-gold-ink hover:bg-sauna-gold-hover shadow-lg'}`}
                        >
                            {checkoutMutation.isPending ? (
                                <span className="w-5 h-5 border-2 border-sauna-on-accent/30 border-t-sauna-on-accent rounded-full animate-spin" />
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
