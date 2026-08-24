// frontend/src/components/layout/Header.tsx
import { useState, useEffect, useRef } from 'react';
import { Bell, User, ChevronDown, LogOut, Settings, PackageX, Menu, Wallet } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/axios.config';
import { NavLink, useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { useEsAdmin } from '../../hooks/useEsAdmin';
import { esCocina, inicioDe } from './navegacion';
import { SelectorTema } from './SelectorTema';

export function Header({ onMenuClick }: { onMenuClick?: () => void }) {
    const { user, currentRole, logout } = useAuthStore();
    const [isNotifOpen, setIsNotifOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const navigate = useNavigate();
    const esAdmin = useEsAdmin();

    // Cocina no maneja dinero ni stock: ni caja ni alertas de reposición.
    const operaCaja = !esCocina(currentRole?.nombre);

    const notifRef = useRef<HTMLDivElement>(null);
    const profileRef = useRef<HTMLDivElement>(null);

    const { data: lowStockProducts } = useQuery({
        queryKey: ['low-stock-alerts'],
        queryFn: async () => {
            const res = await api.get('/productos');
            const data = res.data.data;
            if (!Array.isArray(data)) return [];
            return data.filter((p: any) => p.stock <= p.stock_minimo);
        },
        refetchInterval: 60000,
        enabled: operaCaja,
    });

    /**
     * Estado de la caja, visible de forma permanente para quien la opera.
     *
     * La ficha de Caja pide que Recepción no tenga que ir a buscarlo: si intenta
     * cobrar con la caja cerrada, el sistema debe habérselo dicho antes. Comparte
     * `queryKey` con la pantalla de Caja y con `precargarRuta`, así que al abrir
     * o cerrar sesión de caja este indicador se refresca con ellas.
     */
    const { data: sesionCaja } = useQuery({
        queryKey: ['caja-sesion'],
        queryFn: async () => (await api.get('/caja/sesion-actual')).data.data,
        refetchInterval: 60000,
        enabled: operaCaja,
    });

    const cajaAbierta = Boolean(sesionCaja);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
                setIsNotifOpen(false);
            }
            if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
                setIsProfileOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <header className="h-16 shrink-0 flex items-center justify-between gap-2 px-4 md:px-6 sticky top-0 z-20 bg-sauna-surface border-b border-sauna-border print:hidden">
            <div className="flex items-center gap-3 min-w-0">
                {/* Abre la sidebar como drawer por debajo de lg */}
                <button
                    onClick={onMenuClick}
                    className="lg:hidden shrink-0 p-2 -ml-1 rounded-control text-sauna-ink-secondary transition-colors duration-150 hover:bg-sauna-control hover:text-sauna-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                    aria-label="Abrir menú"
                >
                    <Menu className="w-5 h-5" />
                </button>

                <button
                    onClick={() => navigate(inicioDe(currentRole?.nombre))}
                    className="flex items-center gap-2.5 min-w-0 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                >
                    <img
                        src="/logo-tropical.png?v=1"
                        alt=""
                        className="h-8 w-8 object-contain shrink-0"
                    />
                    <span className="hidden sm:block text-base font-semibold tracking-tight text-sauna-ink truncate">
                        Sauna Tropical
                    </span>
                </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
                {/* Estado de caja */}
                {operaCaja && (
                    <NavLink
                        to="/caja"
                        className={clsx(
                            'flex items-center gap-2 h-9 px-3 rounded-control border text-sm font-medium transition-colors duration-150',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green',
                            cajaAbierta
                                ? 'bg-sauna-green-soft border-sauna-green/20 text-sauna-green'
                                : 'bg-sauna-control border-sauna-border text-sauna-ink-secondary'
                        )}
                        title={cajaAbierta ? 'Caja abierta' : 'Caja cerrada'}
                    >
                        <Wallet className="w-4 h-4 shrink-0" />
                        <span className="hidden sm:inline">{cajaAbierta ? 'Caja abierta' : 'Caja cerrada'}</span>
                    </NavLink>
                )}

                {/* Alertas de stock */}
                {operaCaja && (
                    <div className="relative" ref={notifRef}>
                        <button
                            onClick={() => setIsNotifOpen(!isNotifOpen)}
                            aria-label="Alertas de stock"
                            aria-expanded={isNotifOpen}
                            className="relative p-2 rounded-control text-sauna-ink-secondary transition-colors duration-150 hover:bg-sauna-control hover:text-sauna-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                        >
                            <Bell className="w-5 h-5" />
                            {lowStockProducts && lowStockProducts.length > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-sauna-danger text-sauna-on-accent text-xs font-semibold rounded-full flex items-center justify-center cifras">
                                    {lowStockProducts.length}
                                </span>
                            )}
                        </button>

                        {isNotifOpen && (
                            <div className="fixed left-4 right-4 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:w-88 mt-2 rounded-card border border-sauna-border bg-sauna-elevated sombra-menu overflow-hidden">
                                <div className="px-4 py-3 border-b border-sauna-border">
                                    <h2 className="text-sm font-semibold text-sauna-ink">Alertas de stock</h2>
                                </div>
                                <div className="max-h-80 overflow-y-auto custom-scrollbar p-1.5">
                                    {lowStockProducts && lowStockProducts.length > 0 ? (
                                        lowStockProducts.map((p: any) => (
                                            <button
                                                key={p.id}
                                                onClick={() => { navigate('/productos'); setIsNotifOpen(false); }}
                                                className="w-full text-left p-2.5 hover:bg-sauna-control rounded-control flex gap-3 items-center transition-colors duration-150"
                                            >
                                                <span className="p-2 bg-sauna-control rounded-control text-sauna-danger shrink-0">
                                                    <PackageX size={16} />
                                                </span>
                                                <span className="min-w-0">
                                                    <span className="block font-medium text-sauna-ink text-sm truncate">{p.nombre}</span>
                                                    <span className="block text-xs text-sauna-ink-secondary cifras">
                                                        {p.stock} unidad(es) restante(s)
                                                    </span>
                                                </span>
                                            </button>
                                        ))
                                    ) : (
                                        // Sin stock bajo es una buena noticia, no un vacío que
                                        // explicar: se enuncia y se acaba.
                                        <p className="p-6 text-center text-sauna-ink-muted text-sm">
                                            Todo el stock está por encima del mínimo
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Usuario. `Cerrar sesión` vive aquí dentro: es poco frecuente y no
                    debe competir con la operación diaria. */}
                <div className="relative" ref={profileRef}>
                    <button
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                        aria-expanded={isProfileOpen}
                        className="flex items-center gap-2 h-9 pl-1.5 pr-2 rounded-control border border-sauna-border transition-colors duration-150 hover:bg-sauna-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                    >
                        <span className="w-6 h-6 rounded-full flex items-center justify-center bg-sauna-green text-sauna-on-accent shrink-0">
                            <User className="w-3.5 h-3.5" />
                        </span>
                        <span className="hidden sm:block text-left">
                            <span className="block text-sm font-medium leading-tight text-sauna-ink">
                                {user?.nombre_completo?.split(' ')[0] || 'Usuario'}
                            </span>
                            <span className="block text-xs leading-tight text-sauna-ink-muted">
                                {currentRole?.nombre || 'Sin rol'}
                            </span>
                        </span>
                        <ChevronDown className="w-4 h-4 text-sauna-ink-muted shrink-0" />
                    </button>

                    {isProfileOpen && (
                        <div className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-2rem)] rounded-card border border-sauna-border bg-sauna-elevated sombra-menu py-1.5 overflow-hidden">
                            <SelectorTema />

                            <div className="my-1.5 border-t border-sauna-border" />

                            {/* La comprobación anterior era `=== 'ADMIN'`, un nombre de rol
                                que no existe en la base: el enlace nunca aparecía.
                                `useEsAdmin()` es la condición que ya usan Caja e Historial. */}
                            {esAdmin && (
                                <NavLink
                                    to="/admin/configuracion"
                                    onClick={() => setIsProfileOpen(false)}
                                    className="w-full text-left px-4 py-2.5 text-sm flex items-center gap-3 transition-colors duration-150 text-sauna-ink-secondary hover:bg-sauna-control hover:text-sauna-ink"
                                >
                                    <Settings className="w-4 h-4" />
                                    Configuración
                                </NavLink>
                            )}

                            <button
                                onClick={handleLogout}
                                className="w-full text-left px-4 py-2.5 text-sm flex items-center gap-3 transition-colors duration-150 text-sauna-danger hover:bg-sauna-control"
                            >
                                <LogOut className="w-4 h-4" />
                                Cerrar sesión
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
