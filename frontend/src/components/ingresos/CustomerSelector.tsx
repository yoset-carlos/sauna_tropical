// frontend/src/components/ingresos/CustomerSelector.tsx
import { useState, useEffect } from 'react';
import { Search, UserPlus, CheckCircle2 } from 'lucide-react';
import { Input, Button, Card, Badge, Spinner } from '../ui';
import { NewCustomerModal } from './NewCustomerModal';
import api from '../../api/axios.config';

interface Customer {
    id: number;
    dni: string;
    nombre_completo: string;
    es_academia: boolean;
}

interface Props {
    onSelect: (customer: Customer) => void;
    selectedId?: number;
    registerLabel?: string;
}

export function CustomerSelector({ onSelect, selectedId }: Props) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<Customer[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [showResults, setShowResults] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [isRegistering, setIsRegistering] = useState(false);
    const [dniData, setDniData] = useState<{dni:string;nombre_completo:string;direccion:string;direccion_completa:string} | null>(null);
    const [isLoadingDni, setIsLoadingDni] = useState(false);

    // Detectar si el query es un DNI válido (8 dígitos)
    const isDni = (text: string) => /^\d{8}$/.test(text);

    useEffect(() => {
        const timer = setTimeout(async () => {
            if (query.length < 2) {
                setResults([]);
                return;
            }
            setIsLoading(true);
            try {
                const res = await api.get(`/clientes/search?q=${query}`);
                setResults(res.data.data);
                setShowResults(true);

                // Si no hay resultados y es un DNI válido, consultar Factiliza
                if (res.data.data.length === 0 && isDni(query)) {
                    setIsLoadingDni(true);
                    try {
                        const dniRes = await api.get(`/clientes/consultar-dni?dni=${query}`);
                        setDniData(dniRes.data.data);
                    } catch (error) {
                        console.error('Error consultando DNI:', error);
                        setDniData(null);
                    } finally {
                        setIsLoadingDni(false);
                    }
                } else {
                    setDniData(null);
                }
            } catch (e) {
                console.error(e);
            } finally {
                setIsLoading(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [query]);

    const handleAutoRegister = async () => {
        if (!dniData) return;
        setIsRegistering(true);
        try {
            const res = await api.post('/clientes', {
                dni: dniData.dni,
                nombre_completo: dniData.nombre_completo,
                direccion: dniData.direccion || dniData.direccion_completa || '',
                es_academia: false
            });
            onSelect(res.data.data);
            setQuery(res.data.data.nombre_completo);
            setDniData(null);
        } catch (error) {
            console.error('Error auto-registrando:', error);
            // Fallback al modal si algo falla
            setShowModal(true);
        } finally {
            setIsRegistering(false);
        }
    };

    return (
        <div className="relative w-full space-y-3">
            <div className="relative">
                <Input
                    label="Buscar Cliente"
                    placeholder="DNI, Nombre o Teléfono..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="pr-12 text-base font-semibold sm:text-sm"
                    icon={<Search className="size-4 text-sauna-ink-muted" />}
                />
                {isLoading && (
                    <div className="absolute right-4 top-10">
                        <Spinner size="sm" />
                    </div>
                )}
            </div>

            {showResults && results.length > 0 && (
                <Card className="absolute z-20 mt-1 w-full overflow-hidden bg-sauna-elevated p-1 sombra-menu ring-1 ring-sauna-border/70">
                    <div className="max-h-60 overflow-y-auto">
                        {results.map((c) => (
                            <div
                                key={c.id}
                                onClick={() => {
                                    onSelect(c);
                                    setShowResults(false);
                                    setQuery(c.nombre_completo);
                                }}
                                className="flex cursor-pointer items-center justify-between rounded-control p-3 hover:bg-sauna-green-soft"
                            >
                                <div>
                                    <p className="font-bold text-sauna-ink">{c.nombre_completo}</p>
                                    <p className="text-sm text-sauna-ink-secondary font-medium">DNI: {c.dni || 'N/A'}</p>
                                </div>
                                {c.es_academia && <Badge variant="info">Academia</Badge>}
                                {selectedId === c.id && <CheckCircle2 className="w-5 h-5 text-sauna-green" />}
                            </div>
                        ))}
                    </div>
                </Card>
            )}

            {query.length >= 2 && results.length === 0 && !isLoading && (
                <Card className="bg-sauna-control/60 p-4 ring-1 ring-sauna-border/70">
                    {isLoadingDni ? (
                        <div className="text-center py-4">
                            <Spinner size="sm" className="mx-auto mb-2 text-sauna-green" />
                            <p className="text-sm font-bold text-sauna-ink-secondary uppercase tracking-widest">Consultando RENIEC...</p>
                        </div>
                    ) : dniData ? (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <Badge variant="success" className="px-3 py-1 text-xs font-black uppercase tracking-widest">✓ DNI Encontrado</Badge>
                            </div>
                            <div className="rounded-control bg-sauna-surface p-3 ring-1 ring-sauna-green/20">
                                <p className="mb-1 text-sm font-semibold text-sauna-green">Nombre completo</p>
                                <p className="text-base font-bold text-sauna-ink">{dniData.nombre_completo}</p>
                            </div>

                            <div className="flex gap-2">
                                <Button
                                    variant="primary"
                                    className="flex-1"
                                    icon={isRegistering ? <Spinner size="sm" /> : <UserPlus className="size-4" />}
                                    onClick={handleAutoRegister}
                                    disabled={isRegistering}
                                >
                                    {isRegistering ? 'Procesando...' : 'Confirmar Datos del Cliente'}
                                </Button>
                                <Button
                                    variant="secondary"
                                    className="px-4"
                                    onClick={() => setShowModal(true)}
                                    disabled={isRegistering}
                                >
                                    Editar
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-2">
                            <p className="text-sm font-bold text-sauna-ink-secondary mb-4 tracking-tight">No se encontró al cliente en el sistema</p>
                            <Button
                                variant="secondary"
                                size="sm"
                                icon={<UserPlus className="w-4 h-4" />}
                                onClick={() => setShowModal(true)}
                                className="w-full"
                            >
                                Registrar Manualmente
                            </Button>
                        </div>
                    )}
                </Card>
            )}

            <NewCustomerModal
                isOpen={showModal}
                onClose={() => {
                    setShowModal(false);
                    setDniData(null);
                }}
                onSuccess={(customer) => {
                    onSelect(customer);
                    setQuery(customer.nombre_completo);
                    setDniData(null);
                }}
                initialData={dniData ?? undefined}
            />
        </div>
    );
}
