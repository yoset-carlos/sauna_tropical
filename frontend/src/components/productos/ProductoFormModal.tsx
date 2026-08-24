// frontend/src/components/productos/ProductoFormModal.tsx
import { useState, useEffect } from 'react';
import { Modal, Button, Input } from '../ui';
import { Package, DollarSign, Layers, Info, Timer } from 'lucide-react';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    producto?: any;
    categorias: any[];
    onSuccess: () => void;
    activeLocation: 'RECEPCION' | 'COCINA';
}

export function ProductoFormModal({ isOpen, onClose, producto, categorias, onSuccess, activeLocation }: Props) {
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
            precio_venta: normalizePrice(formData.precio_venta),
            precio_alquiler: normalizePrice(formData.precio_alquiler)
        };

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
        } catch (error: any) {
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
            title={producto ? '✏️ Editar Producto' : '➕ Nuevo Producto'}
            size="lg"
        >
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* SECCIÓN 1: INFORMACIÓN BÁSICA */}
                <div className="space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-sauna-border">
                        <Package className="w-5 h-5 text-sauna-green" />
                        <h3 className="font-bold text-sauna-ink">Información Básica</h3>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-bold text-sauna-ink-secondary flex items-center gap-2">
                            <span className="text-sauna-danger">*</span>
                            Nombre del Producto
                        </label>
                        <Input
                            placeholder={formData.ubicacion === 'COCINA' ? "Ej. Papa Amarilla, Aceite Vegetal, Naranjas" : "Ej. Coca Cola 500ml, Toalla de Baño"}
                            value={formData.nombre}
                            onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                            required
                            className="text-base"
                        />
                        {formData.categoria_id === '13' && (
                            <div className="flex gap-2">
                                {['1/2 Jarra', 'Jarra Entera', 'Vaso'].map(size => (
                                    <button
                                        key={size}
                                        type="button"
                                        onClick={() => {
                                            const baseName = formData.nombre.replace(/ (1\/2 Jarra|Jarra Entera|Vaso)$/, '');
                                            setFormData(prev => ({ ...prev, nombre: `${baseName} ${size} `.trim() }));
                                        }}
                                        className="px-3 py-1 text-xs font-bold bg-sauna-warning-soft text-sauna-warning rounded-control border border-sauna-warning/20 hover:bg-sauna-warning-soft transition-[color,background-color,border-color,transform] active:scale-95"
                                    >
                                        + {size}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-sauna-ink-secondary flex items-center gap-2">
                                <Layers className="w-4 h-4 text-sauna-ink-muted" />
                                <span className="text-sauna-danger">*</span>
                                Categoría
                            </label>
                            <select
                                className="w-full p-2.5 rounded-xl border border-sauna-border focus:ring-2 focus:ring-sauna-green font-medium bg-sauna-surface text-base"
                                value={formData.categoria_id}
                                onChange={(e) => {
                                    const catId = e.target.value;
                                    const isAlquilerCat = catId === '4';
                                    setFormData(prev => ({
                                        ...prev,
                                        categoria_id: catId,
                                        tipo: isAlquilerCat ? 'ALQUILER' : prev.tipo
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
                            <label className="text-sm font-bold text-sauna-ink-secondary flex items-center gap-2">
                                <Info className="w-4 h-4 text-sauna-ink-muted" />
                                Tipo de Producto
                            </label>
                            <select
                                className="w-full p-2.5 rounded-xl border border-sauna-border focus:ring-2 focus:ring-sauna-green font-medium bg-sauna-surface text-base"
                                value={formData.tipo}
                                onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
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
                                className="w-full p-2.5 rounded-xl border border-sauna-border focus:ring-2 focus:ring-sauna-warning font-medium bg-sauna-surface text-base"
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
                    <div className="flex items-center gap-2 pb-2 border-b border-sauna-border">
                        <DollarSign className="w-5 h-5 text-sauna-green" />
                        <h3 className="font-bold text-sauna-ink">Precios</h3>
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
                                <p className="text-xs text-sauna-ink-secondary">Precio por alquilar este producto</p>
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
                                <p className="text-xs text-sauna-ink-secondary">
                                    {formData.ubicacion === 'COCINA'
                                        ? 'Solo si vendes este insumo directamente'
                                        : 'Precio al que vendes al cliente'}
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* SECCIÓN 3: INVENTARIO */}
                {formData.categoria_id !== '3' && formData.categoria_id !== '13' && formData.categoria_id !== '5' && formData.categoria_id !== '4' && formData.tipo !== 'ALQUILER' && (
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 pb-2 border-b border-sauna-border">
                            <Layers className="w-5 h-5 text-sauna-green" />
                            <h3 className="font-bold text-sauna-ink">Control de Inventario</h3>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-sauna-ink-secondary">
                                    Stock Inicial
                                </label>
                                <Input
                                    type="number"
                                    value={formData.stock}
                                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                                    className="text-base font-semibold"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-bold text-sauna-danger">
                                    Stock Mínimo (Alerta)
                                </label>
                                <Input
                                    type="number"
                                    value={formData.stock_minimo}
                                    onChange={(e) => setFormData({ ...formData, stock_minimo: e.target.value })}
                                    className="text-base font-semibold border-sauna-danger/20 focus:border-sauna-danger"
                                />
                                <p className="text-xs text-sauna-ink-secondary">Te alertaremos cuando llegue a este nivel</p>
                            </div>
                        </div>
                    </div>
                )}

                {(formData.categoria_id === '3' || formData.categoria_id === '13' || formData.categoria_id === '5' || formData.categoria_id === '4' || formData.tipo === 'ALQUILER') && (
                    <div className="bg-sauna-info-soft border border-sauna-info/20 rounded-xl p-4">
                        <div className="flex items-start gap-3">
                            <Info className="w-5 h-5 text-sauna-info mt-0.5" />
                            <div className="w-full">
                                <p className="text-sm font-bold text-sauna-info">Producto sin control de stock</p>
                                <p className="text-xs text-sauna-info mt-1 mb-2">
                                    {formData.categoria_id === '3'
                                        ? 'Los productos de la categoría "Comidas" se consideran ilimitados y no requieren control de inventario.'
                                        : formData.categoria_id === '13'
                                            ? 'Los productos de "Bebidas Preparadas" se preparan al momento y no requieren control de inventario.'
                                            : (formData.tipo === 'ALQUILER' || formData.categoria_id === '4')
                                                ? 'Los productos de Alquiler tienen stock ilimitado en este sistema.'
                                                : 'Los Servicios son intangibles y no tienen stock físico.'
                                    }
                                </p>

                                {formData.categoria_id === '5' && (
                                    <div className="mt-3 pt-3 border-t border-sauna-info/20">
                                        <label className="text-sm font-bold text-sauna-info flex items-center gap-2 mb-1">
                                            <Timer className="w-4 h-4" />
                                            Duración del Servicio (Minutos)
                                        </label>
                                        <Input
                                            type="number"
                                            placeholder="Ej. 30"
                                            value={formData.duracion_minutos}
                                            onChange={(e) => setFormData({ ...formData, duracion_minutos: e.target.value })}
                                            className="bg-sauna-surface border-sauna-info focus:border-sauna-info font-semibold text-sauna-info"
                                        />
                                        <p className="text-xs text-sauna-info mt-1">
                                            Tiempo estimado para controlar la ocupación de cabinas/recursos.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* SECCIÓN 4: ESTADO */}
                <div className="flex items-center gap-3 p-4 bg-sauna-control rounded-xl border border-sauna-border">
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
                <div className="flex gap-3 pt-4 border-t border-sauna-border">
                    <Button
                        type="button"
                        variant="secondary"
                        className="flex-1"
                        onClick={onClose}
                        disabled={isLoading}
                    >
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        className="flex-[2] bg-sauna-green hover:bg-sauna-green-hover font-bold"
                        isLoading={isLoading}
                    >
                        {producto ? '💾 Guardar Cambios' : '✨ Crear Producto'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
