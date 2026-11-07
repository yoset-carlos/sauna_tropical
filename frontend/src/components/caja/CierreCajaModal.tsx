// frontend/src/components/caja/CierreCajaModal.tsx
import { useState } from 'react';
import { Modal, Button, Input, Badge } from '../ui';
import { DollarSign, MessageSquare, AlertCircle, CheckCircle2, Eye, Lock } from 'lucide-react';
import api from '../../api/axios.config';
import axios from 'axios';
import toast from 'react-hot-toast';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    sesionActual: unknown;
}

interface ApiErrorEnvelope {
    error?: {
        message?: string;
    };
}

const mensajeApi = (error: unknown, fallback: string) =>
    axios.isAxiosError<ApiErrorEnvelope>(error)
        ? error.response?.data?.error?.message || error.message || fallback
        : error instanceof Error
          ? error.message
          : fallback;

interface Conteo {
    monto_contado: number;
    monto_esperado: number;
    diferencia: number;
    ya_registrado: boolean;
    detalle: {
        monto_inicial: number;
        ventas_efectivo: number;
        ventas_yape: number;
        ingresos_efectivo: number;
        egresos: number;
    };
}

/**
 * Cierre de caja EN DOS PASOS, con el recuento anclado en el servidor.
 *
 * Antes este modal enseñaba «MONTO ESPERADO EN EFECTIVO» justo encima de la
 * casilla donde el cajero teclea lo que ha contado. El análisis de las 50
 * sesiones cerradas dejó claro a dónde llevaba eso: ninguna cuadraba con el
 * efectivo físico y 28 coincidían al céntimo con la cifra que mostraba la
 * pantalla, Yape incluido. Es decir, el importe no se contaba: se copiaba.
 *
 * Ahora el orden se invierte:
 *
 *   Paso 1 · CONTAR    solo la casilla. Ni esperado, ni ventas, ni fondo: nada
 *                      que permita deducir el número «correcto». Al continuar se
 *                      manda a `POST /caja/contar`, que lo GRABA.
 *   Paso 2 · RESULTADO el servidor devuelve el desglose y la diferencia.
 *
 * La clave está en que el recuento se graba en el paso 1. Cancelar aquí y volver
 * a empezar ya no sirve de nada mientras el libro de caja sea el mismo. Si luego
 * entra una venta o movimiento, el servidor invalida esa foto y exige un nuevo
 * conteo. Si el libro no cambió y hubo un error al contar, un administrador lo
 * libera con `/caja/reabrir-conteo`.
 */
