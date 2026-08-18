// frontend/src/components/layout/MobileNav.tsx
import { NavLink } from 'react-router-dom';
import { Home, Ticket, Calendar, Wallet } from 'lucide-react';
import { clsx } from 'clsx';
import { useQueryClient } from '@tanstack/react-query';
import { precargarRuta } from '../../api/prefetch';

const navItems = [
    { icon: Home, label: 'Inicio', path: '/dashboard' },
    { icon: Ticket, label: 'Ingresos', path: '/ingresos' },
    { icon: Calendar, label: 'Reservas', path: '/reservas' },
    { icon: Wallet, label: 'Caja', path: '/caja' },
];

export function MobileNav() {
    const queryClient = useQueryClient();

    return (
        <nav className="lg:hidden print:hidden fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-white/40 pb-safe px-6 py-2 z-50 flex justify-between items-center shadow-[0_-4px_20px_-1px_rgba(0,0,0,0.1)]">
            {navItems.map((item) => (
                <NavLink
                    key={item.path}
                    to={item.path}
                    // En táctil no hay «pasar el ratón»: el dedo apoyado sobre el
                    // icono ya adelanta la petición unos 100-200 ms antes del clic.
                    onTouchStart={() => precargarRuta(queryClient, item.path)}
                    className={({ isActive }) => clsx(
                        'flex flex-col items-center gap-1 p-2 rounded-2xl transition-all duration-300 relative overflow-hidden',
                        isActive
                            ? 'text-emerald-600'
                            : 'text-slate-400 hover:text-slate-600'
                    )}
                >
                    {({ isActive }) => (
                        <>
                            {isActive && (
                                <div className="absolute inset-0 bg-gradient-to-t from-emerald-100/50 to-transparent -z-10" />
                            )}
                            <item.icon className={clsx("w-6 h-6 transition-transform duration-300", isActive && "scale-110 drop-shadow-sm")} strokeWidth={isActive ? 2.5 : 2} />
                            <span className={clsx("text-[10px] font-bold tracking-wide", isActive ? "font-black" : "font-medium")}>{item.label}</span>
                        </>
                    )}
                </NavLink>
            ))}
        </nav>
    );
}
