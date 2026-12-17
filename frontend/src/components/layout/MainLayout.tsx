// frontend/src/components/layout/MainLayout.tsx
import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { TimerProvider } from '../../context/TimerContext';
import { AvisoNuevaVersion } from './AvisoNuevaVersion';
import { AsistenteMYN } from '../ayuda/AsistenteMYN';

import api from '../../api/axios.config';

export function MainLayout() {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    useEffect(() => {
        const check = () => { void api.get('/auth/session').catch(() => {}); };
        check();
        const interval = window.setInterval(check, 15000);
        window.addEventListener('focus', check);
        return () => {
            window.clearInterval(interval);
            window.removeEventListener('focus', check);
        };
    }, []);

    return (
        <TimerProvider>
            <div className="app-pos isolate flex min-h-dvh bg-sauna-canvas pb-20 antialiased lg:pb-0">
                <Sidebar isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />

                {/* El área principal conserva min-w-0 para que una tabla ancha
                    haga scroll dentro de sí misma y nunca ensanche la página. */}
                <div className="flex min-w-0 flex-1 flex-col">
                    <Header onMenuClick={() => setIsDrawerOpen(true)} />
                    <main className="mx-auto w-full min-w-0 max-w-[1640px] flex-1 p-4 sm:p-6 lg:px-8 lg:py-7">
                        <Outlet />
                    </main>
                </div>

                <MobileNav />

                {/* El botón de ayuda vive aquí y no en `App`: colgando del
                    layout protegido queda fuera del acceso, de la elección
                    de rol y de la boleta que se imprime, sin condiciones. */}
                <AsistenteMYN />
                <AvisoNuevaVersion />
            </div>
        </TimerProvider>
    );
}
