import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
    Ticket,
    Users,
    Key,
    ShoppingBag,
    Search,
    X,
    Minus,
    Plus,
    CheckCircle2,
    AlertTriangle,
    Calendar,
    Wallet,
    ArrowRight,
    User,
    Receipt,
} from 'lucide-react';
import { Button, Input, Spinner, Badge } from '../../components/ui';
import api from '../../api/axios.config';
import { useAuthStore } from '../../store/useAuthStore';
import toast from 'react-hot-toast';

/** Convierte la categoría de una tarifa en el nombre de columna `cantidad_*`. */
const tarifaToKey = (categoria: string): string => {
    const cat = categoria.toUpperCase().trim();
    if (cat.includes('ADULTO') && !cat.includes('MAYOR')) return 'cantidad_adultos';
    if (cat.includes('NI') && !cat.includes('NIVEL')) return 'cantidad_ninos';
    if (cat.includes('ADOLESC')) return 'cantidad_adolescentes';
    if (cat.includes('MAYOR')) return 'cantidad_adultos_mayores';
    if (cat.includes('ACADEMIA')) return 'cantidad_academia';
    return 'cantidad_' + categoria.toLowerCase().trim().replace(/[^a-z0-9_]+/g, '_');
};

type ItemCarrito = { producto_id: number; cantidad: number; nombre: string; precio: number };

/*
 * Solo efectivo y Yape.
 *
 * Plin, transferencia y tarjeta se retiraron por decision del responsable
 * (ficha 01: «No mostrar Plin, transferencia ni tarjeta»). No era solo ruido en
 * la pantalla: el servidor calculaba `metodo_pago = 'PLIN'` sobre una columna
 * `enum('EFECTIVO','YAPE','MIXTO')` y, con MySQL fuera de modo estricto, eso se
 * guardaba como cadena vacia. Ver [D-12] en `IngresosController`.
 *
 * El servidor los rechaza ahora con 422, asi que quitarlos de aqui es no
 * ofrecer algo que va a fallar, no la proteccion.
 */
type MetodoPago = 'monto_efectivo' | 'monto_yape';

const METODOS: { campo: MetodoPago; label: string }[] = [
    { campo: 'monto_efectivo', label: 'Efectivo' },
    { campo: 'monto_yape', label: 'Yape' },
];

const precioDe = (p: any): number =>
    parseFloat(p.tipo === 'ALQUILER' ? p.precio_alquiler : p.precio_venta) || 0;

/*
 * Favoritos del mostrador. No hay endpoint que devuelva "lo más vendido del
 * turno" con el id del producto (`/reportes/productos-vendidos` solo trae el
 * nombre y filtra por boleta emitida), así que la frecuencia se acumula en el
 * navegador de cada caja. Se autoajusta con el uso y no cuesta una llamada más.
 */
const FAVORITOS_KEY = 'ingreso.favoritos.v1';

const leerFrecuencias = (): Record<string, number> => {
    try {
        return JSON.parse(localStorage.getItem(FAVORITOS_KEY) || '{}');
    } catch {
        return {};
    }
};

const registrarUso = (ids: number[]) => {
    try {
        const freq = leerFrecuencias();
        ids.forEach(id => { freq[id] = (freq[id] || 0) + 1; });
        localStorage.setItem(FAVORITOS_KEY, JSON.stringify(freq));
    } catch {
        /* modo privado o storage lleno: los favoritos son un extra, no rompen nada */
    }
};

/*
 * Escala tipográfica de la pantalla. El diseño anterior mezclaba cinco tamaños
 * y `font-black` en casi todo, así que nada destacaba sobre lo demás. Aquí solo
 * un dato manda en cada bloque: el resto baja de peso a propósito.
 */

