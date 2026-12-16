import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {MemoryRouter} from 'react-router-dom'
import {QueryClient,QueryClientProvider} from '@tanstack/react-query'
import {House,UserPlus,Users,Wallet,ReceiptText,Package,TriangleAlert,ChartColumn,UserCog,Settings,FileText,Moon,Sun,Bell,UserRound,ChevronDown,Menu} from 'lucide-react'
import {InicioResumen} from '../src/pages/InicioResumen'
import logo from '../public/logo-tropical.png'
import '../src/index.css'
import './vista.css'

const grupos=[
 ['Operación',[House,'Inicio'],[UserPlus,'Nueva entrada'],[Users,'Cuentas activas'],[Wallet,'Caja']],
 ['Gestión',[ReceiptText,'Ventas y comprobantes'],[Package,'Productos'],[TriangleAlert,'Pérdidas'],[ChartColumn,'Reportes']],
 ['Administración',[UserCog,'Personal'],[Settings,'Configuración'],[FileText,'Facturación electrónica']]
]
const client=new QueryClient()
const metrics={personas_dentro:8,cuentas_activas:6,caja_abierta:true,servicios_activos:4,alertas_stock:2,productos_stock_bajo:[{id:1,nombre:'Agua mineral',stock:4},{id:2,nombre:'Jabón',stock:2}]}
function Vista(){
 const [tema,cambiar]=useState(location.hash==='#claro'?'claro':'oscuro')
 const [menu,abrir]=useState(false)
 document.documentElement.dataset.tema=tema
 return <div id="demo" className="app-pos">
  <aside className={menu?'visible':''}>
   <div className="marca"><img src={logo} alt=""/><div><b>Sauna Oasis</b><small>Gestión integral</small></div></div>
   {grupos.map(([titulo,...items])=><div key={titulo}><h3>{titulo}</h3>{items.map(([Icon,n])=><div key={n} className={'fila '+(n==='Inicio'?'actual':'')}><Icon size={18}/>{n}</div>)}</div>)}
  </aside>
  <header>
   <button className="menu" aria-label="Menú" aria-expanded={menu} onClick={()=>abrir(!menu)}><Menu/></button>
   <div className="ruta"><small>Sauna Tropical</small><b>Inicio</b></div>
   <nav aria-label="Paleta">{[[Moon,'oscuro','Oscuro premium'],[Sun,'claro','Claro elegante']].map(([Icon,id,n])=><button key={id} aria-pressed={tema===id} onClick={()=>{cambiar(id);location.hash=id;abrir(false)}}><Icon size={16}/>{n}</button>)}</nav>
   <div className="estado"><Wallet size={16}/> Caja abierta</div><Bell className="campana" size={18}/>
   <div className="usuario"><UserRound size={18}/><div>jorge<small>ADMINISTRADOR</small></div><ChevronDown size={16}/></div>
  </header>
  <main onClick={()=>abrir(false)}>
   <InicioResumen metrics={metrics} nombre="jorge"/>
   <footer>Vista previa · Datos de ejemplo · Accesos del sistema desactivados</footer>
  </main>
 </div>
}
createRoot(document.getElementById('root')).render(<MemoryRouter><QueryClientProvider client={client}><Vista/></QueryClientProvider></MemoryRouter>)
