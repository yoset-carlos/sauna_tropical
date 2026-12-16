import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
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
    Sparkles,
    Smile,
    Award,
    HeartHandshake,
    Check,
    Coins,
    QrCode,
    Zap,
    ArrowLeft,
    ChevronDown,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Input, Spinner, Badge, useConfirmacion } from '../../components/ui';
import api from '../../api/axios.config';
import { useAuthStore } from '../../store/useAuthStore';
import { useControlLlaves } from '../../hooks/useControlLlaves';
import { SelectorLlaves } from '../../components/ingresos/SelectorLlaves';

interface Producto {
    descripcion: string;
    activo: number;
    duracion_minutos: number;
    tipo: string;
    precio_alquiler: number;
    precio_venta: number;
    id: number;
    nombre: string;
    stock: number;
}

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

/** Mapeo de caracteres producidos al pulsar Shift + Número en teclado superior */
const SHIFT_SYMBOLS_MAP: Record<string, number> = {
    '!': 1,
    '"': 2,
    '@': 2,
    '·': 3,
    '#': 3,
    '$': 4,
    '%': 5,
    '&': 6,
    '/': 7,
    '(': 8,
    ')': 9,
};

/** Mapeo de teclas de navegación emitidas por Windows al presionar Shift + Numpad */
const NUMPAD_NAV_MAP: Record<string, number> = {
    End: 1,
    ArrowDown: 2,
    PageDown: 3,
    ArrowLeft: 4,
    Clear: 5,
    ArrowRight: 6,
    Home: 7,
    ArrowUp: 8,
    PageUp: 9,
};

function resolverAtajoTarifa(e: KeyboardEvent): { index: number; delta: number } | null {
    if (SHIFT_SYMBOLS_MAP[e.key] !== undefined) {
        return { index: SHIFT_SYMBOLS_MAP[e.key] - 1, delta: -1 };
    }
    if (NUMPAD_NAV_MAP[e.key] !== undefined && (e.shiftKey || e.code?.startsWith('Numpad'))) {
        return { index: NUMPAD_NAV_MAP[e.key] - 1, delta: -1 };
    }
    const matchCode = /^(?:Digit|Numpad)([1-9])$/.exec(e.code || '');
    if (matchCode) {
        const digit = parseInt(String(matchCode[1]), 10);
        const restar = e.shiftKey || e.altKey;
        return { index: digit - 1, delta: restar ? -1 : 1 };
    }
    if (/^[1-9]$/.test(e.key)) {
        const digit = parseInt(String(e.key), 10);
        const restar = e.shiftKey || e.altKey;
        return { index: digit - 1, delta: restar ? -1 : 1 };
    }
    return null;
}

type ItemCarrito = { producto_id: number; cantidad: number; nombre: string; precio: number; tipo: string };
type MetodoPago = 'monto_efectivo' | 'monto_yape';

const METODOS: { campo: MetodoPago; label: string; icon: import('lucide-react').LucideIcon; colorDesc: string }[] = [
    { campo: 'monto_efectivo', label: 'Efectivo', icon: Coins, colorDesc: 'Billetes o monedas en caja' },
    { campo: 'monto_yape', label: 'Yape', icon: QrCode, colorDesc: 'Transferencia digital Yape' },
];

const precioDe = (p: Producto): number =>
    parseFloat(String(p.tipo === 'ALQUILER' ? p.precio_alquiler : p.precio_venta)) || 0;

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
        ids.forEach((id) => {
            freq[id] = (freq[id] || 0) + 1;
        });
        localStorage.setItem(FAVORITOS_KEY, JSON.stringify(freq));
    } catch {
        /* modo privado o storage lleno */
    }
};

function Panel({
    className = '',
    style,
    children,
}: {
    className?: string;
    style?: React.CSSProperties;
    children: React.ReactNode;
}) {
    return (
        <section
            style={style}
            className={`rounded-card border border-sauna-border bg-sauna-surface shadow-[var(--sauna-sombra-menu)] transition-colors duration-150 ${className}`}
        >
            {children}
        </section>
    );
}

function Encabezado({
    paso,
    titulo,
    icono,
    pista,
    badgeAtajo,
    acento = false,
}: {
    paso: number;
    titulo: string;
    icono?: React.ReactNode;
    pista?: React.ReactNode;
    badgeAtajo?: string;
    acento?: boolean;
}) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sauna-border/70 pb-3">
            <h2 className="flex items-center gap-2.5 text-sm font-bold text-sauna-ink">
                <span
                    className={`flex size-6 items-center justify-center rounded-lg text-xs font-black ${
                        acento
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'border border-sauna-green/25 bg-sauna-green-soft text-sauna-green'
                    }`}
                >
                    {paso}
                </span>
                {icono && <span className="text-sauna-ink-secondary">{icono}</span>}
                <span className="tracking-tight">{titulo}</span>
                {badgeAtajo && (
                    <kbd className="mono shrink-0 whitespace-nowrap ml-0.5 inline-flex items-center rounded-md border border-sauna-border bg-sauna-control px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sauna-ink-secondary">
                        {badgeAtajo}
                    </kbd>
                )}
            </h2>
            {pista && <span className="text-xs text-sauna-ink-muted max-sm:hidden">{pista}</span>}
        </div>
    );
}

interface TarifaEstilo {
    icono: import('lucide-react').LucideIcon;
    topBar: string;
    borderActive: string;
    bgActive: string;
    iconBoxActive: string;
    textActive: string;
    badgeClase: string;
    btnPlus: string;
}

