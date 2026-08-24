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
        <nav className="lg:hidden print:hidden fixed bottom-0 left-0 right-0 bg-sauna-surface border-t border-sauna-border pb-safe px-2 py-1 z-40 flex justify-around items-stretch">
            {destinos.map((item) => (
                <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/ingresos'}
                    // En táctil no hay «pasar el ratón»: el dedo apoyado sobre el
                    // icono ya adelanta la petición unos 100-200 ms antes del clic.
                    onTouchStart={() => precargarRuta(queryClient, item.path)}
                    className={({ isActive }) => clsx(
                        'flex flex-col items-center justify-center gap-0.5 flex-1 min-h-11 px-1 py-1.5 rounded-control transition-colors duration-150',
                        isActive
                            ? 'text-sauna-green bg-sauna-green-soft font-semibold'
                            : 'text-sauna-ink-muted font-medium'
                    )}
                >
                    <item.icon className="w-5 h-5 shrink-0" strokeWidth={2} />
                    <span className="text-xs leading-none text-center truncate max-w-full">{item.labelMovil ?? item.label}</span>
                </NavLink>
            ))}
        </nav>
    );
}
