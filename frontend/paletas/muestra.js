import {format,subDays} from 'date-fns'
export const formatCurrency=n=>'S/ '+n.toFixed(2)
export function useTemaGrafico(){
 const dark=document.documentElement.dataset.tema==='oscuro'
 const eje=dark?'#CBD5E1':'#475569', serie=dark?'#34D399':'#047857'
 const rejilla=dark?'#42536A':'#DCE4ED'
 return {eje,serie,rejilla,tooltipFondo:dark?'#111C30':'white',tooltipTexto:eje,tooltipBorde:rejilla,categorica:[serie,dark?'#93B5DD':'#476789']}
}
const ventas=[120,180,155,245,310,215,160,250,290,210,340,420,360,320].map((total_ventas,i)=>({
 fecha:format(subDays(new Date(),13-i),'yyyy-MM-dd'),total_ventas,total_transacciones:16,total_efectivo:200,total_yape:120
}))
const graficos={
 horas:[20,40,25,60,40,35,60,40].map((total,i)=>({hora:i+8,total})),
 productos:[['Agua mineral',8,24],['Bebida rehidratante',5,30],['Jabón',3,9]].map(([nombre,cantidad_vendida,total_generado])=>({nombre,cantidad_vendida,total_generado}))
}
export default {get:async ruta=>({data:{data:ruta.endsWith('/ventas')?ventas:graficos}})}
