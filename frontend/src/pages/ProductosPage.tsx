// frontend/src/pages/ProductosPage.tsx
import { useState, useEffect, useMemo } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
    Package,
    Plus,
    Search,
    Filter,
    Edit,
    ArrowUpDown,
    Store,
    ChefHat,
    Utensils,
    MinusCircle,
    Trash2
} from 'lucide-react';
import { Spinner, Badge, Button, DataTable, BusquedaDiferida } from '../components/ui';
import api from '../api/axios.config';
import toast from 'react-hot-toast';
import { useMutation } from '@tanstack/react-query';

// Modales
import { ProductoFormModal } from '../components/productos/ProductoFormModal';
import { AjusteStockModal } from '../components/productos/AjusteStockModal';
import { useConfirmacion } from '../components/ui';

export default function ProductosPage() {
    const queryClient = useQueryClient();
    const confirmar = useConfirmacion();
    const [busquedaAplicada, setBusquedaAplicada] = useState('');
    const [filterCategory, setFilterCategory] = useState('ALL');
    const { currentRole } = useAuthStore();
    const [activeLocation, setActiveLocation] = useState<'RECEPCION' | 'COCINA'>('RECEPCION');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isAjusteOpen, setIsAjusteOpen] = useState(false);
    const [selectedProducto, setSelectedProducto] = useState<any>(null);

    // Resetear filtro al cambiar de ubicación
    useEffect(() => {
        setFilterCategory('ALL');
    }, [activeLocation]);

    // 1. Obtener Productos
    // Sin `staleTime: 0` ni `gcTime: 0`: anulaban la caché global de App.tsx, así
    // que cada visita volvía a descargar los 120 KB del catálogo y mostraba el
    // spinner de pantalla completa. Las mutaciones de abajo ya invalidan la
    // consulta, que es lo que de verdad mantiene los datos frescos.
    const { data: productos, isLoading: isLoadingProds } = useQuery({
        queryKey: ['productos'],
        queryFn: async () => {
            const res = await api.get('/productos');
            return res.data.data;
        },
    });

    // 2. Obtener Categorías
    const { data: categorias } = useQuery({
        queryKey: ['categorias'],
        queryFn: async () => {
            const res = await api.get('/categorias');
            return res.data.data;
        },
    });

    // Memoizado para que un re-render que no cambie los filtros no vuelva a
    // recorrer los 277 productos con cuatro `toLowerCase()` cada uno.
    const termino = busquedaAplicada.toLowerCase();
    const filteredProductos = useMemo(() => productos?.filter((p: any) => {
        // Excluir Migrados (ID 10) explícitamente de la vista de Inventario (Servicios ID 5 ahora se muestran)
        if (p.categoria_id === 10) return false;

        // Para usuario COCINA: solo mostrar Bebidas (1), Comidas (3) y Bebidas Preparadas y Más (13)
        if (currentRole?.nombre === 'COCINA') {
            if (p.categoria_id !== 1 && p.categoria_id !== 3 && p.categoria_id !== 13) return false;

            // Filtrar productos de "Fines de Semana" según el día actual
            if (p.solo_fines_semana) {
                const today = new Date().getDay(); // 0 = Domingo, 6 = Sábado
                const isWeekend = today === 0 || today === 6;
                if (!isWeekend) return false; // No mostrar en días de semana
            }
        }

        const matchesSearch = p.nombre.toLowerCase().includes(termino) ||
            (p.codigo && p.codigo.toLowerCase().includes(termino));
        const matchesCategory = filterCategory === 'ALL' || String(p.categoria_id) === filterCategory;
        // Asumir RECEPCION si no tiene ubicación definida (compatibilidad)
        const prodLocation = p.ubicacion || 'RECEPCION';
        const matchesLocation = prodLocation === activeLocation;

        return matchesSearch && matchesCategory && matchesLocation;
    }), [productos, termino, filterCategory, activeLocation, currentRole?.nombre]);

    const handleEdit = (producto: any) => {
        setSelectedProducto(producto);
        setIsFormOpen(true);
    };

    const handleAjuste = (producto: any) => {
        setSelectedProducto(producto);
        setIsAjusteOpen(true);
    };

    const handleNew = () => {
        setSelectedProducto(null);
        setIsFormOpen(true);
    };

    const deleteMutation = useMutation({
        mutationFn: (id: number) => api.post(`/productos/delete?id=${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['productos'] });
            toast.success('Producto eliminado correctamente');
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.error || 'Error al eliminar producto');
        }
    });

    const handleDelete = async (producto: any) => {
        const { ok } = await confirmar({
            titulo: `Eliminar «${producto.nombre}»`,
            descripcion: 'Deja de aparecer en el catálogo. No se puede deshacer.',
            tono: 'peligro',
            textoConfirmar: 'Eliminar producto',
        });
        if (!ok) return;

        setSelectedProducto(producto);
        deleteMutation.mutate(producto.id);
    };

    // Acotado a 60vh: con `h-screen` dentro de `main` la página crecía un
    // viewport entero y aparecía una barra de scroll que se iba al cargar.
    if (isLoadingProds) {
        return (
            <div className="h-[60vh] flex items-center justify-center">
                <Spinner size="lg" />
            </div>
        );
    }

    return (
        <div className="space-y-5 pb-16">
            {/* Header */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="min-w-0">
                    <h1 className="text-2xl font-semibold tracking-tight text-sauna-ink">Inventario</h1>
                    <p className="mt-1 text-base text-sauna-ink-secondary sm:text-sm">Stock, precios y disponibilidad en Recepción y Cocina.</p>
                </div>

                <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-center gap-1 rounded-[10px] bg-sauna-control p-1">
                    <button
                        onClick={() => setActiveLocation('RECEPCION')}
                        className={`flex min-h-9 flex-1 items-center justify-center gap-2 rounded-[8px] px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-sauna-green ${activeLocation === 'RECEPCION'
 ? 'bg-sauna-surface text-sauna-green shadow-[var(--sauna-sombra-menu)]'
 : 'text-sauna-ink-secondary hover:bg-sauna-surface/60 hover:text-sauna-ink'
 }`}
                    >
                        <Store className="w-4 h-4" />
                        Recepción (Ventas)
                    </button>
                    <button
                        onClick={() => setActiveLocation('COCINA')}
                        className={`flex min-h-9 flex-1 items-center justify-center gap-2 rounded-[8px] px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-sauna-green ${activeLocation === 'COCINA'
 ? 'bg-sauna-surface text-sauna-green shadow-[var(--sauna-sombra-menu)]'
 : 'text-sauna-ink-secondary hover:bg-sauna-surface/60 hover:text-sauna-ink'
 }`}
                    >
                        <ChefHat className="w-4 h-4" />
                        Cocina (Costos)
                    </button>
                </div>

                <Button
                    variant="primary"
                    className="w-full sm:w-auto"
                    onClick={handleNew}
                >
                    <Plus className="w-4 h-4" />
                    Nuevo {activeLocation === 'COCINA' ? 'Insumo' : 'Producto'}
                </Button>
                </div>
            </div>

            {/* Filtros Modernos */}
            <div className="space-y-3">
                {/* Tabs de Categorías */}
                <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Categorías de inventario">
                    <button
                        onClick={() => setFilterCategory('ALL')}
                        className={`
 min-h-9 whitespace-nowrap rounded-[10px] px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-sauna-green
 ${filterCategory === 'ALL'
 ? 'bg-sauna-green-soft text-sauna-green ring-1 ring-sauna-green/20'
 : 'bg-sauna-control text-sauna-ink-secondary hover:bg-sauna-border hover:text-sauna-ink'
 }
 `}
                    >
                        Todo
                    </button>
                    {categorias
                        ?.filter((cat: any) => {
                            // Para usuario COCINA: mostrar Bebidas (1), Comidas (3) y Bebidas Preparadas y Más (13)
                            if (currentRole?.nombre === 'COCINA') {
                                return cat.id === 1 || cat.id === 3 || cat.id === 13;
                            }

                            // Para otros usuarios: filtrar por ubicación
                            const catLoc = cat.ubicacion || 'RECEPCION';

                            // Asegurar que SERVICIOS siempre se vea en RECEPCION sin importar su ubicacion en DB
                            if (activeLocation === 'RECEPCION' && cat.nombre.toUpperCase().includes('SERVICIO')) {
                                return true;
                            }

                            return catLoc === activeLocation;
                        })
                        .sort((a: any, b: any) => {
                            const order: Record<string, number> = {
                                'BEBIDAS': 1,
                                'BEBIDAS PREPARADAS': 2,
                                'BEBIDAS PREPARADAS Y MÁS': 2,
                                'SNACKS': 3,
                                'COMIDAS': 4,
                                'SERVICIOS': 5,
                                'ALQUILER': 6,
                                'HIGIENE Y CUIDADO': 7,
                                'ROPA Y ACCESORIOS': 8
                            };
                            const nameA = a.nombre.toUpperCase();
                            const nameB = b.nombre.toUpperCase();
                            return (order[nameA] || 99) - (order[nameB] || 99);
                        })
                        .map((cat: any) => (
                            <button
                                key={cat.id}
                                onClick={() => setFilterCategory(String(cat.id))}
                                className={`
 min-h-9 whitespace-nowrap rounded-[10px] px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-sauna-green
 ${filterCategory === String(cat.id)
 ? 'bg-sauna-green-soft text-sauna-green ring-1 ring-sauna-green/20'
 : 'bg-sauna-control text-sauna-ink-secondary hover:bg-sauna-border hover:text-sauna-ink'
 }
 `}
                            >
                                {cat.nombre.replace(/\s*\(.*?\)\s*/g, '')}
                            </button>
                        ))
                    }
                </div>

                {/* Barra de Búsqueda */}
                <BusquedaDiferida onBuscar={setBusquedaAplicada}>
                    {(texto, setTexto) => (
                        <div className="relative max-w-2xl">
                            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sauna-ink-muted">
                                <Search className="size-4" />
                            </div>
                            <input
                                aria-label="Buscar en el inventario"
                                className="min-h-10 w-full rounded-[10px] border border-sauna-border-strong bg-sauna-control py-2 pr-10 pl-9 text-base text-sauna-ink outline-none placeholder:text-sauna-ink-muted focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/30 sm:text-sm"
                                placeholder={activeLocation === 'COCINA' ? "Buscar insumo, fruta, verdura..." : "Buscar producto por nombre o código..."}
                                value={texto}
                                onChange={(e) => setTexto(e.target.value)}
                            />
                            <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                                <Filter className="size-4 text-sauna-ink-muted" />
                            </div>
                        </div>
                    )}
                </BusquedaDiferida>
            </div>

            {/* Tabla de Productos */}
            <section aria-label="Productos del inventario" className="min-w-0">
                <DataTable
                    rows={filteredProductos}
                    rowKey={(p: any) => p.id}
                    // 277 productos de golpe eran 12.700 nodos solo en la tabla.
                    // Para encontrar uno concreto está el buscador, que filtra
                    // sobre el catálogo entero, no sobre la página visible.
                    pageSize={50}
                    minWidth="760px"
                    tbodyClassName="divide-y divide-sauna-border"
                    empty={
                        <div className="py-14 text-center">
                            {activeLocation === 'COCINA' ? (
                                <ChefHat className="mx-auto size-8 text-sauna-ink-muted" />
                            ) : (
                                <Package className="mx-auto size-8 text-sauna-ink-muted" />
                            )}
                            <p className="mt-3 text-base text-sauna-ink-muted sm:text-sm">No hay productos en {activeLocation === 'COCINA' ? 'Cocina' : 'Recepción'} con esos filtros.</p>
                        </div>
                    }
                    columns={[
                        {
                            key: 'producto',
                            header: activeLocation === 'COCINA' ? 'Artículo / Insumo' : 'Producto',
                            mobile: 'title',
                            ordenar: (p: any) => p.nombre || null,
                            headerClassName: 'pl-6',
                            cellClassName: 'pl-6',
                            cell: (p: any) => (
                                        <div className="flex items-center gap-3">
                                            <div className={`w-10 h-10 rounded-control flex items-center justify-center overflow-hidden ${activeLocation === 'COCINA' ? 'bg-sauna-warning-soft text-sauna-warning' : 'bg-sauna-control text-sauna-ink-muted'}`}>
                                                {p.imagen ? (
                                                    <img src={p.imagen} alt={p.nombre} className="w-full h-full object-cover" />
                                                ) : activeLocation === 'COCINA' ? (
                                                    <Utensils className="w-5 h-5" />
                                                ) : (
                                                    <Package className="w-5 h-5" />
                                                )}
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                    <p className={`font-bold leading-none text-sauna-ink`}>{p.nombre}</p>
                                                    {p.solo_fines_semana && (
                                                        <Badge variant="warning" className="text-2xs px-2 py-0.5">
                                                            🗓️ Fines de Semana
                                                        </Badge>
                                                    )}
                                                </div>
                                                {!(activeLocation === 'COCINA' && p.categoria_id === 3) && (
                                                    <p className={`text-xs font-mono mt-1 uppercase text-sauna-ink-muted`}>
                                                        {p.codigo || (activeLocation === 'COCINA' ? 'INSUMO' : 'SIN CODIGO')}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                            ),
                        },
                        {
                            key: 'tipo',
                            header: activeLocation === 'COCINA' ? 'Unidad' : 'Tipo / Cat',
                            cell: (p: any) => activeLocation === 'COCINA' ? (
                                            <Badge variant="neutral" className="font-mono text-xs">
                                                {p.unidad_medida || 'UND'}
                                            </Badge>
                                        ) : (
                                            <div className="space-y-1">
                                                <Badge variant="neutral" className="text-2xs uppercase">{p.tipo}</Badge>
                                                <p className="text-xs text-sauna-ink-secondary font-medium">{p.categoria_nombre || 'Sin cat.'}</p>
                                            </div>
                            ),
                        },
                        {
                            key: 'precio',
                            header: activeLocation === 'COCINA' ? 'Costo / Estado' : 'Precio / Costo',
                            ordenar: (p: any) => Number(p.precio_venta ?? p.precio_compra) || 0,
                            cell: (p: any) => activeLocation === 'COCINA' ? (
                                            <div className="flex items-center gap-2">
                                                {p.stock <= p.stock_minimo ? (
                                                    <Badge variant="error" dots>Crítico</Badge>
                                                ) : p.stock <= p.stock_minimo * 1.5 ? (
                                                    <Badge variant="warning" dots>Bajo</Badge>
                                                ) : (
                                                    <Badge variant="success" dots>Disponible</Badge>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="space-y-1">
                                                <p className={`font-bold ${p.tipo === 'ALQUILER' ? 'text-sauna-info' : 'text-sauna-green'}`}>
                                                    S/ {parseFloat(p.tipo === 'ALQUILER' ? p.precio_alquiler : p.precio_venta).toFixed(2)}
                                                    {p.tipo === 'ALQUILER' && <span className="text-2xs ml-1 font-normal opacity-70">(Alq)</span>}
                                                </p>
                                                <p className="text-2xs text-sauna-ink-muted">Costo: S/ {parseFloat(p.costo).toFixed(2)}</p>
                                            </div>
                            ),
                        },
                        {
                            key: 'cantidad',
                            header: 'Cantidad Actual',
                            align: 'center',
                            // Lo que de verdad se busca aqui es «que esta a punto
                            // de acabarse», y por eso ordena por stock crudo.
                            ordenar: (p: any) => Number(p.stock) || 0,
                            mobile: 'meta',
                            cell: (p: any) => p.tipo === 'SERVICIO' || p.tipo === 'ALQUILER' || activeLocation === 'COCINA' && (p.categoria_id === 3 || p.categoria_id === 13) ? (
                                            <div className="flex flex-col items-center gap-1">
                                                    <Badge variant="neutral" className="text-xs">Ilimitado</Badge>
                                                <p className="text-2xs text-sauna-ink-muted">Sin control de stock</p>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center gap-1">
                                                <p className={`text-xl font-black ${p.stock <= p.stock_minimo
                                                    ? 'text-sauna-danger'
                                                    : 'text-sauna-ink'
                                                    }`}>
                                                    {p.stock} <span className={`text-xs font-normal text-sauna-ink-secondary`}>{activeLocation === 'COCINA' ? (p.unidad_medida || 'UND') : ''}</span>
                                                </p>
                                            </div>
                            ),
                        },
                        {
                            key: 'acciones',
                            header: 'Acciones',
                            align: 'right',
                            mobile: 'actions',
                            headerClassName: 'pr-6',
                            cellClassName: 'pr-6',
                            cell: (p: any) => (
                                        <div className="flex items-center justify-end gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                className={`bg-sauna-surface hover:bg-sauna-green-soft text-sauna-green border-sauna-border`}
                                                title="Abastecer / Ajustar Stock"
                                                onClick={() => handleAjuste(p)}
                                                disabled={p.tipo === 'SERVICIO' && activeLocation !== 'COCINA' || p.categoria_id === 3 || p.categoria_id === 13}
                                            >
                                                {activeLocation === 'COCINA' ? <Plus className="w-4 h-4" /> : <ArrowUpDown className="w-4 h-4" />}
                                                {activeLocation === 'COCINA' && <span className="ml-1 text-xs">Abastecer</span>}
                                            </Button>

                                            {activeLocation === 'COCINA' && p.categoria_id !== 3 && p.categoria_id !== 13 && (
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    className="bg-sauna-surface hover:bg-sauna-warning-soft text-sauna-warning border-sauna-border"
                                                    title="Registrar Salida / Merma"
                                                    onClick={() => {
                                                        // TODO: Implementar Salida de Cocina (Merma/Consumo)
                                                        handleAjuste(p); // Por ahora usamos el mismo modal, luego haremos uno específico
                                                    }}
                                                >
                                                    <MinusCircle className="w-4 h-4" />
                                                    <span className="ml-1 text-xs">Salida</span>
                                                </Button>
                                            )}

                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                className="bg-sauna-surface hover:bg-sauna-ink hover:text-sauna-canvas border-sauna-border"
                                                onClick={() => handleEdit(p)}
                                            >
                                                <Edit className="w-4 h-4" />
                                            </Button>

                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                className="bg-sauna-surface hover:bg-sauna-danger hover:text-sauna-on-accent border-sauna-border text-sauna-danger"
                                                onClick={() => handleDelete(p)}
                                                isLoading={deleteMutation.isPending && selectedProducto?.id === p.id}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                            ),
                        },
                    ]}
                />

            </section>

            {/* Modales */}
            {isFormOpen && (
                <ProductoFormModal
                    isOpen={isFormOpen}
                    onClose={() => setIsFormOpen(false)}
                    producto={selectedProducto}
                    onSuccess={() => {
                        queryClient.invalidateQueries({ queryKey: ['productos'] });
                        setIsFormOpen(false);
                    }}
                    categorias={categorias}
                    activeLocation={activeLocation}
                />
            )}

            {isAjusteOpen && selectedProducto && (
                <AjusteStockModal
                    isOpen={isAjusteOpen}
                    onClose={() => setIsAjusteOpen(false)}
                    producto={selectedProducto}
                    onSuccess={() => {
                        queryClient.invalidateQueries({ queryKey: ['productos'] });
                        setIsAjusteOpen(false);
                    }}
                />
            )}
        </div>
    );
}
