// frontend/src/components/ingresos/NewCustomerModal.tsx
import { useState, useEffect } from 'react';
import { X, UserPlus, Search, Loader2 } from 'lucide-react';
import { Input, Button, Modal } from '../ui';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (customer: {id:number;dni:string;nombre_completo:string;es_academia:boolean;direccion?:string}) => void;
    initialData?: { nombre_completo: string; direccion_completa: string; direccion: string };
}

export function NewCustomerModal({ isOpen, onClose, onSuccess, initialData }: Props) {
    const [isLoading, setIsLoading] = useState(false);
    const [isSearchingDni, setIsSearchingDni] = useState(false);
    const [formData, setFormData] = useState({
        dni: '',
        nombre_completo: '',
        telefono: '',
        email: '',
        direccion: '',
        es_academia: false
    });

    // Auto-llenar datos cuando se recibe initialData
    useEffect(() => {
        if (initialData && isOpen) {
            setFormData(prev => ({
                ...prev,
                nombre_completo: initialData.nombre_completo || '',
                direccion: initialData.direccion_completa || initialData.direccion || ''
            }));
        }
    }, [initialData, isOpen]);

    const [isExisting, setIsExisting] = useState(false);
    const [existingId, setExistingId] = useState<number | null>(null);

    const handleConsultarDni = async () => {
        if (!formData.dni || formData.dni.length !== 8) {
            toast.error('Ingrese un DNI válido de 8 dígitos');
            return;
        }

        setIsSearchingDni(true);
        setIsExisting(false);
        setExistingId(null);

        try {
            // 1. Intentar buscar localmente primero
            try {
                const resLocal = await api.get(`/clientes/buscar-dni?dni=${formData.dni}`);
                const dataLocal = resLocal.data.data;

                if (dataLocal) {
                    setFormData({
                        ...formData,
                        nombre_completo: dataLocal.nombre_completo,
                        telefono: dataLocal.telefono || '',
                        email: dataLocal.email || '',
                        direccion: dataLocal.direccion || '',
                        es_academia: Boolean(dataLocal.es_academia)
                    });
                    setExistingId(dataLocal.id);
                    setIsExisting(true);
                    toast.success('Cliente encontrado en el sistema');
                    return; // Salir, ya lo encontramos localmente
                }
            } catch {
                // Ignorar error 404 local, continuar con externa
            }

            // 2. Si no está local, buscar en Reniec/Externa
            const res = await api.get(`/clientes/consultar-dni?dni=${formData.dni}`);
            const data = res.data.data;

            setFormData({
                ...formData,
                nombre_completo: data.nombre_completo || '',
                direccion: data.direccion || ''
            });

            toast.success('Datos encontrados en Reniec');
        } catch (cause) {
            const e = cause as import('axios').AxiosError<{error?: {message?: string}; message?: string; data?: {existing_id?:number}}>;
            const errorMsg = e.response?.data?.error?.message || 'No se pudo consultar el DNI';
            toast.error(errorMsg);
        } finally {
            setIsSearchingDni(false);
        }
    };

    const findExistingClient = async (dni: string) => {
        // Estrategia 1: Endpoint directo
        try {
            const res = await api.get(`/clientes/buscar-dni?dni=${dni}`);
            if (res.data.data) return res.data.data;
        } catch { console.log('buscar-dni falló, intentando search...'); }

        // Estrategia 2: Búsqueda general
        try {
            const res = await api.get(`/clientes/search?q=${dni}`);
            if (res.data.data && Array.isArray(res.data.data)) {
                // Filtrar exact match
                const exact = res.data.data.find((c: { dni: string }) => c.dni === dni);
                if (exact) return exact;
            }
        } catch { console.log('search falló'); }

        return null;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.nombre_completo) {
            toast.error('El nombre completo es requerido');
            return;
        }

        // Si ya sabemos que existe, retornar inmediatamente
        if (isExisting && existingId) {
            onSuccess({ ...formData, id: existingId });
            onClose();
            return;
        }

        setIsLoading(true);
        try {
            // 1. Verificación proactiva
            if (formData.dni && formData.dni.length === 8) {
                const existing = await findExistingClient(formData.dni);
                if (existing) {
                    toast.success('Cliente registrado previamente. Seleccionado automáticamente.');
                    onSuccess({
                        ...formData,
                        id: existing.id,
                        nombre_completo: existing.nombre_completo,
                        direccion: existing.direccion || formData.direccion
                    });
                    onClose();
                    return;
                }
            }

            // 2. Registro
            const res = await api.post('/clientes', formData);
            toast.success('¡Cliente registrado exitosamente!');
            onSuccess({ ...formData, id: res.data.data.id });
            onClose();
            setFormData({
                dni: '',
                nombre_completo: '',
                telefono: '',
                email: '',
                direccion: '',
                es_academia: false
            });
        } catch (cause) {
            const e = cause as import('axios').AxiosError<{error?: {message?: string}; message?: string; data?: {existing_id?:number}}>;
            // 3. Fallback duplicado (409)
            if (e.response?.status === 409) {
                // Direct recovery from backend response (Best/Fastest)
                const existingIdFromResponse = e.response.data?.data?.existing_id;
                if (existingIdFromResponse) {
                    toast.success('Cliente recuperado automáticamente.');
                    onSuccess({ ...formData, id: existingIdFromResponse });
                    onClose();
                    return;
                }

                // Old fallback just in case
                const existing = await findExistingClient(formData.dni);
                if (existing) {
                    toast.success('Cliente recuperado automáticamente.');
                    onSuccess({ ...formData, id: existing.id });
                    onClose();
                    return;
                }
            }

            const errorMsg = e.response?.data?.error?.message || 'Error al registrar cliente';
            toast.error(errorMsg);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDniChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value.replace(/\D/g, '').slice(0, 8);
        setFormData({ ...formData, dni: value });
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="lg">
            <div className="space-y-5 p-5 sm:p-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <UserPlus className="size-5 shrink-0 text-sauna-green" />
                        <div>
                            <h2 className="text-xl font-bold text-sauna-ink">Registrar cliente</h2>
                            <p className="text-sm text-sauna-ink-secondary">Complete los datos del nuevo cliente</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="relative rounded-control p-2 text-sauna-ink-secondary hover:bg-sauna-control hover:text-sauna-ink"
                        aria-label="Cerrar"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3.5">
                    {/* DNI con botón de consulta */}
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-sauna-ink-secondary">
                            DNI
                        </label>
                        <div className="flex gap-2">
                            <Input
                                type="text"
                                value={formData.dni}
                                onChange={handleDniChange}
                                placeholder="12345678"
                                maxLength={8}
                                className="flex-1"
                            />
                            <Button
                                type="button"
                                onClick={handleConsultarDni}
                                disabled={formData.dni.length !== 8 || isSearchingDni}
                                variant="secondary"
                                icon={isSearchingDni ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                            >
                                {isSearchingDni ? 'Buscando...' : 'Consultar'}
                            </Button>
                        </div>
                        <p className="text-sm text-sauna-ink-secondary">
                            Ingrese el DNI y presione "Consultar" para autocompletar los datos
                        </p>
                    </div>

                    {/* Nombre Completo */}
                    <Input
                        label="Nombre Completo *"
                        type="text"
                        value={formData.nombre_completo}
                        onChange={(e) => setFormData({ ...formData, nombre_completo: e.target.value })}
                        placeholder="Apellidos y Nombres"
                        required
                    />

                    {/* Teléfono */}
                    <Input
                        label="Teléfono"
                        type="tel"
                        value={formData.telefono}
                        onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                        placeholder="987654321"
                    />

                    {/* Email */}
                    <Input
                        label="Email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="cliente@ejemplo.com"
                    />

                    {/* Dirección */}
                    <Input
                        label="Dirección"
                        type="text"
                        value={formData.direccion}
                        onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                        placeholder="Av. Principal 123"
                    />

                    {/* Es Academia */}
                    <div className="flex items-center gap-3 rounded-control bg-sauna-info-soft p-3 ring-1 ring-sauna-info/20">
                        <input
                            type="checkbox"
                            id="es_academia"
                            checked={formData.es_academia}
                            onChange={(e) => setFormData({ ...formData, es_academia: e.target.checked })}
                            className="size-5 rounded border-sauna-border text-sauna-info focus:ring-2 focus:ring-sauna-info sm:size-4"
                        />
                        <label htmlFor="es_academia" className="text-sm font-medium text-sauna-ink-secondary cursor-pointer">
                            Cliente de Academia (aplica tarifa especial)
                        </label>
                    </div>

                    {/* Botones */}
                    <div className="flex flex-col-reverse gap-2 border-t border-sauna-border pt-4 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={onClose}
                            className="sm:min-w-28"
                            disabled={isLoading}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="submit"
                            className="sm:min-w-44"
                            isLoading={isLoading}
                            icon={<UserPlus className="w-4 h-4" />}
                        >
                            {isExisting ? 'Seleccionar Cliente' : 'Registrar Cliente'}
                        </Button>
                    </div>
                </form>
            </div>
        </Modal>
    );
}
