import type { ErrorApi } from '../../api/error';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../api/axios.config';

type Servicio = { id:number; nombre:string };
type Recurso = { id:number; codigo:string; nombre:string; tipo:string; activo:number; servicios:number[]; estado_disponibilidad:'LIBRE'|'OCUPADO'|'RESERVADO'|'INACTIVO'; ocupado_hasta:string|null; proxima_reserva:string|null };
type Formulario = { id?:number; codigo:string; nombre:string; tipo:string; activo:boolean; servicios:number[] };
const nuevo = ():Formulario => ({codigo:'',nombre:'',tipo:'SAUNA_FAMILIAR',activo:true,servicios:[]});

export function RecursosServicioSettings() {
    const client=useQueryClient();
    const [form,setForm]=useState<Formulario>(nuevo);
    const {data,isLoading,isError,isRefetchError}=useQuery<{recursos:Recurso[];servicios:Servicio[]}>({queryKey:['admin-recursos-servicio'],queryFn:async()=>(await api.get('/admin/recursos-servicio')).data.data,refetchInterval:5000,refetchIntervalInBackground:false,refetchOnMount:'always'});
    const save=useMutation({mutationFn:()=>api.post('/admin/recursos-servicio',form),onSuccess:()=>{client.invalidateQueries({queryKey:['admin-recursos-servicio']});client.invalidateQueries({queryKey:['recursos']});setForm(nuevo());toast.success('Recurso guardado');},onError:(e: ErrorApi)=>toast.error(e.response?.data?.error?.message || 'No se pudo guardar el recurso')});
    return <section className="rounded-2xl border border-sauna-border bg-sauna-surface p-5 space-y-4">
        <div><h2 className="text-lg font-bold">Saunas y recursos físicos</h2><p className="text-sm text-sauna-ink-muted">Relaciona cada recurso con los servicios que puede atender. Se asigna uno disponible al iniciar cada sesión.</p></div>
        {isLoading && <p>Cargando recursos…</p>}{isError && <p role="alert">No se pudieron actualizar los recursos{isRefetchError ? '; los estados mostrados pueden estar desactualizados' : ''}.</p>}
        <ul className="divide-y divide-sauna-border">{data?.recursos.map(r=><li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><strong>{r.nombre}</strong> <small>{r.codigo} · {({LIBRE:'Libre ahora',OCUPADO:'Ocupado',RESERVADO:'Reservado',INACTIVO:'Inactivo'} as const)[r.estado_disponibilidad]}</small>{r.ocupado_hasta && <small className="block">Ocupado hasta {r.ocupado_hasta}</small>}{r.proxima_reserva && <small className="block">Próxima reserva: {r.proxima_reserva}</small>}</span><button type="button" className="rounded-lg border border-sauna-border px-3 py-2" onClick={()=>setForm({id:r.id,codigo:r.codigo,nombre:r.nombre,tipo:r.tipo,activo:!!Number(r.activo),servicios:r.servicios})}>Editar {r.nombre}</button></li>)}</ul>
        <form className="grid gap-3 md:grid-cols-2" onSubmit={e=>{e.preventDefault();save.mutate();}}>
            <h3 className="font-bold md:col-span-2">{form.id?'Editar recurso':'Nuevo recurso'}</h3>
            <label>Código<input required maxLength={20} value={form.codigo} onChange={e=>setForm({...form,codigo:e.target.value})} className="mt-1 w-full rounded-lg border border-sauna-border bg-sauna-control p-2" /></label>
            <label>Nombre<input required maxLength={100} value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})} className="mt-1 w-full rounded-lg border border-sauna-border bg-sauna-control p-2" /></label>
            <label>Tipo<select value={form.tipo} onChange={e=>setForm({...form,tipo:e.target.value})} className="mt-1 w-full rounded-lg border border-sauna-border bg-sauna-control p-2"><option value="SAUNA_FAMILIAR">Sauna familiar</option><option value="SAUNA_PAREJA">Sauna pareja</option><option value="JACUZZI">Jacuzzi</option><option value="DUCHA">Ducha</option><option value="SILLON">Sillón</option></select></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.activo} onChange={e=>setForm({...form,activo:e.target.checked})} />Activo</label>
            <fieldset className="md:col-span-2"><legend className="font-semibold">Servicios compatibles</legend><div className="grid gap-2 sm:grid-cols-2">{data?.servicios.map(servicio=><label key={servicio.id} className="flex items-center gap-2"><input type="checkbox" checked={form.servicios.includes(servicio.id)} onChange={e=>setForm({...form,servicios:e.target.checked?[...form.servicios,servicio.id]:form.servicios.filter(id=>id!==servicio.id)})}/>{servicio.nombre}</label>)}</div></fieldset>
            <div className="flex gap-2 md:col-span-2"><button type="submit" disabled={save.isPending} className="rounded-lg bg-sauna-green px-4 py-2 font-bold text-white disabled:opacity-50">{save.isPending?'Guardando…':'Guardar recurso'}</button>{form.id && <button type="button" className="rounded-lg border border-sauna-border px-4 py-2" onClick={()=>setForm(nuevo())}>Cancelar edición</button>}</div>
        </form>
    </section>;
}
