import type { ErrorApi } from '../../api/error';
import { useCallback, useState, useEffect, useMemo } from 'react';
import { Modal, Button, Badge, Card, Input, BusquedaDiferida } from '../ui';
import {
    Calendar,
    User,
    Smartphone,
    MessageSquare,
    CreditCard,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Navigation2,
    LogOut,
    Key as KeyIcon,
    Trash2,
    ShoppingBag,
    Search,
    Plus
} from 'lucide-react';
import api from '../../api/axios.config';
import { format, isToday } from 'date-fns';
import { es } from 'date-fns/locale';
import toast from 'react-hot-toast';
import { useConfirmacion } from '../ui';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    reserva: { id: number; precio_total: number; adelanto: string; cliente_id: number; fecha: string; estado: string; codigo: string; cliente_nombre: string; telefono_contacto: string; hora_inicio: string; hora_fin: string; recurso_nombre: string; recurso_tipo: string; adelanto_metodo: string; notas: string };
    onSuccess: () => void;
}

function tonoCategoria(nombre: string): string {
    const n = nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    if (n.includes('BEBIDA') && n.includes('PREPARADA')) return 'violeta';
    if (n.includes('BEBIDA')) return 'azul';
    if (n.includes('SNACK') || n.includes('COMIDA')) return 'ambar';
    if (n.includes('SERVICIO') || n.includes('ALQUILER')) return 'petroleo';
    if (n.includes('HIGIENE') || n.includes('CUIDADO')) return 'rosa';
    if (n.includes('ROPA') || n.includes('ACCESORIO')) return 'violeta';
    return 'neutro';
}