export function CierreCajaModal({ isOpen, onClose, onSuccess, sesionActual }: Props) {
    const [montoFinal, setMontoFinal] = useState('');
    const [notas, setNotas] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [paso, setPaso] = useState<'contar' | 'resultado'>('contar');
    const [conteo, setConteo] = useState<Conteo | null>(null);

    if (!sesionActual) return null;

    const normalizedMontoFinal = montoFinal.replace(',', '.');
    const tecleado = parseFloat(normalizedMontoFinal);
    const montoValido = montoFinal !== '' && !Number.isNaN(tecleado) && tecleado >= 0;

    // En el paso 2 todo sale del servidor, nunca de un cálculo local: es lo que
    // garantiza que el cajero vea exactamente lo que quedará registrado.
    const contado = conteo?.monto_contado ?? 0;
    const montoEsperado = conteo?.monto_esperado ?? 0;
    const diferencia = conteo?.diferencia ?? 0;
    const hasDiferencia = Math.abs(diferencia) > 0.01;

    const cerrarYLimpiar = () => {
        setPaso('contar');
        setMontoFinal('');
        setNotas('');
        setConteo(null);
        onClose();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Paso 1 → 2: se GRABA el recuento y el servidor devuelve el resultado.
        if (paso === 'contar') {
            if (!montoValido) return;
            setIsLoading(true);
            try {
                const { data } = await api.post('/caja/contar', { monto_contado: tecleado });
                setConteo(data.data);
                setPaso('resultado');
            } catch (error: unknown) {
                console.error('Error al registrar el conteo:', error);
                toast.error(mensajeApi(error, 'No se pudo registrar el conteo. Vuelve a intentarlo.'));
            } finally {
                setIsLoading(false);
            }
            return;
        }

        setIsLoading(true);
        try {
            // Sin `monto_final`: el servidor usa el recuento que ya tiene grabado.
            await api.post('/caja/cerrar', { notas_cierre: notas });
            onSuccess();
            cerrarYLimpiar();
        } catch (error: unknown) {
            console.error('Error al cerrar caja:', error);
            toast.error(mensajeApi(error, 'No se pudo cerrar la caja. El conteo registrado se conserva.'));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={cerrarYLimpiar} title="Cerrar sesión de caja">
            <form onSubmit={handleSubmit} className="space-y-5">
                {paso === 'contar' ? (
                    <>
                        <div className="p-4 sm:p-5 bg-sauna-control rounded-card border border-sauna-border">
                            <p className="text-sm font-bold text-sauna-ink mb-1">Cuente el efectivo del cajón</p>
                            <p className="text-xs text-sauna-ink-secondary leading-relaxed">
                                Anote solo los billetes y monedas que tiene físicamente. Los cobros por
                                Yape no se cuentan aquí. Al continuar verá si cuadra.
                            </p>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-bold text-sauna-ink-secondary flex items-center gap-2">
                                <DollarSign className="w-4 h-4" />
                                Efectivo contado
                            </label>
                            <Input
                                type="text"
                                inputMode="decimal"
                                placeholder="0.00"
                                value={montoFinal}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    if (/^[0-9.,]*$/.test(val)) setMontoFinal(val);
                                }}
                                className="cifras text-xl font-bold"
                                required
                                autoFocus
                            />
                        </div>
                    </>
                ) : (
                    <>
                        {conteo?.ya_registrado && (
                            <div className="p-4 rounded-card border-2 border-sauna-warning/20 bg-sauna-warning-soft">
                                <p className="text-sm font-bold text-sauna-warning mb-1">
                                    Este conteo ya estaba registrado
                                </p>
                                <p className="text-xs text-sauna-warning leading-relaxed">
                                    Se guardó la primera vez que contó y no se puede rehacer. Si se
                                    equivocó al teclear, pida a un administrador que reabra el conteo.
                                </p>
                            </div>
                        )}

                        <div className="p-4 rounded-card border-2 border-sauna-border bg-sauna-control flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                                <Lock className="w-4 h-4 text-sauna-ink-secondary shrink-0" />
                                <p className="text-xs font-bold text-sauna-ink-secondary uppercase tracking-wide truncate">
                                    Efectivo contado
                                </p>
                            </div>
                            <p className="cifras shrink-0 font-mono text-xl font-bold text-sauna-ink">
                                S/ {contado.toFixed(2)}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="rounded-card bg-sauna-control p-3 ring-1 ring-sauna-border">
                                <p className="text-xs font-bold text-sauna-ink-secondary uppercase">Fondo Inicial</p>
                                <p className="text-lg sm:text-xl font-bold text-sauna-ink">
                                    S/ {(conteo?.detalle.monto_inicial ?? 0).toFixed(2)}
                                </p>
                            </div>
                            <div className="rounded-card bg-sauna-control p-3 ring-1 ring-sauna-border">
                                <p className="text-xs font-bold text-sauna-ink-secondary uppercase">Ventas en efectivo</p>
                                <p className="text-lg sm:text-xl font-bold text-sauna-green">
                                    S/ {(conteo?.detalle.ventas_efectivo ?? 0).toFixed(2)}
                                </p>
                            </div>
                        </div>

                        <div className="rounded-card bg-sauna-green-soft p-4 ring-1 ring-sauna-green/20">
                            <p className="mb-1 flex items-center gap-2 text-sm font-bold text-sauna-green">
                                <Eye className="w-4 h-4" />
                                Debería haber en el cajón
                            </p>
                            <p className="cifras font-mono text-2xl font-bold text-sauna-green">
                                S/ {montoEsperado.toFixed(2)}
                            </p>
                        </div>

                        <div
                            className={`p-4 rounded-xl flex items-center justify-between gap-3 ${
                                hasDiferencia ? 'bg-sauna-danger-soft border border-sauna-danger/20' : 'bg-sauna-green-soft border border-sauna-green/20'
                            }`}
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                {hasDiferencia ? (
                                    <AlertCircle className="w-5 h-5 text-sauna-danger shrink-0" />
                                ) : (
                                    <CheckCircle2 className="w-5 h-5 text-sauna-green shrink-0" />
                                )}
                                <div className="min-w-0">
                                    <p className={`text-sm font-bold ${hasDiferencia ? 'text-sauna-danger' : 'text-sauna-green'}`}>
                                        {hasDiferencia
                                            ? diferencia < 0 ? 'Falta dinero' : 'Sobra dinero'
                                            : 'Caja Cuadrada'}
                                    </p>
                                    <p className={`text-xs ${hasDiferencia ? 'text-sauna-danger' : 'text-sauna-green'}`}>
                                        {hasDiferencia ? 'Explique la diferencia abajo' : 'Todo en orden'}
                                    </p>
                                </div>
                            </div>
                            <Badge variant={hasDiferencia ? 'error' : 'success'} className="text-lg px-3 py-1 shrink-0">
                                S/ {diferencia.toFixed(2)}
                            </Badge>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-bold text-sauna-ink-secondary flex items-center gap-2">
                                <MessageSquare className="w-4 h-4" />
                                Notas de Cierre {hasDiferencia && <span className="text-sauna-danger font-black">*</span>}
                            </label>
                            <textarea
                                className="w-full rounded-control bg-sauna-control p-3 text-base font-medium text-sauna-ink ring-1 ring-sauna-border-strong outline-none focus:ring-2 focus:ring-sauna-green sm:text-sm"
                                rows={3}
                                placeholder="Explique cualquier diferencia o detalle de la jornada..."
                                value={notas}
                                onChange={(e) => setNotas(e.target.value)}
                                required={hasDiferencia}
                                autoFocus={hasDiferencia}
                            />
                        </div>
                    </>
                )}

                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                    <Button
                        type="button"
                        variant="secondary"
                        className="sm:min-w-28"
                        onClick={cerrarYLimpiar}
                        disabled={isLoading}
                    >
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        className="sm:min-w-36"
                        isLoading={isLoading}
                        disabled={paso === 'contar' && !montoValido}
                    >
                        {paso === 'contar' ? 'Continuar' : 'Confirmar cierre'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
