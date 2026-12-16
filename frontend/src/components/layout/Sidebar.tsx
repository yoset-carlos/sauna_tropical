// frontend/src/components/layout/Sidebar.tsx
import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Waves, X } from 'lucide-react';
import { clsx } from 'clsx';
import { useAuthStore } from '../../store/useAuthStore';
import { useIsDesktop } from '../../hooks/useMediaQuery';
import { precargarRuta } from '../../api/prefetch';
import { useQueryClient } from '@tanstack/react-query';
import { gruposDe } from './navegacion';
import { identidadPredeterminada, useIdentidadSauna } from '../../hooks/useIdentidadSauna';

interface SidebarProps {
    className?: string;
    /** Solo aplica por debajo de `lg`: controla si el drawer está desplegado. */
    isOpen?: boolean;
    onClose?: () => void;
}

export function Sidebar({ className, isOpen = false, onClose }: SidebarProps) {
    const { currentRole } = useAuthStore();
    const queryClient = useQueryClient();
    const isDesktop = useIsDesktop();
    const location = useLocation();
    const { data: identidad } = useIdentidadSauna();
    const marca = identidad ?? identidadPredeterminada;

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

    const grupos = gruposDe(currentRole?.nombre);

    /** El estado activo usa el verde del POS con mayor presencia y barra indicadora. */
    const claseEnlace = ({ isActive }: { isActive: boolean }) => clsx(
        'group relative flex min-h-10 items-center gap-3 rounded-[10px] transition-all duration-200 ease-out',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green',
        collapsed ? 'justify-center p-2.5' : 'px-3 py-2',
        isActive
            ? 'bg-sauna-green-soft text-sauna-green dark:text-sauna-brand-strong font-bold shadow-xs ring-1 ring-sauna-green/25'
            : clsx(
                'text-sauna-ink-secondary font-medium',
                'hover:bg-sauna-green-soft/80 hover:text-sauna-green dark:hover:text-sauna-brand-strong',
                collapsed ? 'hover:scale-105' : 'hover:translate-x-1.5'
            )
    );

    return (
        <>
            {/* Velo del drawer (solo móvil/tablet) */}
            {isOpen && (
                <div
                    className="fixed inset-0 z-50 bg-[var(--sauna-overlay)] lg:hidden print:hidden"
                    onClick={onClose}
                    aria-hidden="true"
                />
            )}

            <aside
                className={clsx(
                    // Móvil/tablet: drawer deslizante por encima del contenido
                    'fixed top-0 left-0 z-50 flex h-dvh w-72 max-w-[86vw] flex-col',
                    'bg-sauna-sidebar border-r border-sauna-sidebar-border',
                    'transition-[width,transform] duration-200 ease-out print:hidden',
                    isOpen ? 'translate-x-0' : '-translate-x-full',
                    // Escritorio: riel completo, independiente de la barra superior.
                    'lg:sticky lg:top-0 lg:z-20 lg:h-dvh lg:max-w-none lg:translate-x-0',
                    collapsed ? 'lg:w-[66px]' : 'lg:w-[250px]',
                    className
                )}
            >
                <div className={clsx(
                    'relative flex h-[69px] shrink-0 items-center gap-2 border-b border-sauna-sidebar-border',
                    collapsed ? 'justify-center px-2' : 'px-3'
                )}>
                    <NavLink
                        to="/dashboard"
                        className={clsx(
                            'flex min-w-0 flex-1 items-center gap-2 rounded-control text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green',
                            collapsed && 'justify-center'
                        )}
                        aria-label="Ir al inicio"
                    >
                        {marca.logo
                            ? <img src={marca.logo} alt="" className="size-10 shrink-0 object-contain" />
                            : <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-control bg-sauna-green-soft font-bold text-sauna-green"><Waves size={22} /></span>}
                        {!collapsed && (
                            <span className="min-w-0">
                                <strong className="block truncate text-base font-bold tracking-[-0.02em] text-sauna-ink">
                                    {marca.nombre}
                                </strong>
                                <span className="block truncate text-xs font-medium text-sauna-ink-muted">
                                    Gestión integral
                                </span>
                            </span>
                        )}
                    </NavLink>

                    {/* Móvil: cerrar el drawer. Escritorio: contraer/expandir. */}
                    <button
                        type="button"
                        onClick={() => (isDesktop ? setIsCollapsed(!isCollapsed) : onClose?.())}
                        className={clsx(
                            'grid size-9 shrink-0 place-items-center rounded-[9px] text-sauna-ink-muted hover:bg-sauna-control hover:text-sauna-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green',
                            collapsed && 'absolute top-[72px] -right-4 bg-sauna-sidebar border border-sauna-sidebar-border shadow-sm'
                        )}
                        title={isDesktop ? (collapsed ? 'Expandir' : 'Contraer') : 'Cerrar menú'}
                        aria-label={isDesktop ? (collapsed ? 'Expandir menú' : 'Contraer menú') : 'Cerrar menú'}
                    >
                        {!isDesktop
                            ? <X size={18} />
                            : collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                    </button>
                </div>

                <nav className={clsx(
                    'custom-scrollbar flex-1 overflow-y-auto py-3',
                    collapsed ? 'px-2' : 'px-3'
                )}>
                    {grupos.map(({ grupo, destinos }) => (
                        <div key={grupo} className="mb-5 last:mb-0">
                            {/* El rótulo del grupo desaparece al contraer, pero el
                                grupo sigue separado por el espacio: la agrupación
                                se mantiene legible sin texto. */}
                            {!collapsed && (
                                <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-[0.08em] text-sauna-ink-muted">
                                    {grupo}
                                </p>
                            )}

                            <div className="flex flex-col gap-0.5">
                                {destinos.map((item) => (
                                    <NavLink
                                        key={item.path}
                                        to={item.path}
                                        // `end` en «Cuentas activas»: sin él, /ingresos
                                        // se marcaría activo también en /ingresos/nuevo
                                        // y /ingresos/historial, que cuelgan de él.
                                        end={item.path === '/ingresos'}
                                        {...alApuntar(item.path)}
                                        className={claseEnlace}
                                        title={collapsed ? item.label : undefined}
                                    >
                                        {({ isActive }) => (
                                            <>
                                                {isActive && !collapsed && (
                                                    <span
                                                        className="absolute left-1 top-2 bottom-2 w-1 rounded-full bg-sauna-green dark:bg-sauna-brand-strong transition-all duration-200"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                                <item.icon
                                                    className={clsx(
                                                        'size-4 shrink-0 transition-transform duration-200 ease-out',
                                                        isActive
                                                            ? 'text-sauna-green dark:text-sauna-brand-strong scale-110'
                                                            : 'text-sauna-ink-muted group-hover:text-sauna-green dark:group-hover:text-sauna-brand-strong group-hover:scale-115'
                                                    )}
                                                    strokeWidth={isActive ? 2.4 : 2}
                                                />
                                                {!collapsed && (
                                                    <span
                                                        className={clsx(
                                                            'text-sm truncate transition-colors duration-150',
                                                            isActive ? 'font-bold text-sauna-green dark:text-sauna-brand-strong' : 'group-hover:text-sauna-green dark:group-hover:text-sauna-brand-strong'
                                                        )}
                                                    >
                                                        {item.label}
                                                    </span>
                                                )}
                                            </>
                                        )}
                                    </NavLink>
                                ))}
                            </div>
                        </div>
                    ))}
                </nav>
            </aside>
        </>
    );
}
