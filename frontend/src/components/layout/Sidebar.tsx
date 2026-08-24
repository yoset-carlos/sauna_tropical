// frontend/src/components/layout/Sidebar.tsx
import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { clsx } from 'clsx';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/useAuthStore';
import { useIsDesktop } from '../../hooks/useMediaQuery';
import { precargarRuta } from '../../api/prefetch';
import { gruposDe } from './navegacion';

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

    const grupos = gruposDe(currentRole?.nombre);

    /**
     * Estado activo: fondo verde suave, riel vertical y peso tipográfico.
     *
     * Los tres a la vez porque el documento de estructura global exige que la
     * ruta activa se identifique sin depender solo del color.
     */
    const claseEnlace = ({ isActive }: { isActive: boolean }) => clsx(
        'relative flex items-center gap-3 rounded-control transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green',
        collapsed ? 'p-2.5 justify-center' : 'px-3 py-2.5',
        isActive
            ? 'bg-sauna-green-soft text-sauna-green font-semibold'
            : 'text-sauna-ink-secondary font-medium hover:bg-sauna-control hover:text-sauna-ink'
    );

    return (
        <>
            {/* Velo del drawer (solo móvil/tablet) */}
            {isOpen && (
                <div
                    className="fixed inset-0 z-[55] bg-[var(--sauna-overlay)] lg:hidden print:hidden"
                    onClick={onClose}
                    aria-hidden="true"
                />
            )}

            <aside
                className={clsx(
                    // Móvil/tablet: drawer deslizante por encima del contenido
                    'fixed top-0 left-0 h-screen w-70 max-w-[85vw] z-[60] flex flex-col',
                    'bg-sauna-surface border-r border-sauna-border',
                    'transition-transform duration-250 ease-out print:hidden',
                    isOpen ? 'translate-x-0' : '-translate-x-full',
                    // Escritorio: columna fija bajo el header de 64 px
                    'lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:z-10 lg:max-w-none lg:translate-x-0',
                    collapsed ? 'lg:w-18' : 'lg:w-70',
                    className
                )}
            >
                <div className={clsx(
                    'flex items-center h-14 shrink-0 border-b border-sauna-border',
                    collapsed ? 'justify-center px-2' : 'justify-end px-3'
                )}>
                    {/* Móvil: cerrar el drawer. Escritorio: contraer/expandir. */}
                    <button
                        onClick={() => (isDesktop ? setIsCollapsed(!isCollapsed) : onClose?.())}
                        className="p-2 rounded-control text-sauna-ink-muted transition-colors duration-150 hover:bg-sauna-control hover:text-sauna-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sauna-green"
                        title={isDesktop ? (collapsed ? 'Expandir' : 'Contraer') : 'Cerrar menú'}
                        aria-label={isDesktop ? (collapsed ? 'Expandir menú' : 'Contraer menú') : 'Cerrar menú'}
                    >
                        {!isDesktop
                            ? <X size={18} />
                            : collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                    </button>
                </div>

                <nav className={clsx(
                    'flex-1 overflow-y-auto custom-scrollbar py-4',
                    collapsed ? 'px-2' : 'px-3'
                )}>
                    {grupos.map(({ grupo, destinos }) => (
                        <div key={grupo} className="mb-5 last:mb-0">
                            {/* El rótulo del grupo desaparece al contraer, pero el
                                grupo sigue separado por el espacio: la agrupación
                                se mantiene legible sin texto. */}
                            {!collapsed && (
                                <p className="px-3 mb-1.5 text-xs font-semibold uppercase tracking-wide text-sauna-ink-muted">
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
                                                    <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-sauna-green" aria-hidden="true" />
                                                )}
                                                <item.icon className="w-5 h-5 shrink-0" strokeWidth={2} />
                                                {!collapsed && <span className="text-sm truncate">{item.label}</span>}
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
