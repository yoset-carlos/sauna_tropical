// frontend/src/components/layout/MainLayout.tsx
import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/axios.config';
import { useAuthStore } from '../../store/useAuthStore';
import { urlWhatsApp } from '../ayuda/diagnostico';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { TimerProvider } from '../../context/TimerProvider';
import { AsistenteMYN } from '../ayuda/AsistenteMYN';

export function MainLayout() {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    const {pathname} = useLocation()
    const user = useAuthStore(s=>s.user)
    const logout = useAuthStore(s=>s.logout)
    const multi = Boolean(import.meta.env.VITE_TENANCY_API_PORT || import.meta.env.VITE_TENANCY==='true')
    const estado = useQuery({
        queryKey:['suscripcion',user?.id],
        queryFn:async()=> (await api.get('/suscripcion/estado')).data as {
            comercial:string,admin:boolean,cierre:boolean,aviso:string|null
        },
        enabled:multi,refetchInterval:15000,staleTime:0,refetchOnWindowFocus:true,retry:1
    })
    if (multi && !estado.data) return <div className="p-8">{estado.isError?'No se pudo verificar el estado del local. Reintentando…':'Verificando acceso…'}</div>
    if (multi && estado.data?.comercial==='Suspendido') {
        const links = [
            ...(estado.data.admin?[['/dashboard','Dashboard'],['/reportes','Reportes'],['/ingresos/historial','Historial'],['/productos','Inventario']]:[]),
            ...(estado.data.cierre?[['/ingresos','Cuentas abiertas'],['/caja','Caja']]:[])
        ]
        return <TimerProvider activo={false}><div data-operacion="" className="app-pos min-h-dvh bg-sauna-canvas p-4 sm:p-7">
            <div className="mx-auto max-w-6xl space-y-5">
                <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950"><div className="min-w-44 flex-1">
                    <h1 className="font-bold">Suscripción suspendida</h1>
                    <p>{estado.data.admin?'Puedes consultar los reportes en modo de solo lectura. ':''}
                        {estado.data.cierre?'Solo se permiten cierres pendientes.':'Las nuevas operaciones están bloqueadas.'}</p>
                    {estado.data.aviso && <p>{estado.data.aviso}</p>}
                    </div><a className="rounded-xl bg-emerald-800 px-4 py-3 text-sm font-semibold text-white" href={urlWhatsApp('Deseo consultar el estado de mi suscripción de '+location.hostname)} target="_blank" rel="noreferrer">Contactar a MYN Systems por WhatsApp</a>
                </section>
                <nav className="flex flex-wrap items-center gap-1 rounded-2xl border border-sauna-border bg-sauna-surface p-2 text-sm font-semibold text-sauna-green">
                    {links.map(([url,name])=><Link key={url} to={url} className={'rounded-xl px-3 py-2 '+(url===pathname?'bg-sauna-green text-sauna-on-accent':'hover:bg-sauna-green-soft')}>{name}</Link>)}
                    <button className="ml-auto cursor-pointer px-4 py-2" onClick={()=>logout()}>Salir</button>
                </nav>
                {links.some(([url])=>url===pathname) && <Outlet context={{suspendido:true}}/>}
            </div>
        </div></TimerProvider>
    }
    return (
        <TimerProvider>
            <div data-operacion="" className="app-pos isolate flex min-h-dvh bg-sauna-canvas pb-20 antialiased lg:pb-0">
                <Sidebar isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />

                {/* El área principal conserva min-w-0 para que una tabla ancha
                    haga scroll dentro de sí misma y nunca ensanche la página. */}
                <div className="flex min-w-0 flex-1 flex-col">
                    <Header onMenuClick={() => setIsDrawerOpen(true)} />
                    <main className="mx-auto w-full min-w-0 max-w-[1640px] flex-1 p-4 sm:p-6 lg:px-8 lg:py-7">
                        {multi && estado.data?.aviso && <p className="mb-4 rounded-xl bg-amber-50 p-4 text-amber-950">{estado.data.aviso}</p>}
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
