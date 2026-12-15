import type { ErrorApi } from '../../api/error';
import { useState, useEffect } from 'react';
import { User, CreditCard, Search, Check } from 'lucide-react';
import { Modal, Button, Spinner } from '../ui';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    ingreso: {
        id: number;
        cliente_nombre?: string;
        cliente_dni?: string;
        codigo?: string;
    } | null;
    onSuccess: () => void;
}

export function EditarClienteModal({ isOpen, onClose, ingreso, onSuccess }: Props) {
    const [nombre, setNombre] = useState('');
    const [dni, setDni] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [isSearchingDni, setIsSearchingDni] = useState(false);
    const [dniEncontrado, setDniEncontrado] = useState(false);

    useEffect(() => {
        if (isOpen && ingreso) {
            setNombre(ingreso.cliente_nombre && ingreso.cliente_nombre !== 'Cliente General' ? ingreso.cliente_nombre : '');
            setDni(ingreso.cliente_dni || '');
            setDniEncontrado(false);
        }
    }, [isOpen, ingreso]);

    const handleBuscarDni = async (dniValue: string) => {
        const val = dniValue.trim();
        if (val.length !== 8 || !/^\d{8}$/.test(val)) return;

        setIsSearchingDni(true);
        setDniEncontrado(false);

        try {
            // 1. Buscar en clientes locales
            const localRes = await api.get(`/clientes/search?q=${val}`);
            const exacto = (localRes.data?.data || []).find((c: { dni: string }) => c.dni === val);
            if (exacto?.nombre_completo) {
                setNombre(exacto.nombre_completo);
                setDniEncontrado(true);
                toast.success('Cliente encontrado en base de datos');
                return;
            }

            // 2. Buscar en RENIEC / Factiliza
            const reniecRes = await api.get(`/clientes/consultar-dni?dni=${val}`);
            if (reniecRes.data?.data?.nombre_completo) {
                setNombre(reniecRes.data.data.nombre_completo);
                setDniEncontrado(true);
                toast.success('Datos obtenidos de RENIEC');
            }
        } catch {
            // No encontrado o error de consulta, el usuario puede escribir manualmente
        } finally {
            setIsSearchingDni(false);
        }
    };

    const handleDniChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value.replace(/\D/g, '').slice(0, 8);
        setDni(val);
        setDniEncontrado(false);
        if (val.length === 8) {
            handleBuscarDni(val);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!ingreso) return;

        const nombreLimpio = nombre.trim();
        if (!nombreLimpio) {
            toast.error('Por favor escribe el nombre del cliente');
            return;
        }

        setIsSaving(true);
        try {
            await api.post('/ingresos/actualizar-cliente', {
                ingreso_id: ingreso.id,
                cliente_nombre: nombreLimpio,
                cliente_dni: dni.trim() || null,
            });

            toast.success('Cliente actualizado correctamente');
            onSuccess();
            onClose();
        } catch (cause) {
            const err = cause as ErrorApi;
            const msg = err.response?.data?.error?.message || err.response?.data?.message || 'Error al actualizar cliente';
            toast.error(msg);
        } finally {
            setIsSaving(false);
        }
    };

    if (!isOpen || !ingreso) return null;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Editar Titular de Cuenta (${ingreso.codigo || 'Cuenta'})`}
            size="sm"
        >
            <form onSubmit={handleSubmit} className="space-y-4 pt-1">
                {/* DNI (Opcional con búsqueda automática) */}
                <div className="space-y-1.5">
                    <label className="text-xs font-bold text-sauna-ink-secondary flex items-center justify-between">
                        <span>DNI (Opcional)</span>
                        {isSearchingDni && (
                            <span className="text-[11px] font-semibold text-sauna-accent flex items-center gap-1">
                                <Spinner size="sm" /> Consultando...
                            </span>
                        )}
                        {dniEncontrado && (
                            <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" /> Encontrado
                            </span>
                        )}
                    </label>
                    <div className="relative">
                        <input
                            type="text"
                            inputMode="numeric"
                            value={dni}
                            onChange={handleDniChange}
                            placeholder="Ej. 12345678 (8 dígitos)"
                            className="w-full h-11 px-3.5 pl-10 rounded-xl bg-sauna-control border border-sauna-border text-sauna-ink placeholder:text-sauna-ink-muted text-sm font-medium focus:outline-none focus:border-sauna-accent focus:ring-1 focus:ring-sauna-accent transition-all tabular-nums"
                        />
                        <CreditCard className="w-4 h-4 text-sauna-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        {dni.length === 8 && !isSearchingDni && (
                            <button
                                type="button"
                                onClick={() => handleBuscarDni(dni)}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-sauna-ink-secondary hover:text-sauna-accent transition-colors"
                                title="Re-consultar DNI"
                            >
                                <Search className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Nombre Completo */}
                <div className="space-y-1.5">
                    <label className="text-xs font-bold text-sauna-ink-secondary flex items-center gap-1">
                        <span>Nombre Completo o Razón Social</span>
                        <span className="text-rose-500 font-bold">*</span>
                    </label>
                    <div className="relative">
                        <input
                            type="text"
                            required
                            value={nombre}
                            onChange={(e) => setNombre(e.target.value)}
                            placeholder="Nombre y apellido del cliente"
                            className="w-full h-11 px-3.5 pl-10 rounded-xl bg-sauna-control border border-sauna-border text-sauna-ink placeholder:text-sauna-ink-muted text-sm font-medium focus:outline-none focus:border-sauna-accent focus:ring-1 focus:ring-sauna-accent transition-all"
                            autoFocus
                        />
                        <User className="w-4 h-4 text-sauna-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    <p className="text-[11px] text-sauna-ink-muted">
                        Este nombre aparecerá en la tarjeta de cuenta activa y en la boleta al salir.
                    </p>
                </div>

                {/* Acciones */}
                <div className="flex items-center gap-2.5 pt-3 border-t border-sauna-border">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={onClose}
                        disabled={isSaving}
                        className="flex-1"
                    >
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        disabled={isSaving || !nombre.trim()}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20"
                    >
                        {isSaving ? (
                            <>
                                <Spinner size="sm" /> Guardando...
                            </>
                        ) : (
                            'Guardar Nombre'
                        )}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