function getTarifaVisual(categoria: string): TarifaEstilo {
    const c = categoria.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    if (c.includes('NIN')) {
        return {
            icono: Smile,
            topBar: 'bg-sky-500',
            borderActive: 'border-sky-500/60 ring-1 ring-sky-500/25',
            bgActive: 'bg-gradient-to-b from-sky-500/10 via-sky-500/[0.03] to-transparent',
            iconBoxActive: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30',
            textActive: 'text-sky-600 dark:text-sky-300',
            badgeClase: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/30',
            btnPlus: 'bg-sky-600 hover:bg-sky-500 text-white',
        };
    }
    if (c.includes('ADOLE')) {
        return {
            icono: Sparkles,
            topBar: 'bg-violet-500',
            borderActive: 'border-violet-500/60 ring-1 ring-violet-500/25',
            bgActive: 'bg-gradient-to-b from-violet-500/10 via-violet-500/[0.03] to-transparent',
            iconBoxActive: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/30',
            textActive: 'text-violet-600 dark:text-violet-300',
            badgeClase: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-400/30',
            btnPlus: 'bg-violet-600 hover:bg-violet-500 text-white',
        };
    }
    if (c.includes('ACADEMIA')) {
        return {
            icono: Award,
            topBar: 'bg-cyan-500',
            borderActive: 'border-cyan-500/60 ring-1 ring-cyan-500/25',
            bgActive: 'bg-gradient-to-b from-cyan-500/10 via-cyan-500/[0.03] to-transparent',
            iconBoxActive: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
            textActive: 'text-cyan-700 dark:text-cyan-300',
            badgeClase: 'bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border-cyan-400/30',
            btnPlus: 'bg-cyan-600 hover:bg-cyan-500 text-white',
        };
    }
    if (c.includes('SENOR') || c.includes('MAYOR')) {
        return {
            icono: HeartHandshake,
            topBar: 'bg-amber-500',
            borderActive: 'border-amber-500/60 ring-1 ring-amber-500/25',
            bgActive: 'bg-gradient-to-b from-amber-500/10 via-amber-500/[0.03] to-transparent',
            iconBoxActive: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
            textActive: 'text-amber-700 dark:text-amber-300',
            badgeClase: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-400/30',
            btnPlus: 'bg-amber-600 hover:bg-amber-500 text-white',
        };
    }
    return {
        icono: User,
        topBar: 'bg-emerald-500',
        borderActive: 'border-emerald-500/60 ring-1 ring-emerald-500/25',
        bgActive: 'bg-gradient-to-b from-emerald-500/12 via-emerald-500/[0.03] to-transparent',
        iconBoxActive: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
        textActive: 'text-emerald-600 dark:text-emerald-300',
        badgeClase: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/30',
        btnPlus: 'bg-emerald-600 hover:bg-emerald-500 text-white',
    };
}

function ContadorTarifa({
    indice,
    categoria,
    precio,
    valor,
    onCambiar,
}: {
    indice: number;
    categoria: string;
    precio: number;
    valor: number;
    onCambiar: (delta: number) => void;
}) {
    const activo = valor > 0;
    const estilo = getTarifaVisual(categoria);
    const Icono = estilo.icono;
    const subtotal = valor * precio;

    return (
        <motion.div
            layout
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => onCambiar(1)}
            data-activo={activo}
            className={`group relative flex h-full cursor-pointer select-none flex-col justify-between overflow-hidden rounded-card border transition-all duration-150 ${
                activo
                    ? `${estilo.borderActive} ${estilo.bgActive} shadow-sm`
                    : 'border-sauna-border bg-sauna-control/30 hover:border-sauna-border-strong hover:bg-sauna-control/60'
            }`}
        >
            {activo && <div className={`absolute inset-x-0 top-0 h-1 ${estilo.topBar}`} />}

            <div className="flex flex-1 flex-col justify-between p-3.5">
                <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                        <span
                            className={`grid size-8 shrink-0 place-items-center rounded-lg border transition-colors ${
                                activo
                                    ? estilo.iconBoxActive
                                    : 'border-sauna-border bg-sauna-surface text-sauna-ink-muted'
                            }`}
                        >
                            <Icono className="size-4" />
                        </span>
                        <div className="min-w-0">
                            <p className="wrap-anywhere text-xs font-black uppercase tracking-wide text-sauna-ink">
                                {categoria}
                            </p>
                            <p className="text-xs font-semibold text-sauna-ink-secondary cifras">
                                S/ {precio.toFixed(2)} c/u
                            </p>
                        </div>
                    </div>

                    <kbd
                        title={`Atajo tecla ${indice + 1}`}
                        className={`mono inline-flex size-5 shrink-0 items-center justify-center rounded border text-[10px] font-bold ${
                            activo
                                ? estilo.badgeClase
                                : 'border-sauna-border bg-sauna-surface text-sauna-ink-muted'
                        }`}
                    >
                        {indice + 1}
                    </kbd>
                </div>

                <div className="mt-3 flex min-h-5 flex-wrap items-center justify-between">
                    <span className="text-[11px] font-medium text-sauna-ink-muted">
                        {activo ? 'Subtotal' : 'Toca para sumar'}
                    </span>
                    {activo && (
                        <span className={`rounded-md border px-2 py-0.5 text-xs font-black cifras ${estilo.badgeClase}`}>
                            S/ {subtotal.toFixed(2)}
                        </span>
                    )}
                </div>
            </div>

            <div className="flex items-center justify-between border-t border-sauna-border/60 bg-sauna-surface/60 px-3 py-2">
                <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    aria-label={`Quitar ${categoria}`}
                    onClick={(e) => {
                        e.stopPropagation();
                        onCambiar(-1);
                    }}
                    disabled={valor === 0}
                    className={`grid size-8 place-items-center rounded-lg border transition-colors ${
                        valor === 0
                            ? 'cursor-not-allowed border-transparent bg-sauna-control/50 text-sauna-ink-muted opacity-35'
                            : 'cursor-pointer border-sauna-border bg-sauna-control text-sauna-ink hover:border-rose-400/50 hover:bg-rose-500/15 hover:text-rose-500'
                    }`}
                >
                    <Minus className="size-3.5" />
                </motion.button>

                <AnimatePresence mode="popLayout">
                    <motion.span
                        key={valor}
                        initial={{ y: 4, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -4, opacity: 0 }}
                        transition={{ duration: 0.12 }}
                        className={`text-xl font-black cifras ${
                            activo ? estilo.textActive : 'text-sauna-ink-muted'
                        }`}
                    >
                        {valor}
                    </motion.span>
                </AnimatePresence>

                <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    aria-label={`Agregar ${categoria}`}
                    onClick={(e) => {
                        e.stopPropagation();
                        onCambiar(1);
                    }}
                    className={`grid size-8 cursor-pointer place-items-center rounded-lg transition-colors ${
                        activo
                            ? estilo.btnPlus
                            : 'border border-sauna-border bg-sauna-control text-sauna-ink hover:border-emerald-500/40 hover:bg-emerald-500/15 hover:text-emerald-500'
                    }`}
                >
                    <Plus className="size-4" />
                </motion.button>
            </div>
        </motion.div>
    );
}

