// frontend/src/pages/ActiveAccountsPage.tsx
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
    Plus,
    CreditCard,
    Key,
    Users,
    FileText,
    CheckCircle,
    Trash2,
    UsersRound,
} from 'lucide-react';
import { Button, Input, Spinner } from '../components/ui';
import { ConsumoModal } from '../components/cuentas/ConsumoModal';
import { CheckoutModal } from '../components/cuentas/CheckoutModal';
import api from '../api/axios.config';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ServicioTimer } from '../components/timers/ServicioTimer';
import { ExtenderTiempoModal } from '../components/timers/ExtenderTiempoModal';
import { AddPersonasModal } from '../components/ingresos/AddPersonasModal';
import { DetalleIngresoModal } from '../components/ingresos/DetalleIngresoModal';
import { useAuthStore } from '../store/useAuthStore';
import { useEsAdmin } from '../hooks/useEsAdmin';
import { useConfirmacion } from '../components/ui';

/** Margen con el que el backend da una cuenta por saldada (ver `getActivos`). */
const MARGEN_SALDADO = 1.0;

type Resumen = { total: number; pagado: number; saldo: number; saldado: boolean };

/**
 * Saldo real de una cuenta.
 *
 * `total_pagado_calculado` lo calcula el endpoint como
 * `COALESCE(monto_pagado_inicio, 0)`, así que un adelanto PARCIAL llega aquí con
 * su importe exacto.
 *
 * Antes esta función subía `pagado` hasta cubrir `subtotal_acceso` cuando
 * `pagado_inicio` valía 1, para tapar registros viejos con el monto en cero. Ese
 * parche hacía indistinguible un adelanto parcial de un pago completo: quien
 * adelantaba S/20 de S/38 aparecía como saldado. Los datos se corrigieron de una
 * vez con `api/tools/backfill_monto_pagado_inicio.php` y el parche se retiró.
 */
const resumenDe = (item: any): Resumen => {
    const total = parseFloat(item.total || 0) || 0;
    const pagado = parseFloat(item.total_pagado_calculado ?? item.monto_pagado_inicio ?? 0) || 0;
    const saldo = Math.max(0, total - pagado);
    return { total, pagado, saldo, saldado: saldo < MARGEN_SALDADO };
};

/** "1h 05m" desde la hora de ingreso. */
const transcurrido = (desde: string): string => {
    const ms = Date.now() - new Date(desde).getTime();
    if (!Number.isFinite(ms) || ms < 0) return '0m';
    const h = Math.floor(ms / 3_600_000);
    const m = Math.floor((ms % 3_600_000) / 60_000);
    return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
};

/**
 * La cuenta recién abierta va primero.
 *
 * El endpoint ya las devuelve en este orden, pero la lista se repinta con datos
 * de tres sitios —consulta, precarga del menú e invalidaciones tras cobrar o
 * anotar consumo—, y aquí queda fijado para que el orden no dependa de cuál de
 * ellos llegó último. `Date.parse` sobre el `DATETIME` de MySQL puede no
 * resolver en todos los navegadores: cuando no resuelve, manda el `id`, que es
 * creciente y sirve igual de desempate entre dos cuentas del mismo segundo.
 */
const masRecientePrimero = (a: any, b: any): number => {
    const ta = Date.parse(a.fecha_ingreso);
    const tb = Date.parse(b.fecha_ingreso);
    if (Number.isFinite(ta) && Number.isFinite(tb) && ta !== tb) return tb - ta;
    return Number(b.id) - Number(a.id);
};

function AccountTimers({ ingresoId, onExtend }: { ingresoId: number, onExtend: (timer: any) => void }) {
    const { data: timers, isLoading } = useQuery({
        queryKey: ['timers', ingresoId],
        queryFn: async () => {
            const res = await api.get(`/ingresos/timers?ingreso_id=${ingresoId}`);
            return res.data.data;
        },
        refetchInterval: 5000,
    });

    if (isLoading || !timers || timers.length === 0) return null;

    return (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-sauna-border">
            {timers.map((timer: any) => (
                <ServicioTimer
                    key={timer.consumo_id}
                    consumoId={timer.consumo_id}
                    showLabel={true}
                    onClick={() => onExtend(timer)}
                />
            ))}
        </div>
    );
}

