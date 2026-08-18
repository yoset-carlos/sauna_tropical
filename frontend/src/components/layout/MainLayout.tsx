// frontend/src/components/layout/MainLayout.tsx
import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { TimerProvider } from '../../context/TimerContext';

export function MainLayout() {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    return (
        <TimerProvider>
            <div className={`min-h-screen flex flex-col pb-20 lg:pb-0 transition-all duration-700 bg-slate-50/50`}>

                <Header onMenuClick={() => setIsDrawerOpen(true)} />
                <div className="flex flex-1">
                    <Sidebar isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
                    {/* min-w-0 evita que una tabla ancha estire el layout y genere scroll horizontal de página */}
                    <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 relative">
                        <Outlet />
                    </main>
                </div>
                <MobileNav />
                {/* VERSION TAG PARA DEPURAR CACHÉ DEL HOSTING */}
                <div className="fixed bottom-2 right-2 bg-stone-900 text-stone-100 text-[10px] px-2 py-1 rounded shadow-lg z-50 font-mono opacity-50 pointer-events-none print:hidden">
                    v3.0
                </div>
            </div>
        </TimerProvider>
    );
}
