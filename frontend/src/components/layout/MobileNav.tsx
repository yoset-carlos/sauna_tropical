// frontend/src/components/layout/MobileNav.tsx
import { NavLink } from 'react-router-dom';
import { clsx } from 'clsx';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/useAuthStore';
import { precargarRuta } from '../../api/prefetch';
import { destinosMovil } from './navegacion';

/**
 * Barra inferior de móvil.
 *
 * Solo los destinos marcados `enMovil` en `navegacion.ts`, y solo los del rol.
 * Antes esta barra tenía su propia lista de cuatro entradas sin filtrar: desde
 * el móvil, Cocina llegaba a Caja y cualquiera llegaba a Reservas.
 *
 * El resto del menú está en el drawer. El documento de arquitectura de
 * información avisa de no duplicarlo entero aquí abajo sin una razón operativa.
 */
export function MobileNav() {
    const queryClient = useQueryClient();
    const { currentRole } = useAuthStore();

    const destinos = destinosMovil(currentRole?.nombre);

    // Con un solo destino la barra no orienta: solo ocupa sitio.
    if (destinos.length < 2) return null;

    return (
        <nav className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-sauna-border bg-sauna-surface/95 px-2 py-1 pb-safe backdrop-blur-lg print:hidden lg:hidden">
            {destinos.map((item) => (
                <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/ingresos'}
                    // En táctil no hay «pasar el ratón»: el dedo apoyado sobre el
                    // icono ya adelanta la petición unos 100-200 ms antes del clic.
                    onTouchStart={() => precargarRuta(queryClient, item.path)}
                    className={({ isActive }) => clsx(
                        'flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-[10px] px-1 py-1.5 transition-all duration-200',
                        isActive
                            ? 'text-sauna-green dark:text-sauna-brand-strong bg-sauna-green-soft font-bold ring-1 ring-sauna-green/20'
                            : 'text-sauna-ink-muted font-medium hover:text-sauna-green dark:hover:text-sauna-brand-strong'
                    )}
                >
                    <item.icon className="size-4 shrink-0" strokeWidth={2} />
                    <span className="text-xs leading-none text-center truncate max-w-full">{item.labelMovil ?? item.label}</span>
                </NavLink>
            ))}
        </nav>
    );
}