/**
 * Card de una cuenta abierta.
 *
 * Es el MISMO componente para los tres casos (sin pagar, adelanto parcial y
 * saldada): lo único que cambia es el saldo. Antes había tres bloques de JSX
 * casi idénticos repartidos por la página, cada uno con su propio cálculo.
 *
 * No usa `Card`: su `p-4 md:p-6` solo se anulaba pasando `p-0`, que gana por
 * orden en el CSS generado y no por especificidad, y de paso desactivaba el
 * wrapper interno. Un contenedor propio, como el `Panel` de Nuevo Ingreso.
 */
function CuentaCard({
    item, isCocina, esAdmin, isAnulando, onDetalle, onAnular, onConsumo, onPersonas, onCobrar, onExtenderTimer,
}: {
    item: any; isCocina: boolean; esAdmin: boolean; isAnulando: boolean;
    onDetalle: () => void; onAnular: () => void; onConsumo: () => void;
    onPersonas: () => void; onCobrar: () => void; onExtenderTimer: (timer: any) => void;
}) {
    const { total, pagado, saldo, saldado } = resumenDe(item);

    return (
        <article className="rounded-card border border-sauna-border bg-sauna-surface shadow-sm hover:border-sauna-green hover:shadow-md transition-colors overflow-hidden flex flex-col">

            {/* Identidad: el nombre manda, el código baja al pie */}
            <div className="px-4 pt-3.5 pb-3 space-y-2">
                <div className="flex items-start gap-2">
                    <h3 className="flex-1 min-w-0 text-base font-bold text-sauna-ink leading-snug truncate">
                        {item.cliente_nombre || 'Cliente general'}
                    </h3>
                    <span className="shrink-0 flex items-center gap-1.5 text-xs text-sauna-ink-muted tabular-nums pt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-sauna-green" />
                        {transcurrido(item.fecha_ingreso)}
                    </span>
                    {esAdmin && (
                        <button
                            onClick={onAnular}
                            disabled={isAnulando}
                            title="Eliminar registro por error"
                            aria-label="Eliminar registro por error"
                            className="shrink-0 -mt-1.5 -mr-2 min-w-10 min-h-10 flex items-center justify-center rounded-control text-sauna-ink-muted hover:bg-sauna-danger-soft hover:text-sauna-danger transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                        >
                            {isAnulando ? <Spinner size="sm" /> : <Trash2 className="w-4 h-4" />}
                        </button>
                    )}
                </div>

                {!isCocina && (
                    <div className="flex items-center gap-3 text-xs text-sauna-ink-secondary">
                        <span className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-sauna-ink-muted" />
                            <span className="font-medium tabular-nums">{item.total_personas}</span>
                        </span>
                        <span className="flex items-center gap-1.5">
                            <Key className="w-3.5 h-3.5 text-sauna-ink-muted" />
                            <span className="font-medium tabular-nums">{item.llaves_entregadas}</span>
                        </span>
                        <span className="ml-auto tabular-nums text-sauna-ink-muted">
                            {format(new Date(item.fecha_ingreso), 'HH:mm', { locale: es })}
                        </span>
                    </div>
                )}
            </div>

            {!isCocina && (
                <div className="px-4 pb-3">
                    {/*
                     * Una sola cifra cuando no hay adelanto, que es el 99 % de las
                     * cuentas. El desglose repetía el mismo importe dos veces con
                     * dos etiquetas distintas.
                     */}
                    <div className={`rounded-xl border px-3 py-2.5 ${saldado
                        ? 'border-sauna-green/20 bg-sauna-green-soft/60'
                        : 'border-sauna-danger/20 bg-sauna-danger-soft/60'}`}>

                        {pagado > 0 && !saldado && (
                            <div className="space-y-1 pb-2 mb-2 border-b border-sauna-danger/20 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-sauna-ink-secondary">Cuenta</span>
                                    <span className="font-medium text-sauna-ink-secondary tabular-nums">S/ {total.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-sauna-green">Adelanto</span>
                                    <span className="font-medium text-sauna-green tabular-nums">− S/ {pagado.toFixed(2)}</span>
                                </div>
                            </div>
                        )}

                        <div className="flex items-baseline justify-between gap-2">
                            <span className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] ${saldado ? 'text-sauna-green' : 'text-sauna-danger'}`}>
                                {saldado && <CheckCircle className="w-3.5 h-3.5" />}
                                {saldado ? 'Pagada' : 'Debe'}
                            </span>
                            <span className={`text-xl font-bold tabular-nums ${saldado ? 'text-sauna-green' : 'text-sauna-danger'}`}>
                                S/ {saldo.toFixed(2)}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Fuera del bloque de importes: cocina no ve el dinero pero sí los
                tiempos de los servicios, como hasta ahora. */}
            <div className="px-4 pb-3 empty:hidden">
                <AccountTimers ingresoId={item.id} onExtend={onExtenderTimer} />
            </div>

            <div className={`mt-auto px-3 py-2.5 border-t border-sauna-border bg-sauna-control/60 gap-2 ${isCocina ? 'flex justify-center' : 'grid grid-cols-3'}`}>
                <Button
                    variant="secondary"
                    size="sm"
                    icon={<Plus className="w-3.5 h-3.5" />}
                    onClick={onConsumo}
                    className={`text-xs py-2 px-0 ${isCocina ? 'w-full' : ''}`}
                >
                    Consumo
                </Button>
                {!isCocina && (
                    <>
                        {/* `AddPersonasModal` sube Y baja cantidades desde siempre, pero
                            el botón se llamaba «+ Persona» y nadie usaba el menos. */}
                        <Button
                            variant="secondary"
                            size="sm"
                            icon={<UsersRound className="w-3.5 h-3.5" />}
                            onClick={onPersonas}
                            className="text-xs py-2 px-0"
                        >
                            Personas
                        </Button>
                        {/* El botón dice el importe real: cuando no queda deuda, lo
                            único que falta es recoger la llave. */}
                        <Button
                            variant="primary"
                            size="sm"
                            icon={saldado ? <CheckCircle className="w-3.5 h-3.5" /> : <CreditCard className="w-3.5 h-3.5" />}
                            onClick={onCobrar}
                            className="text-xs py-2 px-0"
                        >
                            {saldado ? 'Cerrar' : `Cobrar ${saldo.toFixed(2)}`}
                        </Button>
                    </>
                )}
            </div>

            <div className="px-4 py-2 border-t border-sauna-border flex items-center justify-between gap-2">
                <span className="text-xs text-sauna-ink-muted tabular-nums truncate">{item.codigo}</span>
                <button
                    onClick={onDetalle}
                    className="shrink-0 text-xs font-medium text-sauna-ink-secondary hover:text-sauna-green transition-colors"
                >
                    Detalle
                </button>
            </div>
        </article>
    );
}

export default function ActiveAccountsPage() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedIngreso, setSelectedIngreso] = useState<number | null>(null);
    const [selectedCheckout, setSelectedCheckout] = useState<any | null>(null);
    const [selectedAddPersonas, setSelectedAddPersonas] = useState<any | null>(null);
    const [selectedDetalle, setSelectedDetalle] = useState<number | null>(null);
    const [extendingTimer, setExtendingTimer] = useState<any | null>(null);
    const [isAnulando, setIsAnulando] = useState<number | null>(null);
    const { currentRole } = useAuthStore();
    const isCocina = currentRole?.nombre?.toUpperCase() === 'COCINA';
    const esAdmin = useEsAdmin();
    const confirmar = useConfirmacion();

    const { data: activos, isLoading, refetch } = useQuery({
        queryKey: ['activos'],
        queryFn: async () => {
            const res = await api.get('/ingresos/activos');
            return res.data.data;
        },
        refetchInterval: 15000,
    });

    const handleAnular = async (id: number) => {
        if (!esAdmin) return;

        const { ok, motivo } = await confirmar({
            titulo: 'Anular esta cuenta',
            descripcion:
                'Se restaura el stock de lo consumido y la cuenta desaparece de cuentas activas. '
                + 'Es para entradas registradas por error, no para clientes que se van.',
            tono: 'peligro',
            textoConfirmar: 'Anular cuenta',
            motivo: 'obligatorio',
        });
        if (!ok) return;

        setIsAnulando(id);
        try {
            await api.post('/ingresos/anular', { id, motivo });
            toast.success('Ingreso eliminado correctamente');
            refetch();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error al eliminar ingreso');
        } finally {
            setIsAnulando(null);
        }
    };

    // `filter` ya devuelve un array nuevo: el `sort` no toca la caché de la consulta.
    const filteredActivos = useMemo(() => (activos || []).filter((a: any) =>
        a.cliente_nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.codigo?.toLowerCase().includes(searchTerm.toLowerCase())
    ).sort(masRecientePrimero), [activos, searchTerm]);

    /*
     * UNA sola lista. Antes había una segunda pestaña, "Salidas / Devoluciones",
     * con las cuentas en `PENDIENTE_DEVOLUCION`: cobradas pero con la llave o una
     * prenda sin devolver.
     *
     * Estaba SIEMPRE vacía. `getActivos` filtra por `fecha_ingreso >= NOW() - 24h`
     * y en toda la historia de la base hay UN registro en ese estado (de 1.714),
     * de marzo de 2026, muy fuera de la ventana. Encima el camino que lo creaba
     * cobraba dos veces —cuatro clientes pagaron el doble— y se cerró en
     * `BoletasController::processCheckout`.
     *
     * Ese estado ya no se produce, así que no hace falta separar nada: la deuda
     * se lee en cada card.
     */
    const porCobrar = useMemo(
        () => filteredActivos.reduce((sum: number, a: any) => sum + resumenDe(a).saldo, 0),
        [filteredActivos]
    );

    const propsDeCard = (item: any) => ({
        item,
        isCocina,
        esAdmin,
        isAnulando: isAnulando === item.id,
        onDetalle: () => setSelectedDetalle(item.id),
        onAnular: () => handleAnular(item.id),
        onConsumo: () => setSelectedIngreso(item.id),
        onPersonas: () => setSelectedAddPersonas(item),
        onCobrar: () => setSelectedCheckout(item),
        onExtenderTimer: (timer: any) => setExtendingTimer(timer),
    });

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl md:text-2xl font-bold text-sauna-ink tracking-tight">
                        Cuentas abiertas
                        {filteredActivos.length > 0 && (
                            <span className="ml-2 text-sauna-ink-muted tabular-nums font-semibold">{filteredActivos.length}</span>
                        )}
                    </h1>
                    <p className="text-sm text-sauna-ink-secondary">
                        Se cobran al salir · <span className="font-semibold text-sauna-ink-secondary tabular-nums">S/ {porCobrar.toFixed(2)}</span> por cobrar
                    </p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <Input
                        placeholder="Buscar por cliente..."
                        className="w-full md:w-80"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <Button
                        variant="secondary"
                        icon={<FileText className="w-5 h-5" />}
                        onClick={() => navigate('/ingresos/historial')}
                        className="bg-sauna-surface border-sauna-border"
                    >
                        Ventas y comprobantes
                    </Button>
                    <Button icon={<Plus className="w-5 h-5" />} onClick={() => navigate('/ingresos/nuevo')}>
                        Nuevo Ingreso
                    </Button>
                </div>
            </div>

            {isLoading ? (
                <div className="h-96 flex items-center justify-center"><Spinner size="lg" /></div>
            ) : filteredActivos.length === 0 ? (
                <div className="py-20 text-center border-2 border-dashed border-sauna-border rounded-card bg-sauna-control/50">
                    <div className="inline-flex p-4 rounded-full bg-sauna-control text-sauna-ink-muted mb-4">
                        <CheckCircle className="w-7 h-7" />
                    </div>
                    <p className="text-sauna-ink-secondary font-medium">
                        {searchTerm ? 'Ninguna cuenta coincide con la búsqueda' : 'No hay cuentas abiertas'}
                    </p>
                    <p className="text-sm text-sauna-ink-muted mt-1">
                        {searchTerm ? 'Prueba con otro nombre o código.' : 'Abre una desde Nuevo Ingreso.'}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredActivos.map((item: any) => (
                        <CuentaCard key={item.id} {...propsDeCard(item)} />
                    ))}
                </div>
            )}

            {selectedIngreso && (
                <ConsumoModal ingresoId={selectedIngreso} onClose={() => {
                    setSelectedIngreso(null);
                    refetch();
                    queryClient.invalidateQueries({ queryKey: ['timers'] });
                }} />
            )}

            {selectedCheckout && (
                <CheckoutModal ingreso={selectedCheckout} onClose={() => setSelectedCheckout(null)} />
            )}

            {selectedAddPersonas && (
                <AddPersonasModal
                    isOpen={true}
                    onClose={() => setSelectedAddPersonas(null)}
                    ingresoId={selectedAddPersonas.id}
                    currentData={selectedAddPersonas}
                    onSuccess={() => setSelectedAddPersonas(null)}
                />
            )}

            {selectedDetalle && (
                <DetalleIngresoModal
                    ingresoId={selectedDetalle}
                    isOpen={true}
                    onClose={() => setSelectedDetalle(null)}
                />
            )}

            {extendingTimer && (
                <ExtenderTiempoModal
                    consumoId={extendingTimer.consumo_id}
                    servicioNombre={extendingTimer.producto_nombre}
                    onClose={() => setExtendingTimer(null)}
                />
            )}
        </div>
    );
}

