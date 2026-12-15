import { useState } from 'react'
import { LayoutDashboard, ChartNoAxesCombined, ReceiptText, Users, Package, Wallet, LockKeyhole, MessageCircle, Eye, ShieldAlert, Download, X, Clock3, ArrowRight, Plus, FlaskConical } from 'lucide-react'

const sections = [
    {title:'Dashboard', icon:LayoutDashboard},
    {title:'Reportes', icon:ChartNoAxesCombined},
    {title:'Ventas', icon:ReceiptText},
    {title:'Clientes', icon:Users},
    {title:'Inventario', icon:Package},
    {title:'Caja', icon:Wallet},
]
const week = [620,790,680,930,1160,1520,1280]
const days = ['Lun 7','Mar 8','Mié 9','Jue 10','Vie 11','Sáb 12','Dom 13']
const money = (n:number) => 'S/ '+n.toLocaleString('es-PE',{minimumFractionDigits:2})
const tables = [
    ['Últimas ventas','Comprobante','Concepto','Importe','B-0142|Entrada general|S/ 35.00','B-0141|Baño de vapor|S/ 45.00','B-0140|Entrada y bebida|S/ 42.00'],
    ['Resumen semanal','Fecha','Concepto','Importe',...week.map((n,i)=>days[i]+' dic|Ventas del día|'+money(n))],
    ['Historial de ventas','Comprobante','Concepto','Importe','B-0142|Entrada general|S/ 35.00','B-0141|Baño de vapor|S/ 45.00','B-0140|Entrada y bebida|S/ 42.00'],
    ['Clientes registrados','Cliente','Última visita','Visitas','Cliente 001|13 dic|4','Cliente 002|12 dic|3'],
    ['Existencias','Producto','Categoría','Stock','Agua mineral|Bebidas|24','Toalla|Alquileres|18'],
    ['Movimientos de caja','Fecha','Movimiento','Importe','13 dic|Ingreso en efectivo|S/ 35.00','13 dic|Pago con Yape|S/ 45.00'],
]
const card = 'rounded-2xl border border-sauna-border bg-sauna-surface p-5 shadow-xs'
const action = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-sauna-green px-4 py-2.5 font-semibold text-sauna-on-accent text-sm'
export default function SuspensionDemo(){
    const [mode,setMode]=useState(0)
    const [tab,setTab]=useState(0)
    const [popup,setPopup]=useState('')
    const [closed,setClosed]=useState(false)
    const security=mode===2
    const admin=mode===0
    const [title,...columns]=tables[tab]
    const Icon=security?ShieldAlert:LockKeyhole
    return <div className="min-h-dvh bg-sauna-canvas text-sauna-ink">
        <div className="flex flex-wrap items-center justify-center gap-3 bg-[#123d36] px-3 py-3 text-sm text-white">
            <span className="inline-flex items-center gap-2"><FlaskConical size={17}/> Vista previa · Datos ficticios</span>
            <div className="flex flex-wrap justify-center gap-1 rounded-xl bg-black/20 p-1">
                {['Administrador','Recepción','Seguridad'].map((name,i)=><button key={name} aria-pressed={i===mode} onClick={()=>{setMode(i);setTab(0);setPopup('')}} className={'cursor-pointer rounded-lg px-3 py-2 text-xs font-bold '+(mode===i?'bg-white text-[#123d36]':'hover:bg-white/10')}>{name}</button>)}
            </div>
        </div>
        <div className="mx-auto flex max-w-[1500px] flex-col lg:flex-row">
            <aside className="shrink-0 border-sauna-border bg-sauna-surface p-4 lg:min-h-[calc(100dvh-70px)] lg:w-60 lg:border-r">
                <div className="flex items-center gap-3 px-2 pb-4"><img src="/logo-tropical.png" alt="" className="size-12 object-contain"/><div><strong>Sauna Tropical</strong><p className="text-xs text-sauna-ink-secondary">Local de demostración</p></div></div>
                {admin && <nav className="flex gap-1 overflow-x-auto lg:mt-5 lg:flex-col">{sections.map(({icon:Item,title:name},i)=><button key={name} onClick={()=>setTab(i)} className={'flex cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold '+(i===tab?'bg-sauna-green-soft text-sauna-green':'text-sauna-ink-secondary hover:bg-sauna-canvas')}><Item size={18}/>{name}</button>)}</nav>}
                <div className="mt-6 hidden border-t border-sauna-border px-3 pt-5 text-sm text-sauna-ink-secondary lg:block"><p className="flex items-center gap-2"><LockKeyhole size={15}/> Operaciones bloqueadas</p><p className="mt-2 text-xs">No se admiten nuevos ingresos, ventas ni consumos.</p></div>
            </aside>
            <main className="min-w-0 flex-1 space-y-5 p-4 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><h1 className="text-2xl font-bold tracking-tight">{admin?sections[tab].title:'Estado del local'}</h1><p className="mt-1 text-sm text-sauna-ink-secondary">{admin?'7 al 13 de diciembre de 2026':'Sauna Tropical · Acceso restringido'}</p></div>
                    <button disabled className="inline-flex items-center gap-2 rounded-xl border border-sauna-border bg-sauna-surface px-4 py-2 text-sm opacity-60"><Plus size={17}/>Nuevo ingreso <LockKeyhole size={14}/></button>
                </div>
                <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950">
                    <Icon className="shrink-0" size={24}/>
                    <div className="min-w-48 flex-1"><h2 className="font-bold">{security?'Acceso restringido por seguridad':'Suscripción suspendida'}</h2>
                        <p className="mt-1 text-sm">{security?'Las consultas y exportaciones están bloqueadas durante la revisión.':admin?'Puedes consultar y exportar reportes. Las nuevas operaciones están bloqueadas.':'Solo puedes cerrar cuentas previas si tienes permiso.'}</p></div>
                    <button className={action} onClick={()=>setPopup('Contacto por WhatsApp')}><MessageCircle size={17}/>Contactar a MYN Systems</button>
                </section>
                {admin && <>
                    {tab===0 && <div className="grid gap-4 xl:grid-cols-[1fr_2fr]">
                        <div className={card+' flex flex-col justify-center gap-3'}><div className="flex items-center gap-2 text-sm font-semibold text-sauna-green"><Eye size={17}/> Solo lectura</div><p className="text-sm text-sauna-ink-secondary">Ventas de la semana</p><strong className="text-3xl tracking-tight">{money(week.reduce((a,b)=>a+b))}</strong><button className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-sauna-green" onClick={()=>setTab(1)}>Ver reporte <ArrowRight size={16}/></button></div>
                        <div className={card}><h2 className="font-bold">Ventas por día</h2><div className="mt-3 flex justify-between gap-1">{week.map((n,i)=><div key={i} className="flex h-36 flex-1 flex-col items-center justify-end gap-1.5 text-[10px] sm:text-xs"><span>{n}</span><div className={'w-3/5 max-w-12 rounded-t-md '+(i===5?'bg-sauna-green':'bg-emerald-400/60')} style={{height:n/16}}/><span className="text-sauna-ink-secondary">{days[i]}</span></div>)}</div></div>
                    </div>}
                    <section className={card}><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold">{title}</h2>{tab===1 && <div className="flex gap-2">{['PDF','Excel'].map(fmt=><button className={action} key={fmt} onClick={()=>setPopup('Exportar a '+fmt)}><Download size={15}/>{fmt}</button>)}</div>}</div>
                        <table className="w-full text-left text-xs sm:text-sm"><thead><tr>{columns.slice(0,3).map(c=><th key={c} className="pb-3 font-medium text-sauna-ink-secondary last:text-right">{c}</th>)}</tr></thead><tbody>{columns.slice(3).map(row=><tr key={row} className="border-t border-sauna-border">{row.split('|').map(v=><td key={v} className="py-3 last:text-right last:font-semibold">{v}</td>)}</tr>)}</tbody></table>
                    </section>
                </>}
                {!security && <section className={card+' flex flex-wrap items-center gap-3'}><Clock3 size={21}/><div className="min-w-40 flex-1"><h2 className="font-bold">{closed?'Cuenta 018 cerrada en la demo':'Cuenta 018 · Pendiente de cierre'}</h2><p className="text-sm text-sauna-ink-secondary">Abierta antes de la suspensión · Sin consumos nuevos</p></div><button className={action} onClick={()=>closed?setClosed(false):setPopup('Cierre de cuenta 018')}>{closed?'Reiniciar ejemplo':'Revisar cierre'}</button></section>}
                {security && <p className={card}>Ejemplo de la excepción de seguridad, aún pendiente de aprobación. Contacta al proveedor para revisar el acceso.</p>}
            </main>
        </div>
        {popup && <dialog open aria-label={popup} className="fixed inset-0 z-50 grid size-full max-h-none max-w-none place-items-center bg-black/45 p-4" onKeyDown={e=>{if(e.key==='Escape')setPopup('')}}>
            <div className={card+' w-full max-w-md space-y-4 text-sauna-ink'}><div className="flex justify-between gap-3"><strong>{popup}</strong><button aria-label="Cerrar" className="cursor-pointer" onClick={()=>setPopup('')}><X size={19}/></button></div>
                {popup.startsWith('Cierre')?<><p>Entrada general · S/ 35.00</p><p>Solo se permite finalizar la cuenta existente. Esta simulación no registra cobros ni modifica la caja.</p><button className={action} onClick={()=>{setClosed(true);setPopup('')}}>Simular cierre</button></>:popup.startsWith('Contacto')?<p>Mensaje de ejemplo sin enviar — «Hola, MYN Systems. Quisiera revisar la suspensión de mi local Sauna Tropical».</p>:<p>El administrador podrá descargar este reporte histórico. Esta vista de prueba no genera archivos.</p>}
            </div>
        </dialog>}
    </div>
}
