import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Modal } from '../ui/Modal';

const ENABLED = true;
const KEY = 'myn-new-version-pending';
const whatsapp = 'https://wa.me/51957038822?text=' + encodeURIComponent('Hola, quiero probar la nueva versión del sistema.');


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
        <Modal isOpen={open} onClose={close} title="Nueva versión disponible" size="xl">
            <div className="myn-release overflow-hidden rounded-2xl bg-white text-[#20392a] print:hidden">
                <style>{`
@keyframes mynFloat {50%{transform:translateY(-5px)}}
@keyframes mynGrow {from{transform:scaleY(.35)}to{transform:scaleY(1)}}
@keyframes mynSpeed {0%,100%{transform:rotate(-40deg)}60%{transform:rotate(15deg)}}
@keyframes mynLine {from{stroke-dashoffset:100}to{stroke-dashoffset:0}}
.myn-release .float{animation:mynFloat 3s ease-in-out 2}
.myn-release .bar{transform-box:fill-box;transform-origin:center bottom;animation:mynGrow 1.5s ease-out 2}
.myn-release .needle{transform-origin:60px 65px;animation:mynSpeed 3s ease-in-out 2}
.myn-release .trend{stroke-dasharray:100;animation:mynLine 2s ease-out 2}
@media(prefers-reduced-motion:reduce){.myn-release *{animation:none!important}}
`}</style>
<div className="grid items-center gap-4 bg-[#103b29] px-6 py-4 text-white sm:grid-cols-2" style={{backgroundImage:'radial-gradient(ellipse at 90% 50%,#246348,#103b29 70%)'}}>
<div className="space-y-2">
<div className="flex items-center gap-3">
                    
                    <div className="float flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-lg">
                        <img src="/logo-myn.png?v=1" alt="MYN Systems" width={56} height={56} className="h-8 w-8 object-contain" />
                    </div><span className="text-xs font-semibold tracking-widest">MYN SYSTEMS</span></div><p className="text-xs font-bold tracking-widest text-[#b8dcc7]">HEMOS EVOLUCIONADO</p>
                    <h3 className="text-3xl sm:text-4xl font-extrabold leading-tight text-[#ffe095]">¡Nueva versión disponible!</h3>
                    <p className="text-xl font-semibold leading-snug">El sistema que conoces, ahora mucho mejor.</p>
                    <p className="text-sm text-[#d1e5d8]">Rediseñado, optimizado y con nuevas funcionalidades para tu negocio.</p></div><svg viewBox="0 0 340 170" className="mx-auto w-full max-w-sm" role="img" aria-label="Ilustración conceptual del panel de gestión">
                        <rect x="35" y="5" width="270" height="126" rx="9" fill="#bcd4c4" />
                        <rect x="41" y="11" width="258" height="114" rx="5" fill="white" />
                        <rect x="41" y="11" width="51" height="114" rx="5" fill="#e2eee6" />
                        {[32,47,62,77,92].map(y => <rect key={y} x="49" y={y} width="32" height="5" rx="2" fill="#88ad96" />)}
                        <text x="103" y="27" fontSize="9" fontWeight="bold" fill="#214d35">Resumen del negocio</text>
                        {['Ingresos','Clientes','Servicios'].map((label,i) => <g key={label}><rect x={103+i*63} y="35" width="57" height="32" rx="4" fill="#eaf3ed" /><text x={109+i*63} y="46" fontSize="6.5" fill="#456751">{label}</text><rect x={109+i*63} y="52" width="34" height="6" rx="2" fill="#3b8958" /></g>)}
                        <rect x="103" y="75" width="182" height="42" rx="4" fill="#f0f5f1" />
                        {[13,22,17,29,24,32,36].map((h,i) => <rect className="bar" key={i} x={113+i*24} y={112-h} width="14" height={h} rx="2" fill="#4c9967" />)}
                        <path d="M15 131 H325 L307 140 H33 Z" fill="#b8d1bf" />
                    <g className="float"><rect x="270" y="0" width="65" height="43" rx="8" fill="white"/><path className="trend" d="M279 33 L291 22 L302 27 L325 9" stroke="#16834d" strokeWidth="4" fill="none" strokeLinecap="round"/><path d="M315 9 H325 V19" stroke="#16834d" strokeWidth="3" fill="none"/></g></svg>
                </div>
                <div className="space-y-3 p-4">
                    <div className="grid grid-cols-3 gap-3 text-center">
{[
{title:'Mayor rendimiento',desc:'Más velocidad y eficiencia.',art:<><path d="M24 68 A37 37 0 1 1 96 68" fill="none" stroke="#a5cbb2" strokeWidth="9" strokeLinecap="round"/><path d="M24 68 A37 37 0 0 1 85 33" fill="none" stroke="#32845a" strokeWidth="9" strokeLinecap="round"/><g className="needle"><path d="M60 65 L82 33" stroke="#164d32" strokeWidth="5" strokeLinecap="round"/><circle cx="60" cy="65" r="7" fill="#164d32"/></g></>},
{title:'Diseño renovado',desc:'Más intuitivo y fácil de usar.',art:<><rect x="22" y="14" width="76" height="66" rx="8" fill="white" stroke="#8ebba0" strokeWidth="3"/><rect x="22" y="14" width="76" height="13" rx="5" fill="#32845a"/><rect x="30" y="34" width="17" height="38" rx="3" fill="#dfeee4"/><rect x="53" y="34" width="37" height="14" rx="3" fill="#a6cdb4"/><rect x="53" y="54" width="37" height="18" rx="3" fill="#e3efe7"/><g className="float"><circle cx="92" cy="73" r="16" fill="#32845a"/><path d="M84 73 L90 79 L100 67" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round"/></g></>},
{title:'Nuevas funciones',desc:'Más herramientas y mejoras cada mes.',art:<>{[ [25,22],[25,58],[61,58] ].map(([x,y])=><rect key={x+':'+y} x={x} y={y} width="31" height="30" rx="6" fill="#a6cdb4"/>)}<g className="float"><rect x="61" y="22" width="31" height="30" rx="6" fill="#32845a"/><path d="M76 29 V45 M68 37 H84" stroke="white" strokeWidth="3" strokeLinecap="round"/></g><path d="M33 37 H48 M33 68 H48 M33 76 H43" stroke="#437d57" strokeWidth="3" strokeLinecap="round"/></>}
].map(({title,desc,art})=><div key={title}><svg viewBox="0 0 120 95" className="mx-auto h-20 w-full max-w-[110px]" aria-hidden="true"><circle cx="60" cy="48" r="43" fill="#edf5ef"/>{art}</svg><p className="text-sm font-bold">{title}</p><p className="text-xs text-[#596a61]">{desc}</p></div>)}
</div>
                    <section className="grid items-center gap-4 rounded-2xl bg-[#101c39] p-4 text-white sm:grid-cols-2" style={{backgroundImage:'linear-gradient(125deg,#101c39,#243e70)'}}>
<div><p className="text-xs font-bold tracking-widest text-[#bcd8ff]">✦ PRÓXIMAS ACTUALIZACIONES</p><h4 className="my-2 text-xl font-bold sm:text-2xl">La inteligencia artificial llega a tu negocio.</h4><p className="text-sm text-[#d7e5ff]">Imagina consultar tus ingresos, reportes y resultados con solo hacer una pregunta.</p><p className="mt-2 text-sm font-semibold text-[#bcd8ff]">¡Y esto es solo el comienzo!</p></div>
<div><div className="float rounded-xl border border-white/20 bg-white/10 p-3"><div className="rounded-lg bg-[#dbe8ff] p-2 text-xs text-[#1c3358]">¿Cuánto ingresó mi negocio hoy?</div><div className="mt-2 rounded-lg bg-white p-2 text-[#20364c]"><p className="text-xs text-[#516da8]">✦ Asistente MYN</p><p className="text-xs">Tus ingresos de hoy</p><p className="text-2xl font-bold text-[#16834d]">S/ 1,250</p><div className="flex h-6 items-end gap-1" aria-hidden="true">{[35,55,45,80,65,100].map((h,i)=><span key={i} className="bar w-[12%] rounded-sm bg-[#75b693]" style={{height:h+'%'}}/>)}</div></div></div><p className="mt-1 text-center text-xs text-[#bdcce6]">Demostración conceptual</p></div></section>
                    <a href={whatsapp} target="_blank" rel="noopener noreferrer" onClick={close} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#237a46] px-4 py-3 text-center text-base font-bold text-white hover:bg-[#1b6338] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#237a46]">
                        <MessageCircle className="h-6 w-6 shrink-0" aria-hidden="true" />¡Quiero probar la nueva versión!
                    </a>
                    <p className="text-center text-sm text-[#526359]">Solicita tu acceso por WhatsApp</p>
                    <p className="text-center text-xs text-[#526359]">MYN Systems · Innovamos para ti</p>
                </div>
            </div>
        </Modal>
    );
}
