// frontend/src/components/layout/Sidebar.tsx
import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Ticket, Calendar, Wallet, BarChart3, Settings, LogOut, ChevronLeft, ChevronRight, Package, Users, FileText, X } from 'lucide-react';
import { clsx } from 'clsx';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/useAuthStore';
import { useIsDesktop } from '../../hooks/useMediaQuery';
import { precargarRuta } from '../../api/prefetch';

const menuItems = [
    { icon: Home, label: 'Dashboard', path: '/dashboard' },
    { icon: Ticket, label: 'Ingresos Hoy', path: '/ingresos' },
    { icon: FileText, label: 'Historial / Reajuste', path: '/ingresos/historial' },
    { icon: Calendar, label: 'Reservas', path: '/reservas' },
    { icon: Wallet, label: 'Caja', path: '/caja' },
    { icon: Package, label: 'Productos', path: '/productos' },
    { icon: BarChart3, label: 'Reportes', path: '/reportes' },
];

interface SidebarProps {
    className?: string;
    /** Solo aplica por debajo de `lg`: controla si el drawer está desplegado. */
    isOpen?: boolean;
    onClose?: () => void;
}

export function Sidebar({ className, isOpen = false, onClose }: SidebarProps) {
    const { currentRole } = useAuthStore();
    const isDesktop = useIsDesktop();
    const location = useLocation();
    const queryClient = useQueryClient();

    /**
     * Se dispara al pasar el ratón, al enfocar con el teclado y al apoyar el dedo
     * en táctil. En un ratón eso da entre 200 y 500 ms de ventaja sobre el clic,
     * que es justo lo que tardan estas consultas.
     */
    const precargar = (path: string) => precargarRuta(queryClient, path);
    const alApuntar = (path: string) => ({
        onMouseEnter: () => precargar(path),
        onFocus: () => precargar(path),
        onTouchStart: () => precargar(path),
    });
    const [isCollapsed, setIsCollapsed] = useState(() => {
        const saved = localStorage.getItem('sidebarCollapsed');
        return saved === 'true';
    });

    useEffect(() => {
        localStorage.setItem('sidebarCollapsed', String(isCollapsed));
    }, [isCollapsed]);

    // El colapso es una preferencia de escritorio: dentro del drawer siempre se ve completa.
    const collapsed = isDesktop && isCollapsed;

    // Cerrar el drawer al navegar.
    useEffect(() => {
        onClose?.();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.pathname]);

    // Cerrar con Esc y bloquear el scroll del fondo mientras está abierto.
    useEffect(() => {
        if (!isOpen || isDesktop) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose?.();
        };
        document.addEventListener('keydown', onKeyDown);

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [isOpen, isDesktop, onClose]);

    const isCocina = currentRole?.nombre?.toUpperCase() === 'COCINA';

    return (
        <>
            {/* Fondo oscuro del drawer (solo móvil/tablet) */}
            {isOpen && (
                <div
                    className="fixed inset-0 z-[55] bg-slate-900/40 backdrop-blur-sm lg:hidden print:hidden"
                    onClick={onClose}
                    aria-hidden="true"
                />
            )}

            <aside
                className={clsx(
                    // Móvil/tablet: drawer deslizante por encima del contenido
                    'fixed top-0 left-0 h-screen w-72 max-w-[85vw] z-[60] flex flex-col',
                    'transition-transform duration-300 ease-out print:hidden',
                    isOpen ? 'translate-x-0' : '-translate-x-full',
                    // Escritorio: columna fija bajo el header, sin superponerse a él
                    'lg:sticky lg:top-24 lg:h-[calc(100vh-6rem)] lg:z-10 lg:max-w-none',
                    'lg:translate-x-0 lg:transition-all lg:duration-500 lg:ease-out',
                    collapsed ? 'lg:w-24' : 'lg:w-72',
                    className
                )}
            >
                <div className={clsx(
                    "flex flex-col h-[calc(100vh-2rem)] lg:h-[calc(100vh-8rem)] m-4 rounded-[2rem] border overflow-hidden transition-all duration-300 shadow-2xl relative",
                    'bg-white/60 backdrop-blur-xl border-white/60 shadow-emerald-500/10'
                )}>
                {/* Decorative Gradient Blob */}
                <div className={clsx(
                    "absolute -top-20 -right-20 w-60 h-60 rounded-full blur-[80px] opacity-20 pointer-events-none transition-all duration-1000",
                    "bg-gradient-to-br from-emerald-500 to-teal-500"
                )} />

                {/* Toggle Button */}
                <div className={clsx(
                    'p-5 lg:p-7 flex items-center relative z-10',
                    collapsed ? 'justify-center' : 'justify-end',
                )}>
                    {/* Logo/Brand when expanded */}
                    {!collapsed && (
                        <div className="mr-auto group px-2">
                            <h2 className="font-display font-black text-2xl tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-600 group-hover:scale-105 transition-transform duration-300">
                                TROPICAL
                            </h2>
                            <p className="text-[9px] font-black tracking-[0.3em] uppercase text-slate-400 -mt-1">Wellness Terminal</p>
                        </div>
                    )}

                    {/* Móvil: cerrar el drawer. Escritorio: contraer/expandir. */}
                    <button
                        onClick={() => (isDesktop ? setIsCollapsed(!isCollapsed) : onClose?.())}
                        className={clsx(
                            'p-3 rounded-2xl transition-all duration-300 hover:scale-110 active:scale-95 border',
                            'bg-white text-emerald-600 border-emerald-50 hover:bg-emerald-600 hover:text-white shadow-xl shadow-emerald-500/10'
                        )}
                        title={isDesktop ? (collapsed ? 'Expandir' : 'Contraer') : 'Cerrar menú'}
                        aria-label={isDesktop ? (collapsed ? 'Expandir menú' : 'Contraer menú') : 'Cerrar menú'}
                    >
                        {!isDesktop
                            ? <X size={18} />
                            : collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                    </button>
                </div>

                <div className={clsx(
                    'flex-1 flex flex-col gap-2 overflow-y-auto scrollbar-none',
                    collapsed ? 'px-4' : 'px-6'
                )}>
                    {menuItems.filter(item => {
                        if (isCocina) {
                            return ['/dashboard', '/ingresos', '/ingresos/historial', '/productos'].includes(item.path);
                        }
                        return true;
                    }).map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            {...alApuntar(item.path)}
                            className={({ isActive }) => clsx(
                                'flex items-center gap-4 rounded-[1.5rem] transition-all duration-300 group relative',
                                collapsed ? 'p-4 justify-center' : 'px-5 py-3.5',
                                isActive
                                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_10px_25px_rgba(16,185,129,0.3)] border border-white/20'
                                    : 'text-slate-500 hover:bg-emerald-50/50 hover:text-emerald-600'
                            )}
                            title={collapsed ? item.label : ''}
                        >
                            <item.icon className="w-5 h-5 transition-all duration-300 group-hover:scale-110" strokeWidth={2.5} />
                            {!collapsed && <span className="text-sm font-black tracking-tight">{item.label}</span>}

                            {/* Active Shine Effect */}
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-[shimmer_2s_infinite] pointer-events-none" />
                        </NavLink>
                    ))}

                    {(currentRole?.nombre === 'ADMIN' || currentRole?.nombre === 'ADMINISTRADOR') && (
                        <>
                            <div className="my-6 flex items-center gap-4 px-4">
                                <div className="h-[1px] flex-1 bg-emerald-100" />
                                <span className={clsx('text-[10px] font-black uppercase tracking-[0.3em] text-emerald-300', collapsed && 'hidden')}>
                                    Admin
                                </span>
                                <div className="h-[1px] flex-1 bg-emerald-100" />
                            </div>

                            <NavLink
                                to="/admin/personal"
                                {...alApuntar('/admin/personal')}
                                className={({ isActive }) => clsx(
                                    'flex items-center gap-4 rounded-[1.5rem] transition-all duration-300 group relative',
                                    collapsed ? 'p-4 justify-center' : 'px-5 py-3.5',
                                    isActive
                                        ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/30'
                                        : 'text-slate-500 hover:text-teal-600 hover:bg-teal-50'
                                )}
                            >
                                <Users className="w-5 h-5 transition-transform group-hover:scale-110" strokeWidth={2.5} />
                                {!collapsed && <span className="text-sm font-black tracking-tight">Personal</span>}
                            </NavLink>
                            <NavLink
                                to="/admin/configuracion"
                                {...alApuntar('/admin/configuracion')}
                                className={({ isActive }) => clsx(
                                    'flex items-center gap-4 rounded-[1.5rem] transition-all duration-300 group relative',
                                    collapsed ? 'p-4 justify-center' : 'px-5 py-3.5',
                                    isActive
                                        ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/30'
                                        : 'text-slate-500 hover:text-teal-600 hover:bg-teal-50'
                                )}
                            >
                                <Settings className="w-5 h-5 transition-transform group-hover:scale-110" strokeWidth={2.5} />
                                {!collapsed && <span className="text-sm font-black tracking-tight">Ajustes</span>}
                            </NavLink>
                        </>
                    )}

                    <div className="mt-auto py-6">
                        <button
                            className={clsx(
                                'w-full flex items-center gap-4 rounded-[1.5rem] font-black transition-all duration-300 group relative overflow-hidden',
                                collapsed ? 'p-4 justify-center' : 'px-6 py-4',
                                'text-red-500 hover:bg-red-50 hover:shadow-red-500/10 hover:shadow-xl'
                            )}
                            onClick={() => {
                                useAuthStore.getState().logout();
                                window.location.href = '/login';
                            }}
                        >
                            <LogOut className="w-5 h-5 transition-all group-hover:-translate-x-1" strokeWidth={2.5} />
                            {!collapsed && <span className="text-sm uppercase tracking-widest">Cerrar Sesión</span>}
                        </button>
                    </div>
                </div>
            </div>
            </aside>
        </>
    );
}
