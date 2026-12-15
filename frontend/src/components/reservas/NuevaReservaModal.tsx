import type { ErrorApi } from '../../api/error';
const TIPOS_PERMITIDOS_RESERVA = ['JACUZZI', 'SAUNA_FAMILIAR', 'SAUNA_PAREJA', 'DUCHA', 'SILLON'];
import { useState, useEffect } from 'react';
import { Modal, Button, Input } from '../ui';
import {
    User as UserIcon,
    AlertCircle as AlertIcon,
    Clock as ClockIcon,
    Target as TargetIcon,
    CheckCircle2,
    Key as KeyIcon
} from 'lucide-react';
import api from '../../api/axios.config';
import { format } from 'date-fns';
import { CustomerSelector } from '../ingresos/CustomerSelector';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/useAuthStore';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    initialDate?: Date;
    initialRecursoId?: string;
    initialHora?: string;
    onSuccess: () => void;
}

export function NuevaReservaModal({ isOpen, onClose, initialDate, initialRecursoId, initialHora, onSuccess }: Props) {
    const [isLoading, setIsLoading] = useState(false);
    const [recursos, setRecursos] = useState<{id:number;nombre:string;tipo:string;precio:number;duracion_minutos:number;duracion_default:number;capacidad_maxima:number}[]>([]);
    const [error, setError] = useState<string | null>(null);

    const [isTemporal, setIsTemporal] = useState(false);
    const [nombreTemporal, setNombreTemporal] = useState('');
    const [dniManual, setDniManual] = useState('');
    const [telefonoTemporal, setTelefonoTemporal] = useState('');

    const [formData, setFormData] = useState({
        cliente_id: '',
        recurso_id: initialRecursoId || '',
        fecha: format(initialDate || new Date(), 'yyyy-MM-dd'),
        hora_inicio: initialHora || '10:00',
        duracion_minutos: '90',
        adelanto: '0',
        adelanto_metodo: 'EFECTIVO',
        estado: 'PENDIENTE',
        notas: '',
        precio_total: 0
    });

    const [selectedCliente, setSelectedCliente] = useState<unknown>(null);

    // Check-in inmediato
    const [immediateCheckIn, setImmediateCheckIn] = useState(false);
    const [llavesEntregadas, setLlavesEntregadas] = useState('1');
    const [montoEfectivo, setMontoEfectivo] = useState('');
    const [montoYape, setMontoYape] = useState('');

    // SILLON Pax State
    const [sillonPax, setSillonPax] = useState<1 | 2>(1);


    // Tipos de recursos permitidos para reservas


    // Activar check-in inmediato por defecto si es hoy
    // Activar check-in inmediato por defecto si es hoy - DESACTIVADO POR PETICIÓN DE FLUJO 
    // Ahora el usuario debe elegir explícitamente si quiere ingresar ya o solo reservar
    /*
    useEffect(() => {
        if (esHoy) {
            setImmediateCheckIn(true);
        } else {
            setImmediateCheckIn(false);
        }
    }, [formData.fecha]);
    */

    // Cargar recursos al abrir
    useEffect(() => {
        api.get('/recursos').then(res => {
            const allRecursos = res.data.data;
            // Filtrar solo los recursos permitidos para reservas
            const list = allRecursos.filter((r: { tipo: string }) =>
                TIPOS_PERMITIDOS_RESERVA.includes(r.tipo)
            );
            setRecursos(list);

            // Si hay un recurso inicial, establecer su precio y duración
            if (initialRecursoId) {
                const r = list.find((item: { id: number }) => String(item.id) === initialRecursoId);
                if (r) {
                    setFormData(prev => ({
                        ...prev,
                        duracion_minutos: String(r.duracion_default),
                        precio_total: parseFloat(String(r.precio))
                    }));
                }
            }
        });
    }, [initialRecursoId]);



    useEffect(() => {
        if (!formData.recurso_id) return;
        const recurso = recursos.find(r => String(r.id) === formData.recurso_id);
        if (recurso) {
            let basePrice = parseFloat(String(recurso.precio));

            // Especial para SILLON
            if (recurso.tipo === 'SILLON') {
                basePrice = sillonPax === 1 ? 8.00 : 15.00;
            }

            setFormData(prev => ({
                ...prev,
                duracion_minutos: String(recurso.duracion_default),
                precio_total: basePrice
            }));
        }
    }, [formData.recurso_id, recursos, sillonPax]);



    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const payload: Record<string, unknown> = {
            ...formData,
            duracion_minutos: parseInt(formData.duracion_minutos.toString()) || 0,
            adelanto: parseFloat(formData.adelanto.toString().replace(',', '.')) || 0,
            estado: 'PENDIENTE',
            creado_por: useAuthStore.getState().user?.id || 1
        };

        if (immediateCheckIn) {
            payload.immediate_checkin = {
                monto_efectivo: parseFloat(montoEfectivo.replace(',', '.')) || 0,
                monto_yape: parseFloat(montoYape.replace(',', '.')) || 0,
                llaves_entregadas: parseInt(String(llavesEntregadas)) || 0
            };
        }

        if (isTemporal) {
            if (!nombreTemporal) {
                setError('El nombre es requerido');
                return;
            }
            payload.cliente_id = '';
            payload.nombre_temporal = nombreTemporal;
            payload.telefono_contacto = telefonoTemporal;
            payload.cliente_dni = dniManual || null;
        } else {
            if (!formData.cliente_id) {
                setError('Debe seleccionar un cliente');
                return;
            }
        }

        if (!formData.recurso_id) {
            setError('Debe seleccionar un recurso');
            return;
        }

        setIsLoading(true);
        setError(null);
        try {
            // 1. Crear la reserva
            const resReserva = await api.post('/reservas', payload);
            const reservaId = resReserva.data?.data?.id;

            if (!reservaId) {
                console.error('Respuesta inesperada:', resReserva.data);
                throw new Error('No se pudo obtener el ID de la reserva. Verifique la consola.');
            }


            // 3. Si es check-in inmediato, crear el ingreso
            if (immediateCheckIn) {
                const mEfectivo = parseFloat(String(montoEfectivo || '0'));
                const mYape = parseFloat(String(montoYape || '0'));

                await api.post('/ingresos', {
                    cliente_id: formData.cliente_id || null,
                    reserva_id: reservaId,
                    cantidad_adultos: 0,
                    cantidad_ninos: 0,
                    cantidad_adolescentes: 0,
                    llaves_entregadas: parseInt(String(llavesEntregadas)),
                    monto_efectivo: mEfectivo,
                    monto_yape: mYape,
                    pago_anticipado: (mEfectivo + mYape) > 0 || parseFloat(String(formData.adelanto)) > 0
                });
                toast.success('Reserva e Ingreso registrados');
            } else {
                toast.success('Reserva creada correctamente');
            }

            onSuccess();
            onClose();
        } catch (cause) {
            const err = cause as ErrorApi;
            const errorMsg = err.response?.data?.error?.message || err.message || 'Error al crear la reserva. Verifique si el horario está disponible.';
            setError(errorMsg);
        } finally {
            setIsLoading(false);
        }
    };



    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="🪄 Nueva Reserva"
            size="lg"
        >
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* FORMULARIO PRINCIPAL DE RESERVA */}
                <div className="space-y-6">
                    {/* SECCIÓN 1: CLIENTE */}
                    <div className="bg-sauna-control/50 p-4 rounded-card border border-sauna-border space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <UserIcon className="w-4 h-4 text-sauna-green" />
                                <h3 className="text-xs font-black text-sauna-ink-muted uppercase tracking-widest leading-none">Datos del Cliente</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsTemporal(!isTemporal)}
                                className={`text-xs font-black px-2 py-1 rounded-full border transition-colors ${isTemporal ? 'bg-sauna-warning-soft border-sauna-warning/20 text-sauna-warning' : 'bg-sauna-surface border-sauna-border text-sauna-ink-muted'}`}
                            >
                                {isTemporal ? 'BUSCAR EXISTENTE' : 'REGISTRAR MANUAL'}
                            </button>
                        </div>

                        {isTemporal ? (
                            <div className="space-y-3">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <Input
                                        label="DNI (Opcional)"
                                        placeholder="8 dígitos"
                                        maxLength={8}
                                        value={dniManual}
                                        onChange={(e) => setDniManual(e.target.value.replace(/\D/g, ''))}
                                        className="font-black rounded-xl h-10 border-sauna-border"
                                    />
                                    <Input
                                        label="Nombre Completo *"
                                        placeholder="Escriba el nombre aquí"
                                        value={nombreTemporal}
                                        onChange={(e) => setNombreTemporal(e.target.value)}
                                        className="font-black rounded-xl h-10 border-sauna-border"
                                        required
                                    />
                                </div>
                                <Input
                                    label="WhatsApp (Opcional)"
                                    placeholder="Número de contacto..."
                                    value={telefonoTemporal}
                                    onChange={(e) => setTelefonoTemporal(e.target.value)}
                                    className="font-black rounded-xl h-10 border-sauna-border"
                                />
                            </div>
                        ) : (
                            <CustomerSelector
                                onSelect={(c) => {
                                    setSelectedCliente(c);
                                    setFormData(prev => ({ ...prev, cliente_id: String(c.id) }));
                                }}
                            />
                        )}
                    </div>

                    {/* SECCIÓN 2: SERVICIO Y FECHA */}
                    <div className="bg-sauna-surface p-4 rounded-card border border-sauna-border shadow-sm space-y-5">
                        <div className="flex items-center gap-2">
                            <TargetIcon className="w-4 h-4 text-sauna-green" />
                            <h3 className="text-xs font-black text-sauna-ink-muted uppercase tracking-widest leading-none">Servicio y Horario</h3>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                            {recursos.map(r => (
                                <button
                                    key={r.id}
                                    type="button"
                                    onClick={() => setFormData(prev => ({ ...prev, recurso_id: String(r.id) }))}
                                    className={`p-2.5 rounded-xl border-2 transition-colors text-left relative ${formData.recurso_id === String(r.id)
 ? 'bg-sauna-green-soft border-sauna-green text-sauna-brand-strong shadow-md'
 : 'bg-sauna-surface border-sauna-border text-sauna-ink-secondary hover:border-sauna-green/20'
 }`}
                                >
                                    <p className="text-xs font-black uppercase mb-0.5 truncate">{r.nombre}</p>
                                    <p className={`text-xs font-bold ${formData.recurso_id === String(r.id) ? 'text-sauna-on-accent/80' : 'text-sauna-green'}`}>
                                        S/ {parseFloat(String(r.precio)).toFixed(2)}
                                    </p>
                                    {formData.recurso_id === String(r.id) && (
                                        <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-sauna-surface rounded-full" />
                                    )}
                                </button>
                            ))}
                        </div>

                        {formData.recurso_id && recursos.find(r => String(r.id) === formData.recurso_id)?.tipo === 'SILLON' && (
                            <div className="p-3 bg-sauna-green-soft/50 rounded-xl border border-sauna-green/20 flex items-center justify-between gap-4">
                                <p className="text-xs font-black text-sauna-green uppercase tracking-tight">Capacidad:</p>
                                <div className="flex gap-2 flex-1">
                                    {[1, 2].map(pax => (
                                        <button
                                            key={pax}
                                            type="button"
                                            onClick={() => setSillonPax(pax as 1 | 2)}
                                            className={`flex-1 py-1.5 rounded-control border-2 transition-colors text-sm font-black ${sillonPax === pax ? 'bg-sauna-surface border-sauna-green text-sauna-green shadow-sm' : 'bg-transparent border-sauna-green/20 text-sauna-green'}`}
                                        >
                                            {pax} PERS. (S/ {pax === 1 ? '8.00' : '15.00'})
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-sauna-border">
                            <div className="space-y-1">
                                <label className="text-xs font-black text-sauna-ink-muted uppercase px-1">Fecha</label>
                                <Input
                                    type="date"
                                    value={formData.fecha}
                                    onChange={(e) => setFormData(prev => ({ ...prev, fecha: e.target.value }))}
                                    className="font-black rounded-xl h-10 border-sauna-border text-base"
                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-black text-sauna-ink-muted uppercase px-1">Inicio</label>
                                <Input
                                    type="time"
                                    value={formData.hora_inicio}
                                    onChange={(e) => setFormData(prev => ({ ...prev, hora_inicio: e.target.value }))}
                                    className="font-black rounded-xl h-10 border-sauna-border text-base"
                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-black text-sauna-ink-muted uppercase px-1">Minutos</label>
                                <Input
                                    type="text"
                                    inputMode="numeric"
                                    value={formData.duracion_minutos}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        if (/^[0-9]*$/.test(val)) setFormData(prev => ({ ...prev, duracion_minutos: val }));
                                    }}
                                    className="font-black rounded-xl h-10 border-sauna-border text-base"
                                    required
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* SECCIÓN 3: PAGO Y CONFIRMACIÓN */}
                <div className="bg-sauna-control/50 p-4 rounded-card border border-sauna-border space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                        <div className="space-y-3">
                            <div className="flex items-center gap-2">
                                <ClockIcon className="w-4 h-4 text-sauna-warning" />
                                <label className="text-xs font-black text-sauna-ink-muted uppercase tracking-widest">Adelanto (Opcional)</label>
                            </div>
                            <div className="flex gap-2">
                                <Input
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="0.00"
                                    value={formData.adelanto}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        if (/^[0-9.,]*$/.test(val)) setFormData(prev => ({ ...prev, adelanto: val }));
                                    }}
                                    className="font-black border-sauna-border h-10 rounded-xl flex-[2] bg-sauna-surface"
                                />
                                <select
                                    className="flex-1 p-2 rounded-xl font-black text-base border border-sauna-border bg-sauna-surface"
                                    value={formData.adelanto_metodo}
                                    onChange={(e) => setFormData(prev => ({ ...prev, adelanto_metodo: e.target.value }))}
                                >
                                    <option value="EFECTIVO">EFECT.</option>
                                    <option value="YAPE">YAPE</option>
                                </select>
                            </div>
                        </div>

                        <div className="p-4 bg-sauna-green rounded-card text-sauna-on-accent shadow-lg text-center">
                            <p className="text-xs font-black uppercase opacity-60">Total Estimado</p>
                            <p className="text-2xl font-black">S/ {formData.precio_total.toFixed(2)}</p>
                        </div>
                    </div>
                </div>

                {/* FOOTER: CHECKIN Y ACCIONES */}
                <div className="space-y-3">
                    <button
                        type="button"
                        onClick={() => setImmediateCheckIn(!immediateCheckIn)}
                        className={`w-full p-3 rounded-card border-2 transition-colors flex items-center justify-between ${immediateCheckIn
 ? 'bg-sauna-green-soft border-sauna-green text-sauna-brand-strong shadow-md'
 : 'bg-sauna-control border-sauna-border text-sauna-ink-muted hover:bg-sauna-green-soft hover:border-sauna-green/20'
 }`}
                    >
                        <div className="flex items-center gap-3 text-left">
                            <div className={`p-1.5 rounded-control ${immediateCheckIn ? 'bg-sauna-surface' : 'bg-sauna-border'}`}>
                                <KeyIcon className="w-4 h-4" />
                            </div>
                            <p className="text-xs font-black uppercase tracking-tight">Iniciar servicio ahora (Check-in)</p>
                        </div>
                        {immediateCheckIn && <CheckCircle2 className="w-4 h-4" />}
                    </button>

                    {immediateCheckIn && (
                        <div className="p-4 bg-sauna-green-soft rounded-card border border-sauna-green/20 grid grid-cols-2 sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                                <label className="text-xs font-black text-sauna-green uppercase">Llaves</label>
                                <Input
                                    type="number"
                                    value={llavesEntregadas}
                                    onChange={(e) => setLlavesEntregadas(e.target.value)}
                                    className="h-9 rounded-control border-sauna-green/20 font-black bg-sauna-surface"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-black text-sauna-green uppercase">Efectivo</label>
                                <Input
                                    type="text"
                                    inputMode="decimal"
                                    value={montoEfectivo}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        if (/^[0-9.,]*$/.test(val)) setMontoEfectivo(val);
                                    }}
                                    className="h-9 rounded-control border-sauna-green/20 font-black bg-sauna-surface"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-black text-sauna-green uppercase">Yape</label>
                                <Input
                                    type="text"
                                    inputMode="decimal"
                                    value={montoYape}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        if (/^[0-9.,]*$/.test(val)) setMontoYape(val);
                                    }}
                                    className="h-9 rounded-control border-sauna-green/20 font-black bg-sauna-surface"
                                />
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="p-3 bg-sauna-danger-soft border border-sauna-danger/20 rounded-xl flex items-center gap-2 text-sauna-danger">
                            <AlertIcon className="w-3.5 h-3.5" />
                            <p className="text-sm font-black uppercase">{error}</p>
                        </div>
                    )}

                    <div className="flex gap-2">
                        <Button type="button" variant="secondary" className="flex-1 rounded-xl h-11 text-sm font-black uppercase" onClick={onClose} disabled={isLoading}>
                            VOLVER
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            className={`flex-[2] rounded-xl h-11 text-sm font-black uppercase shadow-lg ${immediateCheckIn ? 'bg-sauna-green hover:bg-sauna-green-hover' : 'bg-sauna-green'}`}
                            isLoading={isLoading}
                            disabled={(!selectedCliente && !isTemporal) || (isTemporal && !nombreTemporal) || !formData.recurso_id}
                        >
                            {immediateCheckIn ? 'REALIZAR INGRESO YA' : 'CONFIRMAR RESERVA'}
                        </Button>
                    </div>
                </div>
            </form>
        </Modal>
    );
}