export function DetalleReservaModal({ isOpen, onClose, reserva, onSuccess }: Props) {
    const [isLoading, setIsLoading] = useState(false);
    const confirmar = useConfirmacion();
    const [llaves, setLlaves] = useState('1');
    const [pagarSaldo, setPagarSaldo] = useState(false);
    const [saldoEfectivo, setSaldoEfectivo] = useState('');
    const [saldoYape, setSaldoYape] = useState('');
    const [consumos, setConsumos] = useState<{id:number;cantidad:number;precio_unitario:number;producto_nombre:string;tipo:string}[]>([]);

    // Para añadir más consumos
    const [productos, setProductos] = useState<{id:number;nombre:string;precio_venta:number;precio_alquiler:number;tipo:string;categoria_id:number;stock:number;controla_stock:number}[]>([]);
    const [categorias, setCategorias] = useState<{id:number;nombre:string}[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<number | 'ALL'>('ALL');
    const [busqueda, setBusqueda] = useState('');
    const [isAdding, setIsAdding] = useState(false);

    const fetchConsumos = useCallback(async () => {
        if (!reserva?.id) return;
        try {
            const res = await api.get(`/consumos/reserva?reserva_id=${reserva.id}`);
            setConsumos(res.data.data);
        } catch (err) {
            console.error('Error al cargar consumos:', err);
        }
    }, [reserva?.id]);

    const fetchCatalog = async () => {
        try {
            const [pRes, cRes] = await Promise.all([
                api.get('/productos'),
                api.get('/categorias')
            ]);
            setProductos(pRes.data.data || []);
            setCategorias(cRes.data.data || []);
        } catch (err) {
            console.error('Error al cargar catálogo:', err);
        }
    };

    useEffect(() => {
        if (isOpen && reserva?.id) {
            fetchConsumos();
            fetchCatalog();
        }
    }, [isOpen, reserva?.id, fetchConsumos]);

    const handleQuickAdd = async (prod: { id: number; nombre: string }) => {
        setIsLoading(true);
        try {
            await api.post('/consumos', {
                reserva_id: reserva.id,
                producto_id: prod.id,
                cantidad: 1
            });
            await fetchConsumos();
            toast.success(`${prod.nombre} añadido`);
        } catch {
            toast.error('Error al añadir consumo');
        } finally {
            setIsLoading(false);
        }
    };

    // Solo se pintan 8, pero el filtro recorría los ~277 productos en cada render.
    const filteredProds = useMemo(() => {
        const termino = busqueda.toLowerCase();
        return productos.filter(p => {
            const matchesSearch = p.nombre.toLowerCase().includes(termino);
            const matchesCategory = selectedCategory === 'ALL' || String(p.categoria_id) === String(selectedCategory);
            return matchesSearch && matchesCategory && p.tipo !== 'SERVICIO';
        }).slice(0, 8);
    }, [productos, busqueda, selectedCategory]);

    const totalConsumos = consumos.reduce((sum, c) => sum + (c.cantidad * parseFloat(String(c.precio_unitario))), 0);
    const totalGeneral = parseFloat(String(reserva?.precio_total || '0')) + totalConsumos;
    const saldoPendiente = Math.max(0, totalGeneral - parseFloat(String(reserva?.adelanto || '0')));

    const updateStatus = async (newStatus: string) => {
        setIsLoading(true);
        try {
            await api.post(`/reservas/update?id=${reserva.id}`, {
                ...reserva,
                estado: newStatus
            });
            onSuccess();
        } catch (cause) {
            const error = cause as ErrorApi;
            console.error('Error al actualizar estado:', error);
            const msg = error.response?.data?.error?.message || error.message || 'Error al actualizar estado';
            toast.error(msg);
        } finally {
            setIsLoading(false);
        }
    };

    const handleConfirm = () => updateStatus('CONFIRMADA');

    const handleIngresoDirecto = async () => {
        if (!llaves || parseInt(String(llaves)) < 0) {
            toast.error('Ingrese un número de llaves válido');
            return;
        }

        const mEfectivo = parseFloat(String(saldoEfectivo || '0'));
        const mYape = parseFloat(String(saldoYape || '0'));

        if (pagarSaldo && (mEfectivo + mYape) === 0) {
            toast.error('Debe ingresar un monto si desea cobrar el saldo');
            return;
        }

        setIsLoading(true);
        try {
            await api.post('/ingresos', {
                cliente_id: reserva.cliente_id,
                reserva_id: reserva.id,
                cantidad_adultos: 0,
                cantidad_ninos: 0,
                cantidad_adolescentes: 0,
                llaves_entregadas: parseInt(String(llaves)),
                monto_efectivo: mEfectivo,
                monto_yape: mYape,
                pago_anticipado: pagarSaldo
            });

            toast.success('¡Ingreso registrado y estadía iniciada!');
            onSuccess();
            onClose();
        } catch (cause) {
            const error = cause as ErrorApi;
            console.error('Error al realizar check-in:', error);
            const msg = error.response?.data?.error?.message || error.message || 'Error al procesar el ingreso';
            toast.error(msg);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCancel = async () => {
        const { ok } = await confirmar({
            titulo: 'Cancelar esta reserva',
            descripcion: 'La reserva queda como cancelada y libera el recurso.',
            textoConfirmar: 'Cancelar reserva',
            textoCancelar: 'Volver',
        });
        if (!ok) return;

        updateStatus('CANCELADA');
    };
    const handleNoShow = () => updateStatus('NO_SHOW');

    const handleDelete = async () => {
        const { ok } = await confirmar({
            titulo: 'Eliminar esta reserva',
            descripcion: 'Desaparece del calendario. No se puede deshacer.',
            tono: 'peligro',
            textoConfirmar: 'Eliminar reserva',
        });
        if (!ok) return;
        setIsLoading(true);
        try {
            await api.post(`/reservas/delete?id=${reserva.id}`);
            toast.success('Reserva eliminada');
            onSuccess();
            onClose();
        } catch (cause) {
            const error = cause as ErrorApi;
            console.error('Error al eliminar reserva:', error);
            toast.error('Error al eliminar la reserva');
        } finally {
            setIsLoading(false);
        }
    };

    // Verificar si la reserva es para hoy para permitir check-in
    const esParaHoy = reserva?.fecha ? isToday(new Date(reserva.fecha + 'T12:00:00')) : false;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="🏷️ Detalle de Reserva"
        >
            <div className="space-y-6">
                {/* Status Banner */}
                <div className={`p-4 rounded-modal flex items-center justify-between border ${reserva.estado === 'PENDIENTE' ? 'bg-sauna-warning-soft border-sauna-warning/20 text-sauna-warning' :
                    reserva.estado === 'CONFIRMADA' ? 'bg-sauna-green-soft border-sauna-green/20 text-sauna-green' :
                        reserva.estado === 'EN_USO' ? 'bg-sauna-info-soft border-sauna-info/20 text-sauna-info' :
                            reserva.estado === 'CANCELADA' ? 'bg-sauna-danger-soft border-sauna-danger/20 text-sauna-danger' :
                                'bg-sauna-control border-sauna-border text-sauna-ink-secondary'
                    }`}>
                    <div className="flex items-center gap-3">
                        {reserva.estado === 'PENDIENTE' && <AlertTriangle className="w-5 h-5" />}
                        {reserva.estado === 'CONFIRMADA' && <CheckCircle2 className="w-5 h-5" />}
                        {reserva.estado === 'EN_USO' && <CheckCircle2 className="w-5 h-5" />}
                        {reserva.estado === 'CANCELADA' && <XCircle className="w-5 h-5" />}
                        <span className="font-black uppercase tracking-widest">{reserva.estado}</span>
                    </div>
                    <span className="text-xs font-bold font-mono">{reserva.codigo}</span>
                </div>

                {/* Cliente Section */}
                <Card className="p-4 border-sauna-border flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-sauna-green rounded-card flex items-center justify-center text-sauna-on-accent shadow-lg">
                            <User className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-sauna-ink-muted uppercase tracking-tighter">Cliente</p>
                            <h3 className="text-lg font-black text-sauna-ink leading-none">{reserva.cliente_nombre}</h3>
                        </div>
                    </div>
                    {reserva.telefono_contacto && (
                        <a href={`tel:${reserva.telefono_contacto}`} className="p-3 bg-sauna-control text-sauna-ink-secondary rounded-xl hover:bg-sauna-green-soft hover:text-sauna-green transition-colors">
                            <Smartphone className="w-5 h-5" />
                        </a>
                    )}
                </Card>

                {/* Info Grid */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-sauna-control rounded-modal border border-sauna-border space-y-1">
                        <div className="flex items-center gap-2 text-sauna-ink-muted">
                            <Calendar className="w-4 h-4" />
                            <span className="text-xs font-bold uppercase">Fecha y Horario</span>
                        </div>
                        <p className="font-black text-sauna-ink capitalize">
                            {reserva?.fecha ? (
                                (() => {
                                    try {
                                        const d = new Date(reserva.fecha + 'T12:00:00');
                                        if (isNaN(d.getTime())) return 'Fecha inválida';
                                        return format(d, "EEEE, d MMM", { locale: es });
                                    } catch {
                                        return 'Fecha inválida';
                                    }
                                })()
                            ) : 'Sin fecha'}
                        </p>
                        <p className="text-sauna-green font-black text-xl">
                            {(reserva?.hora_inicio || '--:--:--').substring(0, 5)} - {(reserva?.hora_fin || '--:--:--').substring(0, 5)}
                        </p>
                    </div>

                    <div className="p-4 bg-sauna-control rounded-modal border border-sauna-border space-y-1">
                        <div className="flex items-center gap-2 text-sauna-ink-muted">
                            <Navigation2 className="w-4 h-4" />
                            <span className="text-xs font-bold uppercase">Recurso</span>
                        </div>
                        <p className="font-black text-sauna-ink">{reserva?.recurso_nombre || 'N/A'}</p>
                        <Badge variant="neutral" className="bg-sauna-surface border-sauna-border">{reserva?.recurso_tipo || 'Servicio'}</Badge>
                    </div>
                </div>

                {/* Adelanto y Pagos */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-sauna-green-soft rounded-modal border border-sauna-green/20">
                        <div className="flex items-center gap-2 text-sauna-green">
                            <CreditCard className="w-5 h-5" />
                            <div>
                                <p className="text-xs font-bold uppercase leading-none">Adelanto / Pago</p>
                                <p className="text-sm font-black">{reserva?.adelanto_metodo || 'EFECTIVO'}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="text-2xl font-black text-sauna-green">S/ {parseFloat(String(reserva?.adelanto || '0')).toFixed(2)}</p>
                            <p className="text-xs font-bold text-sauna-green uppercase">A cuenta de S/ {totalGeneral.toFixed(2)} {totalConsumos > 0 && `(Total con consumos)`}</p>
                        </div>
                    </div>

                    {reserva.notas && (
                        <div className="p-4 bg-sauna-control rounded-modal border border-sauna-border space-y-1">
                            <div className="flex items-center gap-2 text-sauna-ink-muted">
                                <MessageSquare className="w-4 h-4" />
                                <span className="text-xs font-bold uppercase">Notas</span>
                            </div>
                            <p className="text-sm font-medium text-sauna-ink-secondary italic">"{reserva.notas}"</p>
                        </div>
                    )}
                </div>

                {/* Lista de Consumos Pre-cargados */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                        <div className="flex items-center gap-2 text-sauna-ink-muted">
                            <ShoppingBag className="w-4 h-4" />
                            <span className="text-xs font-black uppercase tracking-widest">Consumos en Reserva</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsAdding(!isAdding)}
                            className={`text-sm font-black px-3 py-1 rounded-control border transition-colors ${isAdding ? 'bg-sauna-ink border-sauna-ink text-sauna-canvas' : 'bg-sauna-surface border-sauna-border text-sauna-ink-secondary hover:border-sauna-green'}`}
                        >
                            {isAdding ? 'CANCELAR' : '+ AÑADIR'}
                        </button>
                    </div>

                    {isAdding && (
                        <div className="p-4 bg-sauna-control rounded-modal border border-sauna-border space-y-3">
                            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                                <button
                                    type="button"
                                    onClick={() => setSelectedCategory('ALL')}
                                    className={`px-2 py-1 rounded-control text-sm font-black whitespace-nowrap border ${selectedCategory === 'ALL' ? 'bg-sauna-accent-soft border-sauna-accent text-sauna-accent' : 'bg-sauna-control text-sauna-ink-secondary border-sauna-border'}`}
                                >
                                    TODO
                                </button>
                                {categorias.map(cat => (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => setSelectedCategory(cat.id)}
                                        data-tono={tonoCategoria(cat.nombre)}
                                        aria-pressed={selectedCategory === cat.id}
                                        className="categoria-inventario px-2 py-1 rounded-control text-sm font-black whitespace-nowrap border border-transparent"
                                    >
                                        {cat.nombre.toUpperCase()}
                                    </button>
                                ))}
                            </div>
                            <div className="relative">
                                <BusquedaDiferida onBuscar={setBusqueda}>
                                    {(texto, setTexto) => (
                                        <Input
                                            placeholder="Buscar..."
                                            value={texto}
                                            onChange={(e) => setTexto(e.target.value)}
                                            className="h-8 text-base rounded-xl pl-8"
                                        />
                                    )}
                                </BusquedaDiferida>
                                <Search className="w-3.5 h-3.5 text-sauna-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                {filteredProds.map(p => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => handleQuickAdd(p)}
                                        disabled={isLoading}
                                        className="text-left p-2 rounded-xl border border-sauna-border bg-sauna-surface hover:border-sauna-green transition-colors shadow-sm group relative"
                                    >
                                        <div className="pr-4">
                                            <p className="text-sm font-bold text-sauna-ink-secondary truncate">{p.nombre}</p>
                                            <p className="text-sm text-sauna-green font-black">S/ {p.tipo === 'ALQUILER' ? parseFloat(String(p.precio_alquiler)).toFixed(2) : parseFloat(String(p.precio_venta)).toFixed(2)}</p>
                                        </div>
                                        <Plus className="w-3 h-3 text-sauna-green absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {consumos.length > 0 ? (
                        <div className="space-y-2">
                            {consumos.map((c: { id: number; producto_nombre: string; cantidad: number; precio_unitario: number }) => (
                                <div key={c.id} className="flex items-center justify-between p-3 bg-sauna-surface rounded-card border border-sauna-border shadow-sm">
                                    <div>
                                        <p className="text-sm font-bold text-sauna-ink">{c.producto_nombre}</p>
                                        <p className="text-sm text-sauna-ink-muted font-bold uppercase">{c.cantidad} unidades • S/ {parseFloat(String(c.precio_unitario)).toFixed(2)}</p>
                                    </div>
                                    <span className="font-black text-sauna-ink-secondary">S/ {(c.cantidad * parseFloat(String(c.precio_unitario))).toFixed(2)}</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-4 bg-sauna-control rounded-card border-2 border-dashed border-sauna-border text-center">
                            <p className="text-xs font-bold text-sauna-ink-muted uppercase">Sin consumos extra</p>
                        </div>
                    )}
                </div>

                {/* Control de Llaves para Ingreso Directo */}
                {(reserva.estado === 'CONFIRMADA' || reserva.estado === 'PENDIENTE') && esParaHoy && (
                    <div className="p-6 bg-sauna-warning-soft rounded-modal border-2 border-dashed border-sauna-warning/20 space-y-5">
                        <div className="flex items-center gap-2 text-sauna-warning">
                            <KeyIcon className="w-5 h-5" />
                            <h3 className="font-black uppercase tracking-tight text-sm">Control de Ingreso (Hoy)</h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-xs font-black text-sauna-ink-muted uppercase tracking-widest px-1">Número de llaves</label>
                                <Input
                                    type="number"
                                    value={llaves}
                                    onChange={(e) => setLlaves(e.target.value)}
                                    className="font-black text-lg py-4 border-sauna-warning/20 focus:border-sauna-warning"
                                    placeholder="1"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black text-sauna-ink-muted uppercase tracking-widest px-1">Cobro de Saldo</label>
                                <button
                                    type="button"
                                    onClick={() => setPagarSaldo(!pagarSaldo)}
                                    className={`w-full py-3.5 rounded-xl text-sm font-black transition-colors border-2 ${pagarSaldo
 ? 'bg-sauna-green-soft border-sauna-green text-sauna-brand-strong shadow-lg'
 : 'bg-sauna-surface border-sauna-warning/20 text-sauna-warning hover:border-sauna-warning'}`}
                                >
                                    {pagarSaldo ? 'ESTÁ PAGANDO TODO' : `PAGAR SALDO (S/ ${saldoPendiente.toFixed(2)})`}
                                </button>
                            </div>
                        </div>

                        {pagarSaldo && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-sauna-surface rounded-modal border border-sauna-green/20">
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-sauna-ink-muted uppercase tracking-widest px-1">Efectivo</label>
                                    <Input
                                        type="text"
                                        inputMode="decimal"
                                        placeholder="0.00"
                                        value={saldoEfectivo}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (/^[0-9.,]*$/.test(val)) setSaldoEfectivo(val);
                                        }}
                                        className="font-black border-sauna-green/20 focus:border-sauna-green text-sauna-green"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-black text-sauna-ink-muted uppercase tracking-widest px-1">Yape</label>
                                    <Input
                                        type="text"
                                        inputMode="decimal"
                                        placeholder="0.00"
                                        value={saldoYape}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (/^[0-9.,]*$/.test(val)) setSaldoYape(val);
                                        }}
                                        className="font-black border-sauna-green/20 focus:border-sauna-green text-sauna-green"
                                    />
                                </div>
                            </div>
                        )}

                        <Button
                            variant="primary"
                            className="w-full py-6 bg-sauna-green hover:bg-sauna-green-hover shadow-xl text-lg font-black gap-3"
                            onClick={handleIngresoDirecto}
                            isLoading={isLoading}
                        >
                            <LogOut className="w-6 h-6 rotate-90" />
                            {pagarSaldo ? 'COBRAR E INICIAR' : 'INICIAR ESTADÍA'}
                        </Button>
                    </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-4 border-t border-sauna-border">
                    {reserva.estado === 'PENDIENTE' && (
                        <Button
                            variant="secondary"
                            className="bg-sauna-surface hover:bg-sauna-green-soft border-sauna-green/20 text-sauna-green flex-1 gap-2"
                            onClick={handleConfirm}
                            isLoading={isLoading}
                        >
                            <CheckCircle2 className="w-4 h-4" />
                            Confirmar Reserva
                        </Button>
                    )}

                    {reserva.estado !== 'CANCELADA' && reserva.estado !== 'NO_SHOW' && reserva.estado !== 'COMPLETADA' && reserva.estado !== 'EN_USO' && (
                        <>
                            <Button
                                variant="secondary"
                                className="flex-1 gap-2 text-sauna-danger hover:bg-sauna-danger-soft border-sauna-border"
                                onClick={handleCancel}
                                isLoading={isLoading}
                            >
                                <XCircle className="w-4 h-4" />
                                Cancelar
                            </Button>
                            <Button
                                variant="secondary"
                                className="flex-1 gap-2 text-sauna-ink-secondary hover:bg-sauna-warning-soft hover:text-sauna-warning border-sauna-border"
                                onClick={handleNoShow}
                                isLoading={isLoading}
                            >
                                <LogOut className="w-4 h-4" />
                                No Show
                            </Button>
                        </>
                    )}

                    {(reserva.estado === 'CANCELADA' || reserva.estado === 'NO_SHOW') && (
                        <Button
                            variant="secondary"
                            className="bg-sauna-danger-soft hover:bg-sauna-danger-soft border-sauna-danger/20 text-sauna-danger w-full gap-2 mb-2 font-black"
                            onClick={handleDelete}
                            isLoading={isLoading}
                        >
                            <Trash2 className="w-4 h-4" />
                            ELIMINAR DEFINITIVAMENTE
                        </Button>
                    )}
                </div>

                <Button variant="secondary" className="w-full" onClick={onClose}>
                    Cerrar Detalle
                </Button>
            </div>
        </Modal>
    );
}
