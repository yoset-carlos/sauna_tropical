// frontend/src/components/layout/MainLayout.tsx
import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { TimerProvider } from '../../context/TimerContext';
import { AsistenteMYN } from '../ayuda/AsistenteMYN';

export function MainLayout() {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    return (
        <TimerProvider>
            <div className="min-h-screen flex flex-col pb-20 lg:pb-0 bg-sauna-canvas">
                <Header onMenuClick={() => setIsDrawerOpen(true)} />
                <div className="flex flex-1">
                    <Sidebar isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
                    {/* min-w-0 evita que una tabla ancha estire el layout y genere scroll horizontal de página */}
                    <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
                        <Outlet />
                    </main>
                </div>
                <MobileNav />

                {/* El botón de ayuda vive aquí y no en `App`: colgando del
                    layout protegido queda fuera del acceso, de la elección
                    de rol y de la boleta que se imprime, sin condiciones. */}
                <AsistenteMYN />
            </div>
        </TimerProvider>
    );
}
