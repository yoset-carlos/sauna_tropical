import { useState } from 'react';
import { Zap, LayoutDashboard, Layers, Sparkles, RefreshCw, Headset, MessageCircle } from 'lucide-react';
import { Modal } from '../ui/Modal';

const ENABLED = true;
const KEY = 'myn-new-version-pending';
const whatsapp = 'https://wa.me/51957038822?text=' + encodeURIComponent('Hola, quiero probar la nueva versión del sistema.');
const beneficios = [
    { Icon: Zap, label: 'Mayor velocidad' },
    { Icon: LayoutDashboard, label: 'Diseño intuitivo' },
    { Icon: Layers, label: 'Mejor organización' },
    { Icon: Sparkles, label: 'Nuevas funciones' },
    { Icon: RefreshCw, label: 'Mejoras cada mes' },
    { Icon: Headset, label: 'Soporte técnico' },
];

export function marcarAvisoNuevaVersion() {
    try { sessionStorage.setItem(KEY, '1'); } catch { /* El aviso no debe impedir el acceso. */ }
}

export function AvisoNuevaVersion() {
    const [open, setOpen] = useState(() => {
        try { return ENABLED && sessionStorage.getItem(KEY) === '1'; }
        catch { return false; }
    });
    const close = () => {
        try { sessionStorage.removeItem(KEY); } catch { /* Sin almacenamiento disponible. */ }
        setOpen(false);
    };
    return (
        <Modal isOpen={open} onClose={close} title="Nueva versión disponible" size="md">
            <div className="overflow-hidden rounded-2xl bg-white text-[#20392a] print:hidden">
                <div className="space-y-4 bg-[#103b29] px-5 py-5 text-center text-white">
                    <p className="text-xs font-semibold tracking-widest text-[#c9ded0]">MYN SYSTEMS</p>
                    <div className="flotar mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-lg">
                        <img src="/logo-myn.png?v=1" alt="MYN Systems" width={56} height={56} className="h-14 w-14 object-contain" />
                    </div>
                    <h3 className="text-2xl font-bold text-[#f6d784]">¡Nueva versión disponible!</h3>
                    <p className="text-xl font-semibold leading-snug">Tu sistema favorito, ahora con una experiencia completamente renovada.</p>
                    <svg viewBox="0 0 340 145" className="mx-auto w-full max-w-sm" role="img" aria-label="Ilustración conceptual del panel de gestión">
                        <rect x="35" y="5" width="270" height="126" rx="9" fill="#bcd4c4" />
                        <rect x="41" y="11" width="258" height="114" rx="5" fill="white" />
                        <rect x="41" y="11" width="51" height="114" rx="5" fill="#e2eee6" />
                        {[32,47,62,77,92].map(y => <rect key={y} x="49" y={y} width="32" height="5" rx="2" fill="#88ad96" />)}
                        <text x="103" y="27" fontSize="9" fontWeight="bold" fill="#214d35">Panel de gestión</text>
                        {['Ingresos','Clientes','Servicios'].map((label,i) => <g key={label}><rect x={103+i*63} y="35" width="57" height="32" rx="4" fill="#eaf3ed" /><text x={109+i*63} y="46" fontSize="6.5" fill="#456751">{label}</text><rect x={109+i*63} y="52" width="34" height="6" rx="2" fill="#3b8958" /></g>)}
                        <rect x="103" y="75" width="182" height="42" rx="4" fill="#f0f5f1" />
                        {[13,22,17,29,24,32,36].map((h,i) => <rect key={i} x={113+i*24} y={112-h} width="14" height={h} rx="2" fill="#4c9967" />)}
                        <path d="M15 131 H325 L307 140 H33 Z" fill="#b8d1bf" />
                    </svg>
                </div>
                <div className="space-y-5 p-5">
                    <p className="text-center text-lg font-bold">Una mejor manera de gestionar tu negocio.</p>
                    <ul className="grid grid-cols-2 gap-x-3 gap-y-4">
                        {beneficios.map(({ Icon, label }) => <li key={label} className="flex items-center gap-2 text-sm font-semibold sm:text-base"><Icon className="h-6 w-6 shrink-0 text-[#237a46]" aria-hidden="true" />{label}</li>)}
                    </ul>
                    <div className="space-y-2 rounded-xl bg-[#f2f5f8] p-4 text-[#394c63]">
                        <p className="text-xs font-bold tracking-wide text-[#526581]">PRÓXIMAS ACTUALIZACIONES</p>
                        <h4 className="flex items-center gap-2 text-lg font-bold text-[#253a55]"><Sparkles className="h-6 w-6 shrink-0" aria-hidden="true" />Inteligencia artificial</h4>
                        <p>Podrás consultar tus ingresos, reportes y el estado de tu negocio con ayuda de la IA.</p>
                        <p className="text-sm font-semibold">¡Y esto es solo el comienzo!</p>
                    </div>
                    <a href={whatsapp} target="_blank" rel="noopener noreferrer" onClick={close} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#237a46] px-4 py-4 text-center text-lg font-bold text-white hover:bg-[#1b6338] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#237a46]">
                        <MessageCircle className="h-6 w-6 shrink-0" aria-hidden="true" />¡Quiero probar la nueva versión!
                    </a>
                    <p className="text-center text-sm text-[#526359]">Solicita tu acceso por WhatsApp</p>
                    <p className="text-center text-xs text-[#526359]">MYN Systems · Innovamos para ti</p>
                </div>
            </div>
        </Modal>
    );
}