export default function NewIngresoPage() {
    const navigate = useNavigate();
    const confirmar = useConfirmacion();
    const registrandoRef = useRef(false);
    const confirmandoRef = useRef(false);
    const queryClient = useQueryClient();
    const [searchParams] = useSearchParams();
    const reservaId = searchParams.get('reserva_id');
    const user = useAuthStore((state) => state.user);

    // --- Cliente -------------------------------------------------------------
    const [dni, setDni] = useState('');
    const [nombre, setNombre] = useState('');
    const [clienteId, setClienteId] = useState<number | null>(null);
    const [dniEstado, setDniEstado] = useState<'vacio' | 'buscando' | 'ok' | 'sin_datos'>('vacio');
    const [cuentaPrevia, setCuentaPrevia] = useState<{ codigo: string } | null>(null);

    // --- Aforo, llaves y carrito ---------------------------------------------
    const [cantidades, setCantidades] = useState<Record<string, number>>({});
    const [llaves, setLlaves] = useState(1);
    const { data: controlLlaves } = useControlLlaves();
    const [llaveIds, setLlaveIds] = useState<number[]>([]);
    const [consumos, setConsumos] = useState<ItemCarrito[]>([]);

    // --- Adelanto opcional ---------------------------------------------------
    const [adelantoAbierto, setAdelantoAbierto] = useState(false);
    const [metodo, setMetodo] = useState<MetodoPago>('monto_efectivo');
    const [montoAdelanto, setMontoAdelanto] = useState('');

    // --- Buscador de productos ----------------------------------------------
    const [busqueda, setBusqueda] = useState('');
    const [resaltado, setResaltado] = useState(0);

    const [enviando, setEnviando] = useState(false);
    const [reserva, setReserva] = useState<{ recurso_nombre: string; hora_inicio: string; adelanto: string } | null>(
        null
    );

    const dniRef = useRef<HTMLInputElement>(null);
    const nombreRef = useRef<HTMLInputElement>(null);
    const personasRef = useRef<HTMLDivElement>(null);
    const busquedaRef = useRef<HTMLInputElement>(null);
    const llavesRef = useRef<HTMLInputElement>(null);
    const ticketRef = useRef<HTMLDivElement>(null);
    const dniToken = useRef(0);

    const { data: tarifas } = useQuery({
        queryKey: ['tarifas'],
        queryFn: async () => {
            const res = await api.get('/tarifas');
            return (res.data.data || []).filter((t: { activo: number }) => t.activo);
        },
    });

    const { data: productos } = useQuery({
        queryKey: ['productos', 'ingreso'],
        queryFn: async () => {
            const res = await api.get('/productos/ingreso');
            return res.data.data || [];
        },
    });

    useEffect(() => {
        if (!tarifas?.length) return;
        setCantidades((prev) => {
            if (Object.keys(prev).length) return prev;
            const init: Record<string, number> = {};
            tarifas.forEach((t: { clave: string; categoria: string }) => {
                init[t.clave || tarifaToKey(t.categoria)] = 0;
            });
            return init;
        });
    }, [tarifas]);

    useEffect(() => {
        if (!reservaId) return;
        api.get(`/reservas/detalle?id=${reservaId}`)
            .then((res) => {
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

    const resolverDni = useCallback(
        async (valor: string) => {
            const token = ++dniToken.current;
            setDniEstado('buscando');
            setClienteId(null);
            setNombre('');
            setCuentaPrevia(null);

            try {
                const local = await api.get(`/ingresos/identificar?dni=${valor}`);
                if (token !== dniToken.current) return;

                const exacto = local.data.data?.cliente;
                if (exacto) {
                    setClienteId(exacto.id);
                    setNombre(exacto.nombre_completo || '');
                    setDniEstado('ok');

                    if (exacto.es_academia) {
                        setCantidades((prev) => {
                            const next = { ...prev };
                            (tarifas || []).forEach((t: { clave_legacy: string; clave: string }) => {
                                if (t.clave_legacy === 'cantidad_adultos') next[t.clave] = 0;
                                if (t.clave_legacy === 'cantidad_academia') next[t.clave] = 1;
                            });
                            return next;
                        });
                        toast.success('Cliente de academia: tarifa ajustada');
                    }
                    setCuentaPrevia(local.data.data?.ingreso || null);
                    return;
                }

                const reniec = await api.get(`/clientes/consultar-dni?dni=${valor}`);
                if (token !== dniToken.current) return;

                const encontrado = reniec.data.data?.nombre_completo?.trim() || '';
                setClienteId(null);
                setNombre(encontrado);
                setDniEstado(encontrado ? 'ok' : 'sin_datos');
                if (!encontrado) enfocarNombre();
            } catch {
                if (token !== dniToken.current) return;
                setClienteId(null);
                setDniEstado('sin_datos');
                enfocarNombre();
            }
        },
        [enfocarNombre, tarifas]
    );

    const onDniChange = (valor: string) => {
        const limpio = valor.replace(/\D/g, '').slice(0, 8);
        setDni(limpio);

        if (limpio.length < 8) {
            dniToken.current++;
            setClienteId(null);
            setNombre('');
            setCuentaPrevia(null);
            setDniEstado('vacio');
            return;
        }

        enfocarPersonas();
        resolverDni(limpio);
    };

    const cambiarCantidad = useCallback((key: string, delta: number) => {
        setCantidades((prev) => ({ ...prev, [key]: Math.max(0, (prev[key] || 0) + delta) }));
    }, []);

    // --- Carrito -------------------------------------------------------------
    const agregarProducto = useCallback((p: Producto) => {
        setConsumos((prev) => {
            const yaEsta = prev.find((c) => c.producto_id === p.id);
            if (yaEsta) {
                return prev.map((c) => (c.producto_id === p.id ? { ...c, cantidad: c.cantidad + 1 } : c));
            }
            return [...prev, { producto_id: p.id, cantidad: 1, nombre: p.nombre, precio: precioDe(p), tipo: p.tipo }];
        });
        setBusqueda('');
        setResaltado(0);
    }, []);

    const cambiarCantidadItem = (id: number, delta: number) => {
        setConsumos((prev) =>
            prev
                .map((c) => (c.producto_id === id ? { ...c, cantidad: c.cantidad + delta } : c))
                .filter((c) => c.cantidad > 0)
        );
    };

    const quitarProducto = (id: number) => setConsumos((prev) => prev.filter((c) => c.producto_id !== id));

    const coincidencias = useMemo(() => {
        if (busqueda.trim().length < 2 || !productos) return [];
        const q = busqueda.toLowerCase();
        return productos.filter((p: Producto) => p.nombre?.toLowerCase().includes(q)).slice(0, 6);
    }, [busqueda, productos]);

    const favoritos = useMemo(() => {
        if (!productos?.length) return [];
        const freq = leerFrecuencias();
        const conUso = productos
            .filter((p: Producto) => freq[p.id])
            .sort((a: { id: number }, b: { id: number }) => freq[b.id] - freq[a.id]);
        const relleno = productos.filter((p: Producto) => p.tipo === 'VENTA' && !freq[p.id]);
        return [...conUso, ...relleno].slice(0, 8);
    }, [productos]);

    // --- Totales y desglose vivo ---------------------------------------------
    const lineasTarifa = useMemo(() => {
        return (tarifas || [])
            .map((t: { id: number; clave: string; categoria: string; precio: number }) => {
                const qty = cantidades[t.clave || tarifaToKey(t.categoria)] || 0;
                const unit = parseFloat(String(t.precio)) || 0;
                return { id: t.id, categoria: t.categoria, cantidad: qty, precio: unit, subtotal: qty * unit };
            })
            .filter((l: { cantidad: number }) => l.cantidad > 0);
    }, [tarifas, cantidades]);

    const totalPersonas = useMemo(
        () => lineasTarifa.reduce((sum: number, l: { subtotal: number }) => sum + l.subtotal, 0),
        [lineasTarifa]
    );

    const totalConsumos = useMemo(
        () => consumos.reduce((sum, c) => sum + c.precio * c.cantidad, 0),
        [consumos]
    );

    const totalCuenta = totalPersonas + totalConsumos;
    const totalPax = useMemo(() => Object.values(cantidades).reduce((a, b) => a + b, 0), [cantidades]);

    const adelanto = Math.min(parseFloat(String(montoAdelanto)) || 0, totalCuenta);
    const saldo = Math.max(0, totalCuenta - adelanto);
    const pagaAhora = adelantoAbierto && adelanto > 0;
    const esNumeracion = controlLlaves?.modalidad === 'NUMERACION';

    // --- Registro ------------------------------------------------------------
    const registrar = useCallback(async () => {
        if (enviando || registrandoRef.current) return;
        if (dniEstado === 'buscando') {
            toast.error('Espera a que termine la búsqueda del DNI');
            return;
        }
        if (totalPax === 0 && consumos.length === 0) {
            toast.error('Agrega al menos una persona o un consumo');
            personasRef.current?.focus();
            return;
        }

        registrandoRef.current = true;
        setEnviando(true);
        try {
            const alquileres = consumos.filter((c) => c.tipo === 'ALQUILER');
            if (alquileres.length > 0) {
                confirmandoRef.current = true;
                const { ok } = await confirmar({
                    titulo: 'Confirmar entrega de alquileres',
                    descripcion: `¿Entregaste al cliente ${alquileres.map((c) => `${c.cantidad} × ${c.nombre}`).join(', ')}? Al confirmar se abrirá la cuenta y se registrarán los alquileres.`,
                    textoConfirmar: 'Sí, entregar y abrir cuenta',
                });
                confirmandoRef.current = false;
                if (!ok) {
                    setEnviando(false);
                    return;
                }
            }
            const payload: Record<string, unknown> = {
                ...cantidades,
                cliente_id: clienteId,
                cliente_nombre: clienteId ? nombre : nombre.trim(),
                cliente_dni: clienteId ? null : dni.length === 8 ? dni : null,
                reserva_id: reservaId ? parseInt(String(reservaId), 10) : null,
                llaves_entregadas: esNumeracion ? 0 : llaves,
                llave_ids: esNumeracion ? llaveIds : [],
                control_llaves_version: controlLlaves?.version,
                consumos: consumos.map((c) => ({ producto_id: c.producto_id, cantidad: c.cantidad })),
                pago_anticipado: pagaAhora,
                usuario_id: user?.id,
            };

            METODOS.forEach((m) => {
                payload[m.campo] = 0;
            });
            if (pagaAhora) payload[metodo] = adelanto;

            const { data } = await api.post('/ingresos', payload);

            queryClient.invalidateQueries({ queryKey: ['activos'] });
            queryClient.invalidateQueries({ queryKey: ['productos'] });
            queryClient.invalidateQueries({ queryKey: ['low-stock-alerts'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
            queryClient.invalidateQueries({ queryKey: ['inicio-ventas'] });
            queryClient.invalidateQueries({ queryKey: ['inicio-graficos'] });
            if (pagaAhora) {
                queryClient.invalidateQueries({ queryKey: ['caja-sesion'] });
                queryClient.invalidateQueries({ queryKey: ['caja-movimientos'] });
            }

            registrarUso(consumos.map((c) => c.producto_id));

            const codigo = data.data?.codigo || '';
            toast.success(
                pagaAhora
                    ? `Cuenta ${codigo} abierta · adelanto S/ ${adelanto.toFixed(2)}`
                    : `Cuenta ${codigo} abierta · se cobra al salir`
            );
            navigate('/ingresos');
        } catch (cause) {
            const e = cause as import('axios').AxiosError<{ error?: { message?: string }; message?: string }>;
            toast.error(e.response?.data?.error?.message || e.response?.data?.message || 'No se pudo abrir la cuenta');
            setEnviando(false);
        } finally {
            confirmandoRef.current = false;
            registrandoRef.current = false;
        }
    }, [
        enviando,
        totalPax,
        consumos,
        cantidades,
        clienteId,
        nombre,
        dni,
        reservaId,
        llaves,
        llaveIds,
        controlLlaves,
        esNumeracion,
        pagaAhora,
        metodo,
        adelanto,
        user,
        navigate,
        queryClient,
        dniEstado,
        confirmar,
    ]);

    // --- Teclado -------------------------------------------------------------
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (confirmandoRef.current) return;
            const el = document.activeElement as HTMLElement | null;
            const enInput = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');

            if (e.key === 'F2') {
                e.preventDefault();
                busquedaRef.current?.focus();
                return;
            }
            if (e.key === 'F3') {
                e.preventDefault();
                dniRef.current?.focus();
                dniRef.current?.select();
                return;
            }
            if (e.key === 'F4') {
                e.preventDefault();
                if (controlLlaves?.modalidad === 'NUMERACION') {
                    document.getElementById('nueva-llave')?.focus();
                } else {
                    llavesRef.current?.focus();
                    llavesRef.current?.select();
                }
                return;
            }
            if (e.key === 'F8') {
                e.preventDefault();
                setAdelantoAbierto((v) => {
                    if (!v && !montoAdelanto) setMontoAdelanto(totalCuenta.toFixed(2));
                    return !v;
                });
                return;
            }
            if (e.key === 'Escape' && adelantoAbierto) {
                setAdelantoAbierto(false);
                return;
            }

            const atajo = resolverAtajoTarifa(e);
            if (atajo && tarifas?.length) {
                const { index, delta } = atajo;
                if (index < tarifas.length) {
                    const enTextoLibre = el === nombreRef.current || el === busquedaRef.current;
                    const enInputNumerico = el === dniRef.current || el === llavesRef.current;
                    const enBuscarLlave = el?.id === 'nueva-llave';

                    if ((enTextoLibre || enInputNumerico || enBuscarLlave) && delta > 0) return;

                    e.preventDefault();
                    cambiarCantidad(tarifas[index].clave || tarifaToKey(tarifas[index].categoria), delta);
                    return;
                }
            }

            if (enInput) return;

            if (e.key === 'Enter') {
                e.preventDefault();
                registrar();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [adelantoAbierto, montoAdelanto, totalCuenta, registrar, tarifas, cambiarCantidad, controlLlaves?.modalidad]);

    const onBusquedaKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!coincidencias.length) {
            if (e.key === 'Enter') {
                e.preventDefault();
                registrar();
            }
            return;
        }
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setResaltado((i) => (i + 1) % coincidencias.length);
        }
        if (e.key === 'ArrowUp') {
            e.preventDefault();
            setResaltado((i) => (i - 1 + coincidencias.length) % coincidencias.length);
        }
        if (e.key === 'Enter') {
            e.preventDefault();
            agregarProducto(coincidencias[resaltado]);
        }
        if (e.key === 'Escape') {
            setBusqueda('');
        }
    };

    const puedeRegistrar = !enviando && (totalPax > 0 || consumos.length > 0);

    return (
        <div className="mx-auto max-w-[1560px] space-y-5 pb-28 xl:pb-8">
            {/* Cabecera sobria y elegante de recepción */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-md shadow-emerald-600/20">
                        <Ticket className="size-5" />
                    </span>
                    <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-xl font-bold tracking-tight text-sauna-ink md:text-2xl">
                                Nuevo Ingreso
                            </h1>
                            <Badge variant="success" dots>
                                Recepción
                            </Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-sauna-ink-secondary sm:text-sm">
                            Identifica al visitante, selecciona tarifas, asigna casilleros y abre su cuenta.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="hidden items-center gap-1.5 rounded-xl border border-sauna-border bg-sauna-surface px-3 py-1.5 text-xs text-sauna-ink-secondary xl:flex">
                        <span className="font-semibold text-sauna-ink">Teclado:</span>
                        <kbd className="mono rounded border border-sauna-border bg-sauna-control px-1.5 py-0.5 text-[10px] font-bold">
                            F3
                        </kbd>
                        <span>DNI</span>
                        <kbd className="mono ml-1 rounded border border-sauna-border bg-sauna-control px-1.5 py-0.5 text-[10px] font-bold">
                            1-{tarifas?.length || 5}
                        </kbd>
                        <span>Tarifas</span>
                        <kbd className="mono ml-1 rounded border border-sauna-border bg-sauna-control px-1.5 py-0.5 text-[10px] font-bold">
                            F4
                        </kbd>
                        <span>Llaves</span>
                        <kbd className="mono ml-1 rounded border border-sauna-border bg-sauna-control px-1.5 py-0.5 text-[10px] font-bold">
                            F2
                        </kbd>
                        <span>Consumos</span>
                        <kbd className="mono ml-1 rounded border border-sauna-border bg-sauna-control px-1.5 py-0.5 text-[10px] font-bold">
                            F8
                        </kbd>
                        <span>Adelanto</span>
                    </div>

                    <Button
                        variant="secondary"
                        size="sm"
                        icon={<ArrowLeft className="size-4" />}
                        onClick={() => navigate('/ingresos')}
                    >
                        Cuentas en sala
                    </Button>
                </div>
            </div>

            {reserva && (
                <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-wrap items-center gap-3 rounded-card border border-amber-500/30 bg-amber-500/10 px-4 py-3"
                >
                    <Calendar className="size-5 shrink-0 text-amber-500" />
                    <div className="min-w-0 flex-1 text-sm text-amber-900 dark:text-amber-200">
                        <span className="font-bold">{reserva.recurso_nombre}</span>
                        <span> · {String(reserva.hora_inicio || '').substring(0, 5)}</span>
                        {parseFloat(String(reserva.adelanto)) > 0 && (
                            <span className="font-semibold">
                                {' '}
                                · Adelanto registrado: S/ {parseFloat(String(reserva.adelanto)).toFixed(2)}
                            </span>
                        )}
                    </div>
                    <Badge variant="warning">Reserva vinculada</Badge>
                </motion.div>
            )}

            {/* Layout POS unificado de 2 columnas desde arriba */}
            <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_clamp(21rem,27vw,390px)]">
                {/* COLUMNA IZQUIERDA: Pasos operativos */}
                <div className="min-w-0 space-y-5">
                    {/* 1 · Cliente */}
                    <Panel className="space-y-3.5 p-4 sm:p-5">
                        <Encabezado
                            paso={1}
                            titulo="Cliente"
                            badgeAtajo="F3"
                            icono={<User className="size-4" />}
                            pista="Opcional · Ingresa 8 dígitos para búsqueda automática"
                        />

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-[190px_minmax(0,1fr)]">
                            <div className="relative">
                                <input
                                    ref={dniRef}
                                    autoFocus
                                    inputMode="numeric"
                                    placeholder="DNI · 8 dígitos"
                                    value={dni}
                                    onChange={(e) => onDniChange(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            if (dni.length === 0) enfocarNombre();
                                            else enfocarPersonas();
                                        }
                                    }}
                                    className="mono h-11 w-full rounded-[10px] border border-sauna-border-strong bg-sauna-control px-3.5 text-center text-base font-bold tracking-[0.18em] text-sauna-ink outline-none transition-colors placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-sauna-ink-muted focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/25 cifras"
                                />
                            </div>

                            <div
                                className={`flex h-11 items-center gap-2.5 rounded-[10px] border px-3.5 transition-colors focus-within:ring-2 ${
                                    dniEstado === 'ok'
                                        ? 'border-emerald-500/50 bg-emerald-500/8 focus-within:border-emerald-500 focus-within:ring-emerald-500/20'
                                        : dniEstado === 'sin_datos'
                                          ? 'border-amber-500/50 bg-amber-500/8 focus-within:border-amber-500 focus-within:ring-amber-500/20'
                                          : dniEstado === 'buscando'
                                            ? 'border-sky-500/50 bg-sky-500/8 focus-within:border-sky-500 focus-within:ring-sky-500/20'
                                            : 'border-sauna-border-strong bg-sauna-control focus-within:border-sauna-green focus-within:ring-sauna-green/25'
                                }`}
                            >
                                {dniEstado === 'buscando' ? (
                                    <Spinner size="sm" />
                                ) : dniEstado === 'ok' ? (
                                    <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                                ) : dniEstado === 'sin_datos' ? (
                                    <AlertTriangle className="size-4 shrink-0 text-amber-500" />
                                ) : (
                                    <User className="size-4 shrink-0 text-sauna-ink-muted" />
                                )}

                                <input
                                    ref={nombreRef}
                                    value={nombre}
                                    onChange={(e) => {
                                        // Una respuesta tardía no debe borrar el nombre ingresado a mano.
                                        if (dniEstado === 'buscando') {
                                            dniToken.current++;
                                            setDniEstado('vacio');
                                        }
                                        setNombre(e.target.value);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            enfocarPersonas();
                                        }
                                    }}
                                    placeholder={
                                        dniEstado === 'buscando'
                                            ? 'Consultando en RENIEC…'
                                            : dniEstado === 'sin_datos'
                                              ? 'No se pudo consultar el DNI · Escribe el nombre'
                                              : 'Nombre o razón social (opcional)'
                                    }
                                    className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-sauna-ink outline-none placeholder:font-normal placeholder:text-sauna-ink-muted"
                                />

                                {dniEstado === 'ok' &&
                                    (clienteId ? (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                                            <Check className="size-3" /> Frecuente
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center rounded-full border border-sky-500/30 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300">
                                            RENIEC
                                        </span>
                                    ))}
                            </div>
                        </div>

                        {cuentaPrevia && (
                            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5">
                                <AlertTriangle className="size-4 shrink-0 text-amber-500" />
                                <span className="min-w-0 flex-1 text-xs font-medium text-amber-900 dark:text-amber-200">
                                    <strong>{nombre || 'Este cliente'}</strong> ya tiene la cuenta{' '}
                                    <code className="mono rounded bg-amber-500/20 px-1.5 py-0.5 font-bold">
                                        {cuentaPrevia.codigo}
                                    </code>{' '}
                                    abierta en sala.
                                </span>
                                <Button size="sm" variant="secondary" onClick={() => navigate('/ingresos')}>
                                    Ir a la cuenta
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => setCuentaPrevia(null)}>
                                    Ignorar
                                </Button>
                            </div>
                        )}
                    </Panel>

                    {/* 2 · Personas & Entradas */}
                    <Panel className="space-y-3.5 p-4 sm:p-5">
                        <Encabezado
                            paso={2}
                            titulo="Personas & Entradas"
                            badgeAtajo={tarifas?.length ? `1-${tarifas.length}` : '1-5'}
                            icono={<Users className="size-4" />}
                            pista="Teclas numéricas para sumar · Shift + número para restar"
                        />

                        <div
                            ref={personasRef}
                            tabIndex={-1}
                            className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-3 rounded-control outline-none"
                        >
                            {(tarifas || []).map(
                                (
                                    t: { clave: string; categoria: string; id: number; precio: number },
                                    i: number
                                ) => {
                                    const key = t.clave || tarifaToKey(t.categoria);
                                    return (
                                        <ContadorTarifa
                                            key={t.id}
                                            indice={i}
                                            categoria={t.categoria}
                                            precio={parseFloat(String(t.precio)) || 0}
                                            valor={cantidades[key] || 0}
                                            onCambiar={(delta) => cambiarCantidad(key, delta)}
                                        />
                                    );
                                }
                            )}
                        </div>
                    </Panel>

                    {/* 3 · Llaves / Casilleros (en la columna principal en ambas modalidades) */}
                    <Panel className="space-y-3.5 p-4 sm:p-5">
                        <Encabezado
                            paso={3}
                            acento={esNumeracion}
                            titulo={esNumeracion ? 'Casilleros & Llaves Numeradas' : 'Candados / Llaves Entregadas'}
                            badgeAtajo="F4"
                            icono={<Key className="size-4 text-amber-500" />}
                            pista={
                                esNumeracion
                                    ? 'Toca los casilleros libres para asignarlos a la cuenta'
                                    : 'Indica cuántos candados o llaves recibe el grupo'
                            }
                        />

                        {esNumeracion ? (
                            <SelectorLlaves
                                value={llaveIds}
                                onChange={setLlaveIds}
                                focusId="nueva-llave"
                                personasCount={totalPax}
                            />
                        ) : (
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="mr-1 text-xs font-semibold text-sauna-ink-secondary">
                                         Selección rápida:
                                    </span>
                                    {[0, 1, 2, 3, 4].map((n) => (
                                        <button
                                            key={n}
                                            type="button"
                                            onClick={() => setLlaves(n)}
                                            className={`min-h-9 min-w-10 cursor-pointer rounded-lg border px-2.5 text-xs font-bold transition-colors cifras ${
                                                llaves === n
                                                    ? 'border-emerald-500 bg-emerald-600 text-white shadow-2xs'
                                                    : 'border-sauna-border bg-sauna-control text-sauna-ink-secondary hover:bg-sauna-surface hover:text-sauna-ink'
                                            }`}
                                        >
                                            {n}
                                        </button>
                                    ))}
                                </div>

                                <div className="flex items-center gap-1.5 self-start sm:self-auto">
                                    <motion.button
                                        type="button"
                                        whileTap={{ scale: 0.88 }}
                                        aria-label="Menos llaves"
                                        onClick={() => setLlaves((v) => Math.max(0, v - 1))}
                                        className="grid size-9 cursor-pointer place-items-center rounded-lg border border-sauna-border bg-sauna-control text-sauna-ink hover:bg-sauna-surface"
                                    >
                                        <Minus className="size-4" />
                                    </motion.button>
                                    <input
                                        aria-label="Cantidad de candados"
                                        ref={llavesRef}
                                        inputMode="numeric"
                                        value={llaves}
                                        onChange={(e) =>
                                            setLlaves(Math.max(0, parseInt(e.target.value.replace(/\D/g, ''), 10) || 0))
                                        }
                                        onFocus={(e) => e.target.select()}
                                        className="h-9 w-14 rounded-lg border border-sauna-border-strong bg-sauna-surface text-center text-sm font-black text-sauna-ink outline-none focus:border-sauna-green cifras"
                                    />
                                    <motion.button
                                        type="button"
                                        whileTap={{ scale: 0.88 }}
                                        aria-label="Más llaves"
                                        onClick={() => setLlaves((v) => v + 1)}
                                        className="grid size-9 cursor-pointer place-items-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
                                    >
                                        <Plus className="size-4" />
                                    </motion.button>
                                </div>
                            </div>
                        )}
                    </Panel>

                    {/* 4 · Consumos & Alquileres Iniciales */}
                    <Panel className="space-y-4 p-4 sm:p-5">
                        <Encabezado
                            paso={4}
                            titulo="Consumos & Alquileres Iniciales"
                            badgeAtajo="F2"
                            icono={<ShoppingBag className="size-4" />}
                            pista="Opcional · Bebidas, toallas o batas entregadas al ingresar"
                        />

                        <div className="relative">
                            <Input
                                ref={busquedaRef}
                                placeholder="Buscar bebida, snack, toalla o bata… (F2)"
                                value={busqueda}
                                onChange={(e) => {
                                    setBusqueda(e.target.value);
                                    setResaltado(0);
                                }}
                                onKeyDown={onBusquedaKeyDown}
                                icon={<Search className="size-4 text-sauna-ink-muted" />}
                            />
                            {coincidencias.length > 0 && (
                                <div className="sombra-flotante absolute z-40 mt-1.5 w-full divide-y divide-sauna-border overflow-hidden rounded-card border border-sauna-border bg-sauna-elevated">
                                    {coincidencias.map((p: Producto, i: number) => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onMouseEnter={() => setResaltado(i)}
                                            onClick={() => agregarProducto(p)}
                                            className={`flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                                                i === resaltado ? 'bg-emerald-500/12' : 'hover:bg-sauna-control'
                                            }`}
                                        >
                                            <div className="flex min-w-0 items-center gap-2.5">
                                                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sauna-control text-sauna-accent">
                                                    <ShoppingBag className="size-4" />
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-bold text-sauna-ink">
                                                        {p.nombre}
                                                    </p>
                                                    <p className="text-[11px] font-medium uppercase text-sauna-ink-muted">
                                                        {p.tipo} · Stock: {p.stock ?? '∞'}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="shrink-0 text-sm font-black text-emerald-600 dark:text-emerald-400 cifras">
                                                S/ {precioDe(p).toFixed(2)}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {favoritos.length > 0 && (
                            <div className="space-y-2">
                                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sauna-ink-muted">
                                    <Zap className="size-3.5 text-amber-500" /> Acceso rápido de mostrador
                                </p>
                                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2">
                                    {favoritos.map((p: Producto) => (
                                        <motion.button
                                            key={p.id}
                                            type="button"
                                            whileHover={{ y: -1 }}
                                            whileTap={{ scale: 0.97 }}
                                            onClick={() => agregarProducto(p)}
                                            className="group flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-sauna-border bg-sauna-control/40 px-3 py-2 text-left transition-colors hover:border-emerald-500/50 hover:bg-emerald-500/10"
                                        >
                                            <div className="min-w-0">
                                                <span className="block truncate text-xs font-bold text-sauna-ink">
                                                    {p.nombre}
                                                </span>
                                                <span className="block text-[11px] font-black text-emerald-600 dark:text-emerald-400 cifras">
                                                    S/ {precioDe(p).toFixed(2)}
                                                </span>
                                            </div>
                                            <span className="grid size-6 shrink-0 place-items-center rounded-md bg-sauna-surface text-sauna-ink-muted transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                                                <Plus className="size-3.5" />
                                            </span>
                                        </motion.button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {consumos.length > 0 && (
                            <div className="divide-y divide-sauna-border overflow-hidden rounded-xl border border-sauna-border bg-sauna-control/30">
                                {consumos.map((c) => (
                                    <div key={c.producto_id} className="flex items-center gap-3 px-3.5 py-2.5">
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-semibold text-sauna-ink">{c.nombre}</p>
                                            <p className="text-[11px] text-sauna-ink-muted cifras">
                                                S/ {c.precio.toFixed(2)} c/u · {c.tipo}
                                            </p>
                                        </div>
                                        <span className="text-xs font-black text-sauna-ink cifras">
                                            S/ {(c.precio * c.cantidad).toFixed(2)}
                                        </span>
                                        <div className="flex items-center gap-1 rounded-lg border border-sauna-border bg-sauna-surface p-0.5">
                                            <button
                                                type="button"
                                                aria-label={`Quitar uno de ${c.nombre}`}
                                                onClick={() => cambiarCantidadItem(c.producto_id, -1)}
                                                className="grid size-6 cursor-pointer place-items-center rounded text-sauna-ink hover:bg-sauna-control"
                                            >
                                                <Minus className="size-3" />
                                            </button>
                                            <span className="w-6 text-center text-xs font-black cifras">
                                                {c.cantidad}
                                            </span>
                                            <button
                                                type="button"
                                                aria-label={`Agregar uno de ${c.nombre}`}
                                                onClick={() => cambiarCantidadItem(c.producto_id, 1)}
                                                className="grid size-6 cursor-pointer place-items-center rounded bg-emerald-600 text-white hover:bg-emerald-500"
                                            >
                                                <Plus className="size-3" />
                                            </button>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label={`Sacar ${c.nombre}`}
                                            onClick={() => quitarProducto(c.producto_id)}
                                            className="cursor-pointer rounded-md p-1 text-sauna-ink-muted hover:bg-sauna-danger-soft hover:text-sauna-danger"
                                        >
                                            <X className="size-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Panel>
                </div>

                {/* COLUMNA DERECHA: Comanda / Orden de Ingreso (Pegajosa desde arriba) */}
                <div ref={ticketRef} className="xl:sticky xl:top-[86px]">
                    <Panel className="overflow-hidden border-sauna-border">
                        {/* Cabecera del Ticket */}
                        <div className="border-b border-sauna-border bg-sauna-control/40 px-5 py-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="flex items-center gap-2 text-sm font-bold text-sauna-ink">
                                    <Receipt className="size-4 text-emerald-500" />
                                    Orden de Ingreso
                                </span>
                                <span className="rounded-full border border-sauna-border bg-sauna-surface px-2.5 py-0.5 text-xs font-bold text-sauna-ink-secondary cifras">
                                    {totalPax} {totalPax === 1 ? 'persona' : 'personas'}
                                </span>
                            </div>

                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="truncate font-semibold text-sauna-ink">
                                    {nombre.trim() || 'Cliente General'}
                                    {dni.length === 8 ? ` · DNI ${dni}` : ''}
                                </span>
                                <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-300">
                                    <Key className="size-3.5" />
                                    {esNumeracion
                                        ? `${llaveIds.length} ${llaveIds.length === 1 ? 'llave' : 'llaves'}`
                                        : `${llaves} ${llaves === 1 ? 'candado' : 'candados'}`}
                                </span>
                            </div>
                        </div>

                        <div className="space-y-4 p-5">
                            {/* Lista detallada en vivo */}
                            {lineasTarifa.length === 0 && consumos.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-sauna-border bg-sauna-control/30 px-4 py-6 text-center">
                                    <Users className="mx-auto mb-1.5 size-6 text-sauna-ink-muted opacity-60" />
                                    <p className="text-xs font-semibold text-sauna-ink-secondary">
                                        La orden está vacía
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-sauna-ink-muted">
                                        Selecciona al menos una tarifa o producto para activar la apertura.
                                    </p>
                                </div>
                            ) : (
                                <div className="max-h-56 space-y-2 overflow-y-auto pr-1 text-xs">
                                    {lineasTarifa.map(
                                        (l: { id: number; cantidad: number; categoria: string; subtotal: number }) => (
                                            <div key={`t-${l.id}`} className="flex items-center justify-between gap-2">
                                                <span className="truncate text-sauna-ink-secondary">
                                                    <strong className="text-sauna-ink cifras">{l.cantidad}×</strong>{' '}
                                                    {l.categoria}
                                                </span>
                                                <span className="font-bold text-sauna-ink cifras">
                                                    S/ {l.subtotal.toFixed(2)}
                                                </span>
                                            </div>
                                        )
                                    )}

                                    {consumos.map((c) => (
                                        <div
                                            key={`c-${c.producto_id}`}
                                            className="flex items-center justify-between gap-2"
                                        >
                                            <span className="truncate text-sauna-ink-secondary">
                                                <strong className="text-sauna-ink cifras">{c.cantidad}×</strong>{' '}
                                                {c.nombre}
                                            </span>
                                            <span className="font-bold text-sauna-ink cifras">
                                                S/ {(c.precio * c.cantidad).toFixed(2)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Total protagonista */}
                            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 p-4 text-white shadow-md shadow-emerald-900/20">
                                <Receipt className="pointer-events-none absolute -right-3 -bottom-3 size-24 text-white/10" />
                                <div className="flex items-baseline justify-between gap-2">
                                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-100">
                                        Total de la cuenta
                                    </span>
                                    <span className="text-[11px] font-medium text-emerald-100/85">
                                        {pagaAhora ? 'Con adelanto' : 'Cobro al salir'}
                                    </span>
                                </div>
                                <p className="mt-1 text-3xl font-black tracking-tight cifras">
                                    S/ {totalCuenta.toFixed(2)}
                                </p>
                                {pagaAhora && (
                                    <div className="mt-2 flex items-center justify-between border-t border-white/15 pt-2 text-xs text-emerald-50">
                                        <span>Adelanta ahora: S/ {adelanto.toFixed(2)}</span>
                                        <span className="font-bold">Saldo: S/ {saldo.toFixed(2)}</span>
                                    </div>
                                )}
                            </div>

                            {/* Adelanto opcional integrado en la comanda */}
                            <div className="rounded-xl border border-sauna-border bg-sauna-control/40">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setAdelantoAbierto((v) => {
                                            if (!v && !montoAdelanto) setMontoAdelanto(totalCuenta.toFixed(2));
                                            return !v;
                                        })
                                    }
                                    className="flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-bold text-sauna-ink hover:bg-sauna-control/80"
                                >
                                    <span className="flex items-center gap-2">
                                        <Wallet className="size-4 text-amber-500" />
                                        <span>Adelanto de pago en puerta</span>
                                        <kbd className="mono rounded border border-sauna-border bg-sauna-surface px-1.5 py-0.5 text-[10px] text-sauna-ink-muted">
                                            F8
                                        </kbd>
                                    </span>
                                    <ChevronDown
                                        className={`size-4 text-sauna-ink-muted transition-transform duration-150 ${
                                            adelantoAbierto ? 'rotate-180' : ''
                                        }`}
                                    />
                                </button>

                                <AnimatePresence>
                                    {adelantoAbierto && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            className="overflow-hidden border-t border-sauna-border"
                                        >
                                            <div className="space-y-3 p-3.5">
                                                <div className="grid grid-cols-2 gap-2">
                                                    {METODOS.map((m) => {
                                                        const MetodoIcon = m.icon;
                                                        const seleccionado = metodo === m.campo;
                                                        const esYape = m.campo === 'monto_yape';
                                                        return (
                                                            <button
                                                                key={m.campo}
                                                                type="button"
                                                                onClick={() => setMetodo(m.campo)}
                                                                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-bold transition-colors ${
                                                                    seleccionado
                                                                        ? esYape
                                                                            ? 'border-purple-500 bg-purple-600 text-white'
                                                                            : 'border-emerald-500 bg-emerald-600 text-white'
                                                                        : 'border-sauna-border bg-sauna-surface text-sauna-ink-secondary hover:text-sauna-ink'
                                                                }`}
                                                            >
                                                                <MetodoIcon className="size-4 shrink-0" />
                                                                <span>{m.label}</span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>

                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setMontoAdelanto(totalCuenta.toFixed(2))}
                                                        className="cursor-pointer rounded-lg border border-sauna-border bg-sauna-surface px-2.5 py-1.5 text-[11px] font-bold text-sauna-ink hover:border-emerald-500 cifras"
                                                    >
                                                        Todo (S/ {totalCuenta.toFixed(2)})
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setMontoAdelanto(totalPersonas.toFixed(2))}
                                                        className="cursor-pointer rounded-lg border border-sauna-border bg-sauna-surface px-2.5 py-1.5 text-[11px] font-bold text-sauna-ink hover:border-emerald-500 cifras"
                                                    >
                                                        Entradas (S/ {totalPersonas.toFixed(2)})
                                                    </button>
                                                </div>

                                                <div className="relative">
                                                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-bold text-sauna-ink-muted">
                                                        S/
                                                    </span>
                                                    <input
                                                        inputMode="decimal"
                                                        placeholder="Monto a adelantar"
                                                        value={montoAdelanto}
                                                        onChange={(e) =>
                                                            setMontoAdelanto(e.target.value.replace(/[^0-9.]/g, ''))
                                                        }
                                                        onFocus={(e) => e.target.select()}
                                                        className="h-10 w-full rounded-lg border border-sauna-border-strong bg-sauna-surface pr-3 pl-8 text-sm font-black text-sauna-ink outline-none focus:border-sauna-green cifras"
                                                    />
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {reserva && (
                                <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-2.5 text-xs text-amber-800 dark:text-amber-200">
                                    El servicio reservado se vinculará automáticamente al confirmar la apertura.
                                </p>
                            )}

                            {/* Único botón principal de apertura en el DOM */}
                            <motion.button
                                type="button"
                                whileHover={{ scale: puedeRegistrar ? 1.01 : 1 }}
                                whileTap={{ scale: puedeRegistrar ? 0.98 : 1 }}
                                onClick={registrar}
                                disabled={!puedeRegistrar}
                                className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-all ${
                                    !puedeRegistrar
                                        ? 'cursor-not-allowed border border-sauna-border bg-sauna-control text-sauna-ink-muted'
                                        : 'cursor-pointer accion-principal bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/25 hover:brightness-105'
                                }`}
                            >
                                {enviando ? (
                                    <>
                                        <Spinner size="sm" />
                                        <span>Abriendo cuenta…</span>
                                    </>
                                ) : (
                                    <>
                                        <span>
                                            {pagaAhora
                                                ? `Abrir cuenta + Cobrar S/ ${adelanto.toFixed(2)}`
                                                : 'Enter · Abrir cuenta'}
                                        </span>
                                        <ArrowRight className="size-4" />
                                    </>
                                )}
                            </motion.button>
                        </div>
                    </Panel>
                </div>
            </div>

            {/* Resumen móvil rápido (solo en pantallas pequeñas, sin duplicar el botón Abrir cuenta) */}
            {(totalPax > 0 || consumos.length > 0) && (
                <div className="fixed right-20 bottom-20 left-4 z-30 lg:right-24 lg:bottom-4 lg:left-[282px] xl:hidden">
                    <button
                        type="button"
                        onClick={() => ticketRef.current?.scrollIntoView({ behavior: 'smooth' })}
                        className="flex w-full items-center justify-between rounded-xl border border-emerald-400/40 bg-emerald-700 px-4 py-3 text-left text-white shadow-xl"
                    >
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-100">
                                Orden lista · {totalPax} pax
                            </p>
                            <p className="text-base font-black cifras">S/ {totalCuenta.toFixed(2)}</p>
                        </div>
                        <span className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold">
                            Ir a confirmar ↓
                        </span>
                    </button>
                </div>
            )}
        </div>
    );
}
