import type { ErrorApi } from '../../api/error';
// frontend/src/components/productos/ProductoFormModal.tsx
import { useState, useEffect } from 'react';
import { Modal, Button, Input } from '../ui';
import { Info, Timer, DollarSign } from 'lucide-react';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    producto?: null | { codigo: string; nombre: string; categoria_id: number; tipo: string; ubicacion: 'COCINA' | 'RECEPCION'; unidad_medida: string; descripcion: string; precio_venta: number; precio_alquiler: number; stock: number; stock_minimo: number; controla_stock: number; activo: number; duracion_minutos: number; id: number };
    categorias: {ubicacion:string;id:number;nombre:string;tipo:string;activo:number}[];
    onSuccess: () => void;
    activeLocation: 'RECEPCION' | 'COCINA';
}

export function ProductoFormModal({ isOpen, onClose, producto, categorias, onSuccess, activeLocation }: Props) {
    const defaultStockControl = (tipo: string, categoriaId: string | number) =>
        tipo !== 'SERVICIO' && tipo !== 'ALQUILER' && ![3, 4, 5, 13].includes(Number(categoriaId));
    const [formData, setFormData] = useState({
        codigo: '',
        nombre: '',
        categoria_id: '',
        tipo: 'VENTA',
        ubicacion: activeLocation,
        unidad_medida: 'UND',
        descripcion: '',
        precio_venta: '',
        precio_alquiler: '',
        stock: '0',
        stock_minimo: '5',
        controla_stock: true,
        activo: 1,
        duracion_minutos: ''
    });
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (producto) {
            setFormData({
                codigo: producto.codigo || '',
                nombre: producto.nombre || '',
                categoria_id: producto.categoria_id?.toString() || '',
                tipo: producto.tipo || 'VENTA',
                ubicacion: producto.ubicacion || activeLocation,
                unidad_medida: producto.unidad_medida || 'UND',
                descripcion: producto.descripcion || '',
                precio_venta: producto.precio_venta?.toString() || '',
                precio_alquiler: producto.precio_alquiler?.toString() || '',
                stock: producto.stock?.toString() || '0',
                stock_minimo: producto.stock_minimo?.toString() || '5',
                controla_stock: producto.controla_stock === undefined
                    ? defaultStockControl(producto.tipo || 'VENTA', producto.categoria_id || '')
                    : Boolean(Number(producto.controla_stock)),
                activo: producto.activo ? 1 : 0,
                duracion_minutos: producto.duracion_minutos?.toString() || ''
            });
        } else {
            // Reset form for new product with current activeLocation
            setFormData({
                codigo: '',
                nombre: '',
                categoria_id: '',
                tipo: 'VENTA',
                ubicacion: activeLocation,
                unidad_medida: 'UND',
                descripcion: '',
                precio_venta: '',
                precio_alquiler: '',
                stock: '0',
                stock_minimo: '5',
                controla_stock: true,
                activo: 1,
                duracion_minutos: ''
            });
        }
    }, [producto, activeLocation]);

    const normalizePrice = (val: string) => {
        return val.replace(',', '.').replace(/[^\d.]/g, '');
    };

    const handlePriceInputChange = (field: string, value: string) => {
        // Allow digits, dots and commas for typing
        const regex = /^[0-9.,]*$/;
        if (regex.test(value)) {
            setFormData(prev => ({ ...prev, [field]: value }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Normalize prices before sending
        const submitData = {
            ...formData,
            stock: formData.controla_stock ? formData.stock : '0',
            precio_venta: normalizePrice(formData.precio_venta),
            precio_alquiler: normalizePrice(formData.precio_alquiler)
        };

        if (producto) {
            const original = Boolean(Number(producto.controla_stock));
            if (formData.controla_stock === original) delete (submitData as Partial<typeof submitData>).controla_stock;
            else Object.assign(submitData, { controla_stock_anterior: original });
        }

        console.log('🚀 Form submitted with data:', submitData);
        setIsLoading(true);
        try {
            console.log('📤 Sending request to backend...');
            if (producto) {
                await api.post(`/productos/update?id=${producto.id}`, submitData);
            } else {
                const response = await api.post('/productos', submitData);
                console.log('✅ Backend response:', response.data);
            }
            console.log('✅ Product saved successfully');
            onSuccess();
            onClose();
        } catch (cause) {
            const error = cause as ErrorApi;
            console.error('❌ Error al guardar producto:', error);
            console.error('❌ Error response:', error.response);
            let msg = error.response?.data?.error || error.message || 'Error desconocido';
            if (typeof msg === 'object') {
                msg = JSON.stringify(msg);
            }
            toast.error(`No se pudo guardar el producto. ${msg}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={producto ? 'Editar producto' : 'Nuevo producto'}
            size="lg"
        >
            <form onSubmit={handleSubmit} className="min-w-0 space-y-5 pb-2 sm:pb-0">
                {/* SECCIÓN 1: INFORMACIÓN BÁSICA */}
                <div className="space-y-4">
                    <div className="border-b border-sauna-border pb-2">
                        <h3 className="text-sm font-semibold text-sauna-ink">Información básica</h3>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-bold text-sauna-ink-secondary flex items-center gap-2">
                            Nombre del producto <span className="text-sauna-danger">*</span>
                        </label>
                        <Input
                            placeholder={formData.ubicacion === 'COCINA' ? "Ej. Papa Amarilla, Aceite Vegetal, Naranjas" : "Ej. Coca Cola 500ml, Toalla de Baño"}
                            value={formData.nombre}
                            onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                            required
                            className="text-base"
                        />
                        {formData.categoria_id === '13' && (
                            <div className="flex flex-wrap gap-2">
                                {['1/2 Jarra', 'Jarra Entera', 'Vaso'].map(size => (
                                    <button
                                        key={size}
                                        type="button"
                                        onClick={() => {
                                            const baseName = formData.nombre.replace(/ (1\/2 Jarra|Jarra Entera|Vaso)$/, '');
                                            setFormData(prev => ({ ...prev, nombre: `${baseName} ${size} `.trim() }));
                                        }}
                                        className="min-h-8 rounded-[8px] bg-sauna-control px-3 py-1.5 text-sm font-semibold text-sauna-ink-secondary hover:bg-sauna-border focus-visible:outline-2 focus-visible:outline-sauna-green"
                                    >
                                        + {size}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-sauna-ink-secondary">
                                Categoría <span className="text-sauna-danger">*</span>
                            </label>
                            <select
                                aria-label="Categoría"
                                className="min-h-10 w-full rounded-[10px] border border-sauna-border-strong bg-sauna-control px-3 py-2 text-base text-sauna-ink outline-none focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/30 sm:text-sm"
                                value={formData.categoria_id}
                                onChange={(e) => {
                                    const catId = e.target.value;
                                    const isAlquilerCat = catId === '4';
                                    setFormData(prev => ({
                                        ...prev,
                                        categoria_id: catId,
                                        tipo: isAlquilerCat ? 'ALQUILER' : prev.tipo,
                                        ...(!producto ? { controla_stock: defaultStockControl(isAlquilerCat ? 'ALQUILER' : prev.tipo, catId) } : {}),
                                    }));
                                }}
                                required
                            >
                                <option value="">Seleccionar categoría...</option>
                                {categorias
                                    .filter(cat => {
                                        // Si es COCINA, solo mostrar categorías de cocina
                                        if (formData.ubicacion === 'COCINA') {
                                            return cat.ubicacion === 'COCINA';
                                        }
                                        // Si es RECEPCION, mostrar todo excepto Cocina
                                        return cat.ubicacion !== 'COCINA';
                                    })
                                    .sort((a, b) => {
                                        const order: Record<string, number> = {
                                            'BEBIDAS': 1,
                                            'SNACKS': 2,
                                            'COMIDAS': 3,
                                            'ALQUILER': 5,
                                            'HIGIENE Y CUIDADO': 6,
                                            'ROPA Y ACCESORIOS': 7
                                        };
                                        return (order[a.nombre.toUpperCase()] || 99) - (order[b.nombre.toUpperCase()] || 99);
                                    })
                                    .map(cat => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.nombre}
                                        </option>
                                    ))
                                }
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-sauna-ink-secondary">
                                Tipo de producto
                            </label>
                            <select
                                aria-label="Tipo de producto"
                                className="min-h-10 w-full rounded-[10px] border border-sauna-border-strong bg-sauna-control px-3 py-2 text-base text-sauna-ink outline-none focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/30 sm:text-sm"
                                value={formData.tipo}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    tipo: e.target.value,
                                    ...(!producto ? { controla_stock: defaultStockControl(e.target.value, formData.categoria_id) } : {}),
                                })}
                                required
                            >
                                {formData.ubicacion === 'COCINA' ? (
                                    <>
                                        <option value="VENTA">Consumible (Alimento/Insumo)</option>
                                        <option value="ALQUILER">Activo (Vajilla/Utensilio)</option>
                                    </>
                                ) : (
                                    <>
                                        <option value="VENTA">Venta Directa</option>
                                        <option value="ALQUILER">Alquiler</option>
                                    </>
                                )}
                            </select>
                        </div>
                    </div>

                    {formData.ubicacion === 'COCINA' && (
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-sauna-ink-secondary">Unidad de Medida</label>
                            <select
                                aria-label="Unidad de medida"
                                className="min-h-10 w-full rounded-[10px] border border-sauna-border-strong bg-sauna-control px-3 py-2 text-base text-sauna-ink outline-none focus:border-sauna-green focus:ring-2 focus:ring-sauna-green/30 sm:text-sm"
                                value={formData.unidad_medida}
                                onChange={(e) => setFormData({ ...formData, unidad_medida: e.target.value })}
                            >
                                <option value="UND">Unidad (Und)</option>
                                <option value="1/2 JARRA">1/2 Jarra</option>
                                <option value="JARRA">Jarra Entera</option>
                                <option value="VASO">Vaso</option>
                                <option value="KG">Kilogramos (Kg)</option>
                                <option value="LT">Litros (Lt)</option>
                                <option value="PQ">Paquete/Bolsa</option>
                                <option value="GR">Gramos (gr)</option>
                                <option value="ML">Mililitros (ml)</option>
                            </select>
                        </div>
                    )}
                </div>

                {/* SECCIÓN 2: PRECIOS */}
                <div className="space-y-4">
                    <div className="border-b border-sauna-border pb-2">
                        <h3 className="text-sm font-semibold text-sauna-ink">Precios</h3>
                    </div>

                    <div className="grid grid-cols-1 gap-4">

                        {formData.tipo === 'ALQUILER' ? (
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-sauna-info flex items-center gap-2">
                                    <DollarSign className="w-4 h-4" />
                                    Precio de Alquiler
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sauna-info font-bold">S/</span>
                                    <Input
                                        type="text"
                                        inputMode="decimal"
                                        value={formData.precio_alquiler}
                                        onChange={(e) => handlePriceInputChange('precio_alquiler', e.target.value)}
                                        placeholder="0.00"
                                        className="pl-10 text-base font-semibold border-sauna-info/20 focus:border-sauna-info"
                                    />
                                </div>
                                <p className="text-sm text-sauna-ink-secondary">Precio por alquilar este producto</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-sauna-green flex items-center gap-2">
                                    <DollarSign className="w-4 h-4" />
                                    {formData.ubicacion === 'COCINA' ? 'Precio de Venta (Opcional)' : 'Precio de Venta'}
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sauna-green font-bold">S/</span>
                                    <Input
                                        type="text"
                                        inputMode="decimal"
                                        value={formData.precio_venta}
                                        onChange={(e) => handlePriceInputChange('precio_venta', e.target.value)}
                                        placeholder="0.00"
                                        className="pl-10 text-base font-semibold border-sauna-green/20 focus:border-sauna-green"
                                    />
                                </div>
                                <p className="text-sm text-sauna-ink-secondary">
                                    {formData.ubicacion === 'COCINA'
                                        ? 'Solo si vendes este insumo directamente'
                                        : 'Precio al que vendes al cliente'}
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* SECCIÓN 3: INVENTARIO */}
                <div className="flex min-w-0 items-start gap-3 rounded-[10px] bg-sauna-control p-3 ring-1 ring-sauna-border">
                    <input
                        type="checkbox"
                        id="controla_stock"
                        checked={formData.controla_stock}
                        onChange={(e) => {
                            const controlaStock = e.target.checked;
                            setFormData({
                                ...formData,
                                controla_stock: controlaStock,
                                stock: controlaStock && producto && !Number(producto.controla_stock) ? '' : formData.stock,
                            });
                        }}
                        className="mt-0.5 h-5 w-5 rounded border-sauna-border-strong text-sauna-green focus:ring-sauna-green"
                    />
                    <label htmlFor="controla_stock" className="min-w-0 flex-1 cursor-pointer">
                        <span className="block text-sm font-bold text-sauna-ink">Controlar stock de este producto</span>
                        <span className="mt-1 block text-xs text-sauna-ink-muted">
                            {formData.controla_stock
                                ? 'Las ventas descuentan existencias y el sistema avisará cuando queden pocas.'
                                : 'Las ventas no descuentan existencias ni generan alertas de inventario.'}
                        </span>
                    </label>
                </div>

                {formData.controla_stock && (
                    <div className="space-y-4">
                        <div className="border-b border-sauna-border pb-2">
                            <h3 className="text-sm font-semibold text-sauna-ink">Control de inventario</h3>
                        </div>

                        {producto && !Number(producto.controla_stock) && (
                            <p className="rounded-lg bg-amber-50 p-3 text-sm font-medium text-amber-800">
                                Al activar el control, ingresa el stock físico actual para iniciar el seguimiento.
                            </p>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-sauna-ink-secondary">
                                    {producto && Boolean(Number(producto.controla_stock)) ? 'Stock disponible' : 'Stock inicial / disponible'}
                                </label>
                                <Input
                                    type="number"
                                    min="0"
                                    required
                                    disabled={!!producto && Boolean(Number(producto.controla_stock))}
                                    value={formData.stock}
                                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                                    className="text-base font-semibold"
                                />
                                {producto && Boolean(Number(producto.controla_stock)) && <p className="text-xs text-sauna-ink-secondary">Para modificar existencias, utiliza Ajustar stock.</p>}
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-bold text-sauna-danger">
                                    Stock Mínimo (Alerta)
                                </label>
                                <Input
                                    type="number"
                                    min="0"
                                    value={formData.stock_minimo}
                                    onChange={(e) => setFormData({ ...formData, stock_minimo: e.target.value })}
                                    className="text-base font-semibold border-sauna-danger/20 focus:border-sauna-danger"
                                />
                                <p className="text-sm text-sauna-ink-secondary">Te alertaremos cuando llegue a este nivel</p>
                            </div>
                        </div>
                    </div>
                )}

                {!formData.controla_stock && (formData.categoria_id === '3' || formData.categoria_id === '13' || formData.categoria_id === '5' || formData.categoria_id === '4' || formData.tipo === 'ALQUILER') && (
                    <div className="rounded-[10px] bg-sauna-info-soft p-4 ring-1 ring-sauna-info/20">
                        <div className="flex items-start gap-3">
                            <Info className="w-5 h-5 text-sauna-info mt-0.5" />
                            <div className="w-full">
                                <p className="text-sm font-bold text-sauna-info">Producto sin control de stock</p>
                                <p className="text-sm text-sauna-info mt-1 mb-2">
                                    {formData.categoria_id === '3'
                                        ? 'Los productos de la categoría "Comidas" se consideran ilimitados y no requieren control de inventario.'
                                        : formData.categoria_id === '13'
                                            ? 'Los productos de "Bebidas Preparadas" se preparan al momento y no requieren control de inventario.'
                                            : (formData.tipo === 'ALQUILER' || formData.categoria_id === '4')
                                                ? 'Los productos de Alquiler tienen stock ilimitado en este sistema.'
                                                : 'Los Servicios son intangibles y no tienen stock físico.'
                                    }
                                </p>

                            </div>
                        </div>
                    </div>
                )}

                {formData.categoria_id === '5' && (
                    <div className="space-y-2 rounded-[10px] bg-sauna-info-soft p-4 ring-1 ring-sauna-info/20">
                        <label className="text-sm font-bold text-sauna-info flex items-center gap-2">
                            <Timer className="w-4 h-4" />
                            Duración del Servicio (Minutos)
                        </label>
                        <Input
                            type="number"
                            min="1"
                            placeholder="Ej. 30"
                            value={formData.duracion_minutos}
                            onChange={(e) => setFormData({ ...formData, duracion_minutos: e.target.value })}
                            className="bg-sauna-surface border-sauna-info focus:border-sauna-info font-semibold text-sauna-info"
                        />
                        <p className="text-sm text-sauna-info">
                            Tiempo estimado para controlar la ocupación de cabinas/recursos.
                        </p>
                    </div>
                )}

                {/* SECCIÓN 4: ESTADO */}
                <div className="flex items-center gap-3 rounded-[10px] bg-sauna-control p-3 ring-1 ring-sauna-border">
                    <input
                        type="checkbox"
                        id="activo"
                        checked={formData.activo === 1}
                        onChange={(e) => setFormData({ ...formData, activo: e.target.checked ? 1 : 0 })}
                        className="w-5 h-5 rounded text-sauna-green focus:ring-sauna-green border-sauna-border-strong"
                    />
                    <label htmlFor="activo" className="text-sm font-bold text-sauna-ink-secondary flex-1">
                        Producto Activo / Disponible para Venta
                    </label>
                </div>

                {/* BOTONES */}
                <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-2 border-t border-sauna-border bg-sauna-elevated px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_16px_-12px_rgba(0,0,0,0.25)] sm:static sm:mx-0 sm:flex-row sm:justify-end sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-4 sm:shadow-none">
                    <Button
                        type="button"
                        variant="secondary"
                        className="w-full sm:w-auto"
                        onClick={onClose}
                        disabled={isLoading}
                    >
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        className="w-full sm:w-auto"
                        isLoading={isLoading}
                    >
                        {producto ? 'Guardar cambios' : 'Crear producto'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