/** Superficie de sección con bordes suaves, sombra sutil y animación. */
function Panel({ className = '', style, children }: { className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
    return (
        <section
            style={style}
            className={`animar-subir rounded-card bg-sauna-surface border border-sauna-border shadow-[var(--sauna-sombra-menu)] transition-all duration-200 ease-out hover:border-sauna-border-strong ${className}`}
        >
            {children}
        </section>
    );
}

/** Cabecera de sección: número, título y pista de teclado alineados. */
function Encabezado({
    paso, titulo, icono, pista, acento = false,
}: {
    paso: number; titulo: string; icono?: React.ReactNode; pista?: React.ReactNode; acento?: boolean;
}) {
    return (
        <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-sauna-ink">
                <span
                    className={`flex size-6 items-center justify-center rounded-lg text-sm font-bold transition-transform duration-200 group-hover:scale-105 ${acento ? 'bg-sauna-green text-sauna-on-accent' : 'bg-sauna-accent-soft text-sauna-accent'}`}
                >
                    {paso}
                </span>
                {icono}
                {titulo}
            </h2>
            {pista && <span className="text-sm text-sauna-ink-secondary max-sm:hidden">{pista}</span>}
        </div>
    );
}

/**
 * Contador -/+ de una categoría de tarifa con animación y elevación hover.
 */
function ContadorTarifa({
    indice, categoria, precio, valor, onCambiar,
}: {
    indice: number; categoria: string; precio: number; valor: number;
    onCambiar: (delta: number) => void;
}) {
    const activo = valor > 0;
    return (
        <div
            onClick={() => onCambiar(1)}
            style={{ animationDelay: `${indice * 50}ms` }}
            className={`animar-subir group relative cursor-pointer select-none rounded-card border transition-all duration-200 ease-out active:scale-[0.98] hover:-translate-y-1 hover:shadow-md ${activo
                ? 'border-sauna-green bg-sauna-green/10 shadow-xs ring-1 ring-sauna-green/25'
                : 'border-sauna-border bg-sauna-surface hover:border-sauna-green/40'}`}
        >
            <div className="px-3 pt-3 pb-1 text-center">
                <div className="flex items-center justify-center gap-1.5 min-w-0">
                    <span className="text-sm font-bold text-sauna-ink-secondary bg-sauna-control rounded-md px-1.5 py-0.5 shrink-0 transition-transform duration-200 group-hover:scale-105">
                        {indice + 1}
                    </span>
                    <span className="text-sm font-bold text-sauna-ink uppercase tracking-wide truncate">
                        {categoria}
                    </span>
                </div>
                <p className="text-sm font-semibold text-sauna-ink-secondary mt-1 tabular-nums">S/ {precio.toFixed(2)}</p>
            </div>
            <div className="flex items-center justify-between px-2.5 pb-2.5 pt-1">
                <button
                    type="button"
                    aria-label={`Quitar ${categoria}`}
                    onClick={e => { e.stopPropagation(); onCambiar(-1); }}
                    className="relative flex size-8 items-center justify-center rounded-lg bg-sauna-control text-sauna-ink-secondary hover:bg-sauna-border active:scale-90 transition-transform"
                >
                    <Minus className="w-4 h-4" />
                </button>
                <span className={`text-xl font-black tabular-nums transition-colors ${activo ? 'text-sauna-green scale-110' : 'text-sauna-ink-muted'}`}>
                    {valor}
                </span>
                <button
                    type="button"
                    aria-label={`Agregar ${categoria}`}
                    onClick={e => { e.stopPropagation(); onCambiar(1); }}
                    className="relative flex size-8 items-center justify-center rounded-lg bg-sauna-accent-soft text-sauna-accent hover:bg-sauna-accent hover:text-sauna-on-accent active:scale-90 transition-all shadow-xs"
                >
                    <Plus className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}

export default function NewIngresoPage() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [searchParams] = useSearchParams();
    const reservaId = searchParams.get('reserva_id');
    const user = useAuthStore(state => state.user);

    // --- Cliente -------------------------------------------------------------
    const [dni, setDni] = useState('');
    const [nombre, setNombre] = useState('');
    const [clienteId, setClienteId] = useState<number | null>(null);
    const [dniEstado, setDniEstado] = useState<'vacio' | 'buscando' | 'ok' | 'sin_datos'>('vacio');
    const [cuentaPrevia, setCuentaPrevia] = useState<any | null>(null);

    // --- Aforo, llaves y carrito ---------------------------------------------
    const [cantidades, setCantidades] = useState<Record<string, number>>({});
    const [llaves, setLlaves] = useState(1);
    const [consumos, setConsumos] = useState<ItemCarrito[]>([]);

    // --- Adelanto opcional ---------------------------------------------------
    const [adelantoAbierto, setAdelantoAbierto] = useState(false);
    const [metodo, setMetodo] = useState<MetodoPago>('monto_efectivo');
    const [montoAdelanto, setMontoAdelanto] = useState('');

    // --- Buscador de productos ----------------------------------------------
    const [busqueda, setBusqueda] = useState('');
    const [resaltado, setResaltado] = useState(0);

    const [enviando, setEnviando] = useState(false);
    const [reserva, setReserva] = useState<any | null>(null);

    const dniRef = useRef<HTMLInputElement>(null);
    const nombreRef = useRef<HTMLInputElement>(null);
    const personasRef = useRef<HTMLDivElement>(null);
    const busquedaRef = useRef<HTMLInputElement>(null);
    const llavesRef = useRef<HTMLInputElement>(null);
    /* Descarta respuestas de un DNI que el cajero ya reescribió. */
    const dniToken = useRef(0);

    const { data: tarifas } = useQuery({
        queryKey: ['tarifas'],
        queryFn: async () => {
            const res = await api.get('/tarifas');
            return (res.data.data || []).filter((t: any) => t.activo);
        },
    });

    const { data: productos } = useQuery({
        queryKey: ['productos'],
        queryFn: async () => {
            const res = await api.get('/productos');
            return res.data.data || [];
        },
    });

    /*
     * Todas las tarifas arrancan en 0: la pantalla no elige por el cajero.
     * Antes se marcaba un adulto de salida «porque es el caso más frecuente», y
     * lo que producía era cuentas con un adulto de más cuando el ingreso no lo
     * llevaba —nadie resta lo que no recuerda haber puesto—.
     *
     * El objeto se sigue creando con todas las claves para que el POST viaje con
     * los `cantidad_*` completos, que es lo que el backend espera.
     */
    useEffect(() => {
        if (!tarifas?.length) return;
        setCantidades(prev => {
            if (Object.keys(prev).length) return prev;
            const init: Record<string, number> = {};
            tarifas.forEach((t: any) => { init[tarifaToKey(t.categoria)] = 0; });
            return init;
        });
    }, [tarifas]);

    // Reserva vinculada: hasta ahora este panel nunca se llegaba a pintar porque
    // nadie pedía los datos, aunque el `reserva_id` sí viajaba en el POST.
    useEffect(() => {
        if (!reservaId) return;
        api.get(`/reservas/detalle?id=${reservaId}`)
            .then(res => {
                const r = res.data.data;
                setReserva(r);
                if (r.cliente_id) setClienteId(r.cliente_id);
                if (r.cliente_nombre) setNombre(r.cliente_nombre);
                if (r.cliente_dni) setDni(r.cliente_dni);
                setDniEstado('ok');
            })
            .catch(() => toast.error('No pude cargar la reserva vinculada'));
    }, [reservaId]);

    const enfocarPersonas = useCallback(() => {
        dniRef.current?.blur();
        personasRef.current?.focus();
    }, []);

    const enfocarNombre = useCallback(() => {
        nombreRef.current?.focus();
        nombreRef.current?.select();
    }, []);

    const verificarCuentaAbierta = useCallback(async (id: number) => {
        try {
            const { data } = await api.get(`/ingresos/check-status?cliente_id=${id}`);
            setCuentaPrevia(data.data?.has_active ? data.data.ingreso : null);
        } catch {
            /* Si falla, el backend vuelve a validar al registrar. */
        }
    }, []);

    /**
     * Resuelve el DNI SIN bloquear al cajero: el foco ya saltó a personas antes
     * de que esto arranque.
     *
     * La base local va primero a propósito. Factiliza se cobra por consulta, así
     * que a un cliente que ya está registrado no se le vuelve a preguntar.
     */
    const resolverDni = useCallback(async (valor: string) => {
        const token = ++dniToken.current;
        setDniEstado('buscando');
        setCuentaPrevia(null);

        try {
            const local = await api.get(`/clientes/search?q=${valor}`);
            if (token !== dniToken.current) return;

            const exacto = (local.data.data || []).find((c: any) => c.dni === valor);
            if (exacto) {
                setClienteId(exacto.id);
                setNombre(exacto.nombre_completo || '');
                setDniEstado('ok');

                if (exacto.es_academia) {
                    setCantidades(prev => ({ ...prev, cantidad_adultos: 0, cantidad_academia: 1 }));
                    toast.success('Cliente de academia: tarifa ajustada');
                }
                verificarCuentaAbierta(exacto.id);
                return;
            }

            const reniec = await api.get(`/clientes/consultar-dni?dni=${valor}`);
            if (token !== dniToken.current) return;

            const encontrado = reniec.data.data?.nombre_completo || '';
            setClienteId(null);
            setNombre(encontrado);
            setDniEstado(encontrado ? 'ok' : 'sin_datos');
            if (!encontrado) enfocarNombre();
        } catch {
            if (token !== dniToken.current) return;
            // El cliente no está ni en la base ni en RENIEC: se escribe a mano.
            setClienteId(null);
            setDniEstado('sin_datos');
            enfocarNombre();
        }
    }, [verificarCuentaAbierta, enfocarNombre]);

    const onDniChange = (valor: string) => {
        const limpio = valor.replace(/\D/g, '').slice(0, 8);
        setDni(limpio);

        if (limpio.length < 8) {
            dniToken.current++;   // cancela cualquier consulta en vuelo
            setClienteId(null);
            setNombre('');
            setCuentaPrevia(null);
            setDniEstado(limpio.length ? 'vacio' : 'vacio');
            return;
        }

        enfocarPersonas();
        resolverDni(limpio);
    };

    const cambiarCantidad = useCallback((key: string, delta: number) => {
        setCantidades(prev => ({ ...prev, [key]: Math.max(0, (prev[key] || 0) + delta) }));
    }, []);

    // --- Carrito -------------------------------------------------------------
    const agregarProducto = useCallback((p: any) => {
        setConsumos(prev => {
            const yaEsta = prev.find(c => c.producto_id === p.id);
            if (yaEsta) {
                return prev.map(c => c.producto_id === p.id ? { ...c, cantidad: c.cantidad + 1 } : c);
            }
            return [...prev, { producto_id: p.id, cantidad: 1, nombre: p.nombre, precio: precioDe(p) }];
        });
        setBusqueda('');
        setResaltado(0);
    }, []);

    const cambiarCantidadItem = (id: number, delta: number) => {
        setConsumos(prev => prev
            .map(c => c.producto_id === id ? { ...c, cantidad: c.cantidad + delta } : c)
            .filter(c => c.cantidad > 0));
    };

    const quitarProducto = (id: number) =>
        setConsumos(prev => prev.filter(c => c.producto_id !== id));

    const coincidencias = useMemo(() => {
        if (busqueda.trim().length < 2 || !productos) return [];
        const q = busqueda.toLowerCase();
        return productos.filter((p: any) => p.nombre?.toLowerCase().includes(q)).slice(0, 6);
    }, [busqueda, productos]);

    const favoritos = useMemo(() => {
        if (!productos?.length) return [];
        const freq = leerFrecuencias();
        const conUso = productos
            .filter((p: any) => freq[p.id])
            .sort((a: any, b: any) => freq[b.id] - freq[a.id]);
        // Sin historial todavía: se muestran productos de venta para que el
        // primer turno también tenga atajos.
        const relleno = productos.filter((p: any) => p.tipo === 'VENTA' && !freq[p.id]);
        return [...conUso, ...relleno].slice(0, 6);
    }, [productos]);

    // --- Totales -------------------------------------------------------------
    const totalPersonas = useMemo(() => (tarifas || []).reduce((sum: number, t: any) => {
        const qty = cantidades[tarifaToKey(t.categoria)] || 0;
        return sum + qty * (parseFloat(t.precio) || 0);
    }, 0), [tarifas, cantidades]);

    const totalConsumos = useMemo(
        () => consumos.reduce((sum, c) => sum + c.precio * c.cantidad, 0),
        [consumos]
    );

    /*
     * Es exactamente el `$totalGeneral` del backend (`subtotal_acceso +
     * subtotal_consumos`). La reserva NO se suma: el servicio se inserta como
     * consumo DESPUÉS de calcular este total, así que meterla aquí mostraría un
     * importe que el cobro no va a respetar.
     */
    const totalCuenta = totalPersonas + totalConsumos;

    const totalPax = useMemo(
        () => Object.values(cantidades).reduce((a, b) => a + b, 0),
        [cantidades]
    );

    const adelanto = Math.min(parseFloat(montoAdelanto) || 0, totalCuenta);
    const saldo = Math.max(0, totalCuenta - adelanto);
    const pagaAhora = adelantoAbierto && adelanto > 0;

    // --- Registro ------------------------------------------------------------
    const registrar = useCallback(async () => {
        if (enviando) return;

        if (totalPax === 0 && consumos.length === 0) {
            toast.error('Agrega al menos una persona o un consumo');
            personasRef.current?.focus();
            return;
        }

        setEnviando(true);
        try {
            const payload: Record<string, any> = {
                ...cantidades,
                cliente_id: clienteId,
                cliente_nombre: clienteId ? nombre : nombre.trim(),
                cliente_dni: clienteId ? null : (dni.length === 8 ? dni : null),
                reserva_id: reservaId ? parseInt(reservaId, 10) : null,
                llaves_entregadas: llaves,
                consumos: consumos.map(c => ({ producto_id: c.producto_id, cantidad: c.cantidad })),
                pago_anticipado: pagaAhora,
                usuario_id: user?.id,
            };

            // Los cinco campos deben viajar siempre: el backend los lee todos
            // para repartir el cobro entre efectivo y digital.
            METODOS.forEach(m => { payload[m.campo] = 0; });
            if (pagaAhora) payload[metodo] = adelanto;

            const { data } = await api.post('/ingresos', payload);

            /*
             * La cuenta recién abierta tiene que estar en la lista ANTES de
             * navegar. `staleTime` global son 30 s, así que al volver a
             * `/ingresos` React Query sirve la copia en caché —la de antes de
             * abrir el formulario, sin esta cuenta— y la tarjeta no aparecía
             * hasta que saltaba el `refetchInterval` de 15 s de la lista.
             *
             * El resto de mutaciones que tocan cuentas activas (checkout,
             * consumos, anulación) ya invalidaban `activos`; esta, la que las
             * crea, era la única que no.
             *
             * Si hubo adelanto el dinero entra en la caja del turno, así que
             * `caja-sesion` y `caja-movimientos` —que no llevan intervalo—
             * también quedan caducadas.
             */
            queryClient.invalidateQueries({ queryKey: ['activos'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
            if (pagaAhora) {
                queryClient.invalidateQueries({ queryKey: ['caja-sesion'] });
                queryClient.invalidateQueries({ queryKey: ['caja-movimientos'] });
            }

            registrarUso(consumos.map(c => c.producto_id));

            const codigo = data.data?.codigo || '';
            toast.success(
                pagaAhora
                    ? `Cuenta ${codigo} abierta · adelanto S/ ${adelanto.toFixed(2)}`
                    : `Cuenta ${codigo} abierta · se cobra al salir`
            );
            navigate('/ingresos');
        } catch (e: any) {
            toast.error(
                e.response?.data?.error?.message
                || e.response?.data?.message
                || 'No se pudo abrir la cuenta'
            );
            setEnviando(false);
        }
    }, [
        enviando, totalPax, consumos, cantidades, clienteId, nombre, dni, reservaId,
        llaves, pagaAhora, metodo, adelanto, user, navigate, queryClient,
    ]);

    // --- Teclado -------------------------------------------------------------
    /*
     * Se usa `e.code` y no `e.key`: en un teclado latino Shift+1 produce '!', así
     * que `key` no sirve para detectar "restar". `code` es independiente de la
     * distribución y cubre también el pad numérico.
     *
     * F5 quedó fuera a propósito aunque estaba en el boceto: recargar la página
     * es un reflejo demasiado arraigado como para robarle la tecla al navegador.
     *
     * **Estos atajos están escritos también en
     * `components/ayuda/contenidoAyuda.ts`**, que es de donde los lee el panel de
     * ayuda. Si tocas uno aquí, tócalo allí: una ayuda que miente hace que se
     * deje de confiar en el resto.
     */
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const el = document.activeElement as HTMLElement | null;
            const enInput = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');

            if (e.key === 'F2') { e.preventDefault(); busquedaRef.current?.focus(); return; }
            if (e.key === 'F3') { e.preventDefault(); dniRef.current?.focus(); dniRef.current?.select(); return; }
            if (e.key === 'F4') { e.preventDefault(); llavesRef.current?.focus(); llavesRef.current?.select(); return; }
            if (e.key === 'F8') {
                e.preventDefault();
                setAdelantoAbierto(v => {
                    if (!v && !montoAdelanto) setMontoAdelanto(totalCuenta.toFixed(2));
                    return !v;
                });
                return;
            }
            if (e.key === 'Escape' && adelantoAbierto) { setAdelantoAbierto(false); return; }

            if (enInput) return;

            if (e.key === 'Enter') { e.preventDefault(); registrar(); return; }

            const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
            if (m && tarifas?.length) {
                const idx = parseInt(m[1], 10) - 1;
                if (idx < tarifas.length) {
                    e.preventDefault();
                    cambiarCantidad(tarifaToKey(tarifas[idx].categoria), e.shiftKey ? -1 : 1);
                }
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [adelantoAbierto, montoAdelanto, totalCuenta, registrar, tarifas, cambiarCantidad]);

    const onBusquedaKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!coincidencias.length) {
            if (e.key === 'Enter') { e.preventDefault(); registrar(); }
            return;
        }
        if (e.key === 'ArrowDown') { e.preventDefault(); setResaltado(i => (i + 1) % coincidencias.length); }
        if (e.key === 'ArrowUp') { e.preventDefault(); setResaltado(i => (i - 1 + coincidencias.length) % coincidencias.length); }
        if (e.key === 'Enter') { e.preventDefault(); agregarProducto(coincidencias[resaltado]); }
        if (e.key === 'Escape') { setBusqueda(''); }
    };

    return (
        /*
         * `pb-6` y no `pb-40`: la barra de acción ya no es `fixed`, así que no
         * hay que reservarle un hueco muerto al final de la página.
         */
        <div className="mx-auto max-w-[1440px] space-y-5 pb-6">

            {/* Encabezado */}
            <div className="flex items-center gap-3 border-b border-sauna-border pb-4">
                <span className="rounded-lg p-2 bg-sauna-accent-soft text-sauna-accent">
                    <Ticket className="size-5 shrink-0" />
                </span>
                <div className="flex-1 min-w-0">
                    <h1 className="text-xl font-bold text-sauna-ink">Nuevo ingreso</h1>
                    <p className="text-sm text-sauna-ink-secondary">
                        La cuenta queda abierta y se cobra al salir
                    </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => navigate('/ingresos')}>Cancelar</Button>
            </div>

            {reserva && (
                <div className="rounded-card border border-sauna-warning/20 bg-sauna-warning-soft/80 px-4 py-3 flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-sauna-warning shrink-0" />
                    <div className="flex-1 min-w-0 text-base text-sauna-warning">
                        <span className="font-semibold text-sauna-warning">{reserva.recurso_nombre}</span>
                        <span> · {String(reserva.hora_inicio || '').substring(0, 5)}</span>
                        {parseFloat(reserva.adelanto) > 0 && (
                            <span> · adelanto de reserva S/ {parseFloat(reserva.adelanto).toFixed(2)}</span>
                        )}
                    </div>
                    <Badge variant="warning">Reserva vinculada</Badge>
                </div>
            )}

            {/* 1 · Cliente */}
            <Panel className="p-4 sm:p-5 space-y-3">
                <Encabezado
                    paso={1}
                    titulo="Cliente"
                    pista="Todo opcional · F3 vuelve al DNI"
                />

                <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-3">
                    <input
                        ref={dniRef}
                        autoFocus
                        inputMode="numeric"
                        placeholder="DNI · 8 dígitos"
                        value={dni}
                        onChange={e => onDniChange(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (dni.length === 0) enfocarNombre(); else enfocarPersonas(); } }}
                        className="h-12 w-full rounded-control border border-sauna-border bg-sauna-control px-4 text-center text-lg font-semibold tracking-[0.22em] text-sauna-ink tabular-nums outline-none placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-sauna-ink-secondary focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/15 sm:h-10"
                    />

                    {/*
                     * El nombre se escribe SIEMPRE, no solo cuando la consulta falla.
                     * Factiliza no devuelve menores de edad, y un niño sin DNI no tiene
                     * forma de llegar al estado `sin_datos`: sin este campo su cuenta se
                     * abría sin nombre.
                     */}
                    <div className={`flex h-12 items-center gap-2.5 rounded-control border px-3.5 focus-within:border-sauna-green focus-within:ring-2 focus-within:ring-sauna-green/15 sm:h-10 ${dniEstado === 'ok' ? 'border-sauna-green/20 bg-sauna-green-soft/60'
                        : dniEstado === 'sin_datos' ? 'border-sauna-warning/20 bg-sauna-warning-soft/60'
                            : 'border-sauna-border bg-sauna-surface'}`}>
                        {dniEstado === 'buscando'
                            ? <Spinner size="sm" />
                            : dniEstado === 'ok'
                                ? <CheckCircle2 className="w-4 h-4 text-sauna-green shrink-0" />
                                : dniEstado === 'sin_datos'
                                    ? <AlertTriangle className="w-4 h-4 text-sauna-warning shrink-0" />
                                    : <User className="w-4 h-4 text-sauna-ink-muted shrink-0" />}

                        <input
                            ref={nombreRef}
                            value={nombre}
                            onChange={e => setNombre(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); enfocarPersonas(); } }}
                            placeholder={
                                dniEstado === 'buscando' ? 'Consultando…'
                                    : dniEstado === 'sin_datos' ? 'Sin datos en RENIEC: escribe el nombre'
                                        : 'Nombre del cliente'
                            }
                            className="flex-1 min-w-0 bg-transparent outline-none text-sm font-semibold text-sauna-ink placeholder:font-normal placeholder:text-sauna-ink-secondary"
                        />

                        {dniEstado === 'ok' && (
                            clienteId
                                ? <Badge variant="success" className="shrink-0">Ya registrado</Badge>
                                : <Badge variant="info" className="shrink-0">RENIEC</Badge>
                        )}
                    </div>
                </div>

                {cuentaPrevia && (
                    <div className="rounded-xl border border-sauna-warning bg-sauna-warning-soft px-3 py-2.5 flex flex-wrap items-center gap-3">
                        <AlertTriangle className="w-4 h-4 text-sauna-warning shrink-0" />
                        <span className="text-base font-medium text-sauna-warning flex-1 min-w-0">
                            {nombre || 'Este cliente'} ya tiene la cuenta {cuentaPrevia.codigo} abierta
                        </span>
                        <Button size="sm" variant="secondary" onClick={() => navigate('/ingresos')}>
                            Ir a esa cuenta
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setCuentaPrevia(null)}>
                            Abrir otra igual
                        </Button>
                    </div>
                )}
            </Panel>

            {/* 2 · Personas */}
            <Panel className="p-4 sm:p-5 space-y-3">
                <Encabezado
                    paso={2}
                    titulo="Personas"
                    icono={<Users className="w-3.5 h-3.5" />}
                    pista={`teclas 1-${tarifas?.length || 5} suman · Shift resta`}
                />

                <div
                    ref={personasRef}
                    tabIndex={-1}
                    className="grid grid-cols-2 gap-2.5 rounded-control outline-none focus:ring-2 focus:ring-sauna-green/20 sm:grid-cols-3 lg:grid-cols-5"
                >
                    {(tarifas || []).map((t: any, i: number) => {
                        const key = tarifaToKey(t.categoria);
                        return (
                            <ContadorTarifa
                                key={t.id}
                                indice={i}
                                categoria={t.categoria}
                                precio={parseFloat(t.precio) || 0}
                                valor={cantidades[key] || 0}
                                onCambiar={delta => cambiarCantidad(key, delta)}
                            />
                        );
                    })}
                </div>
            </Panel>

            {/* 3 · Consumos + 4 · La cuenta */}
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-start">

                <Panel className="p-4 sm:p-5 space-y-3">
                    <Encabezado
                        paso={3}
                        titulo="Consumos"
                        icono={<ShoppingBag className="w-3.5 h-3.5" />}
                        pista="Opcional · también se agregan después · F2"
                    />

                    <div className="relative">
                        <Input
                            ref={busquedaRef}
                            placeholder="Buscar producto…"
                            value={busqueda}
                            onChange={e => { setBusqueda(e.target.value); setResaltado(0); }}
                            onKeyDown={onBusquedaKeyDown}
                            icon={<Search className="w-4 h-4" />}
                        />
                        {coincidencias.length > 0 && (
                            <div className="absolute z-40 mt-1 w-full overflow-hidden rounded-card bg-sauna-elevated sombra-menu ring-1 ring-sauna-border/70">
                                {coincidencias.map((p: any, i: number) => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onMouseEnter={() => setResaltado(i)}
                                        onClick={() => agregarProducto(p)}
                                        className={`w-full text-left px-4 py-2.5 flex justify-between items-center gap-3 border-b border-sauna-border last:border-0 ${i === resaltado ? 'bg-sauna-green-soft' : 'hover:bg-sauna-control'}`}
                                    >
                                        <span className="text-base font-medium text-sauna-ink truncate">{p.nombre}</span>
                                        <span className="text-sm text-sauna-ink-secondary uppercase shrink-0">
                                            {p.tipo} · stock {p.stock ?? '∞'}
                                        </span>
                                        <span className="text-base font-semibold text-sauna-accent tabular-nums shrink-0">
                                            S/ {precioDe(p).toFixed(2)}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {consumos.length > 0 && (
                        <div className="overflow-hidden rounded-control divide-y divide-sauna-border ring-1 ring-sauna-border/70">
                            {consumos.map(c => (
                                <div key={c.producto_id} className="flex items-center gap-3 px-3 py-2">
                                    <span className="flex-1 min-w-0 text-base font-medium text-sauna-ink truncate">{c.nombre}</span>
                                    <span className="text-base font-semibold text-sauna-ink tabular-nums w-20 text-right">
                                        S/ {(c.precio * c.cantidad).toFixed(2)}
                                    </span>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            aria-label={`Quitar uno de ${c.nombre}`}
                                            onClick={() => cambiarCantidadItem(c.producto_id, -1)}
                                            className="w-7 h-7 rounded-control bg-sauna-control hover:bg-sauna-border text-sauna-ink-secondary flex items-center justify-center"
                                        >
                                            <Minus className="w-3.5 h-3.5" />
                                        </button>
                                        <span className="w-6 text-center text-base font-semibold tabular-nums">{c.cantidad}</span>
                                        <button
                                            type="button"
                                            aria-label={`Agregar uno de ${c.nombre}`}
                                            onClick={() => cambiarCantidadItem(c.producto_id, 1)}
                                            className="w-7 h-7 rounded-control bg-sauna-accent-soft hover:bg-sauna-accent-hover hover:text-sauna-on-accent text-sauna-accent flex items-center justify-center"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                    <button
                                        type="button"
                                        aria-label={`Sacar ${c.nombre}`}
                                        onClick={() => quitarProducto(c.producto_id)}
                                        className="text-sauna-ink-muted hover:text-sauna-danger p-1"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {favoritos.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                            {favoritos.map((p: any) => (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => agregarProducto(p)}
                                    className="px-3.5 py-2 rounded-card border border-sauna-border bg-sauna-surface hover:border-sauna-accent hover:bg-sauna-accent-soft text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs active:scale-95"
                                >
                                    <span className="block text-sm font-medium text-sauna-ink-secondary truncate max-w-[170px]">{p.nombre}</span>
                                    <span className="block text-sm font-bold text-sauna-accent tabular-nums">S/ {precioDe(p).toFixed(2)}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </Panel>

                {/* 4 · La cuenta */}
                <Panel className="p-4 sm:p-5 space-y-3.5 lg:sticky lg:top-4 border-sauna-border hover:shadow-lg">
                    <Encabezado paso={4} titulo="La cuenta" icono={<Receipt className="w-3.5 h-3.5" />} />

                    <div className="space-y-2 text-base">
                        <div className="flex justify-between">
                            <span className="text-sauna-ink-secondary">
                                Personas {totalPax > 0 && <span className="text-sauna-ink-muted">({totalPax})</span>}
                            </span>
                            <span className="font-semibold text-sauna-ink tabular-nums">S/ {totalPersonas.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-sauna-ink-secondary">Consumos</span>
                            <span className="font-semibold text-sauna-ink tabular-nums">S/ {totalConsumos.toFixed(2)}</span>
                        </div>
                        
                        {/* Recuadro de cuenta estilo Inicio */}
                        <div className="rounded-control border border-sauna-green/25 bg-sauna-green-soft/70 p-3 mt-2 flex justify-between items-baseline">
                            <span className="text-sm font-bold uppercase tracking-[0.14em] text-sauna-green">Total cuenta</span>
                            <span className="text-2xl font-black text-sauna-green tabular-nums">
                                S/ {totalCuenta.toFixed(2)}
                            </span>
                        </div>

                        {reserva && (
                            <p className="text-sm text-sauna-warning bg-sauna-warning-soft rounded-control px-2.5 py-1.5 border border-sauna-warning/20">
                                El servicio reservado se suma a la cuenta al vincularla.
                            </p>
                        )}
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-3 border-t border-sauna-border">
                        <span className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-[0.1em] text-sauna-ink-secondary">
                            <Key className="w-3.5 h-3.5" /> Llaves
                        </span>
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                aria-label="Menos llaves"
                                onClick={() => setLlaves(v => Math.max(0, v - 1))}
                                className="w-8 h-8 rounded-control bg-sauna-control hover:bg-sauna-border text-sauna-ink-secondary flex items-center justify-center"
                            >
                                <Minus className="w-4 h-4" />
                            </button>
                            <input
                                ref={llavesRef}
                                inputMode="numeric"
                                value={llaves}
                                onChange={e => setLlaves(Math.max(0, parseInt(e.target.value.replace(/\D/g, ''), 10) || 0))}
                                onFocus={e => e.target.select()}
                                className="w-12 h-8 text-center text-sm font-semibold tabular-nums bg-sauna-surface border border-sauna-border rounded-control outline-none focus:border-sauna-green"
                            />
                            <button
                                type="button"
                                aria-label="Más llaves"
                                onClick={() => setLlaves(v => v + 1)}
                                className="w-8 h-8 rounded-control bg-sauna-accent-soft hover:bg-sauna-accent-hover hover:text-sauna-on-accent text-sauna-accent flex items-center justify-center"
                            >
                                <Plus className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </Panel>
            </div>

            {/* 5 · Adelanto opcional */}
            {adelantoAbierto && (
                <Panel className="p-4 sm:p-5 space-y-3 border-sauna-border">
                    <Encabezado
                        paso={5}
                        acento
                        titulo="Adelanto"
                        icono={<Wallet className="w-3.5 h-3.5" />}
                        pista={
                            <button
                                type="button"
                                onClick={() => setAdelantoAbierto(false)}
                                className="text-sm text-sauna-ink-secondary hover:text-sauna-ink-secondary"
                            >
                                Esc para cerrar
                            </button>
                        }
                    />

                    <div className="flex flex-wrap gap-2">
                        {METODOS.map(m => (
                            <button
                                key={m.campo}
                                type="button"
                                onClick={() => setMetodo(m.campo)}
                                className={`px-3.5 py-2 rounded-control text-base font-medium border transition ${metodo === m.campo
                                    ? 'border-sauna-green bg-sauna-green-soft text-sauna-green'
                                    : 'border-sauna-border bg-sauna-surface text-sauna-ink-secondary hover:border-sauna-border-strong'}`}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setMontoAdelanto(totalCuenta.toFixed(2))}
                            className="h-10 px-3.5 rounded-control border border-sauna-border bg-sauna-surface hover:border-sauna-accent text-base font-medium text-sauna-ink-secondary tabular-nums"
                        >
                            Todo · S/ {totalCuenta.toFixed(2)}
                        </button>
                        <button
                            type="button"
                            onClick={() => setMontoAdelanto(totalPersonas.toFixed(2))}
                            className="h-10 px-3.5 rounded-control border border-sauna-border bg-sauna-surface hover:border-sauna-accent text-base font-medium text-sauna-ink-secondary tabular-nums"
                        >
                            Solo entradas · S/ {totalPersonas.toFixed(2)}
                        </button>
                        <input
                            inputMode="decimal"
                            placeholder="Otro monto"
                            value={montoAdelanto}
                            onChange={e => setMontoAdelanto(e.target.value.replace(/[^0-9.]/g, ''))}
                            onFocus={e => e.target.select()}
                            className="w-32 h-10 px-3 text-center text-sm font-semibold tabular-nums bg-sauna-surface border border-sauna-border rounded-control outline-none placeholder:font-normal placeholder:text-sauna-ink-secondary focus:border-sauna-green"
                        />
                    </div>

                    <div className="flex flex-wrap gap-8 pt-3 border-t border-sauna-border">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.1em] text-sauna-ink-secondary">Adelanta</p>
                            <p className="text-base font-bold text-sauna-green tabular-nums">S/ {adelanto.toFixed(2)}</p>
                        </div>
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.1em] text-sauna-ink-secondary">Queda debiendo</p>
                            <p className="text-base font-bold text-sauna-ink tabular-nums">S/ {saldo.toFixed(2)}</p>
                        </div>
                    </div>

                    <p className="text-sm text-sauna-ink-secondary">
                        Cobrar aquí exige una caja abierta y emite boleta por el monto adelantado.
                    </p>
                </Panel>
            )}

            {/*
             * Barra de acción. Era `fixed inset-x-0`, así que en escritorio se
             * pintaba por encima de la barra lateral y en móvil quedaba debajo de
             * la navegación inferior (z-50). Ahora es `sticky` dentro del <main>:
             * hereda el ancho de la columna de contenido y nunca invade el
             * sidebar. En móvil se levanta para no chocar con MobileNav.
             *
             * El relleno derecho extra reserva la esquina donde flota el botón
             * de ayuda (`components/ayuda`, z-40): sin él se posaba encima de
             * «Abrir cuenta», que es la acción principal de la pantalla.
             */}
            <div className="sticky bottom-24 lg:bottom-4 z-30 pt-2">
                <div className="flex flex-wrap items-center gap-3 rounded-card bg-sauna-elevated py-3 pr-18 pl-4 sombra-flotante ring-1 ring-sauna-border/70 lg:pr-20">
                    <div className="mr-auto">
                        <p className="text-xs font-bold uppercase tracking-[0.1em] text-sauna-ink-secondary">
                            {pagaAhora ? 'Adelanta ahora' : 'Cuenta'}
                        </p>
                        <p className="text-lg font-bold text-sauna-ink tabular-nums leading-tight">
                            S/ {(pagaAhora ? adelanto : totalCuenta).toFixed(2)}
                            {pagaAhora && (
                                <span className="text-sm font-medium text-sauna-ink-secondary ml-2">
                                    debe S/ {saldo.toFixed(2)}
                                </span>
                            )}
                        </p>
                    </div>

                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setAdelantoAbierto(v => {
                            if (!v && !montoAdelanto) setMontoAdelanto(totalCuenta.toFixed(2));
                            return !v;
                        })}
                        icon={<Wallet className="w-4 h-4" />}
                    >
                        {adelantoAbierto ? 'Sin adelanto' : 'F8 · Adelanta pago'}
                    </Button>

                    <Button
                        onClick={registrar}
                        isLoading={enviando}
                        icon={<ArrowRight className="w-4 h-4" />}
                        className="min-w-[230px]"
                    >
                        {pagaAhora
                            ? `Abrir cuenta + cobrar S/ ${adelanto.toFixed(2)}`
                            : 'Enter · Abrir cuenta'}
                    </Button>
                </div>
            </div>
        </div>
    );
}

