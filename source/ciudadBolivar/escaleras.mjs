// Escaleras de barrio de Ciudad Bolívar: junta las de OpenStreetMap (highway=steps) con las calles y los predios del juego y escribe
// dist/bolivarEscalerasDatos.js, repartidas por cuadra. Donde estorba una casa o empieza la calzada, el tramo se corta.
//   node source/ciudadBolivar/escaleras.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {abrir,celdaDe,aTramo,dentro} from './lugar.mjs'
import {estaciones} from '../../dist/cableBolivar.js'
import {enPlanta} from '../../dist/cableBolivarEstaciones.js'
import {linea} from '../../dist/cableBolivarDatos.js'
const {hypot,min,max,ceil,round}=Math,vias=JSON.parse(readFileSync(new URL('escaleras.json',import.meta.url))),mias=new Set(JSON.parse(readFileSync(new URL('celdas.json',import.meta.url))))
const {parques}=await import('../../dist/bolivarDatos.js').catch(()=>({parques:[]}))
const propio=(x,z)=>estaciones.some(e=>enPlanta(e,x,z,4))||x> -4070&&x< -4034&&z>17880&&z<17904||parques.some(q=>q.gradas!==false&&dentro([x,z],q.lindero))
function holgura(x,z){
 const [i,j]=celdaDe([x,z]).split('_').map(Number);let casa=9,calle=9
 for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
  const d=abrir(a+'_'+b);if(!d)continue
  for(const v of d.vias)for(let k=1;k<v.p.length;k++)calle=min(calle,aTramo([x,z],v.p[k-1],v.p[k])-v.w)
  for(const {p} of d.edificios){if(hypot(p[0][0]-x,p[0][1]-z)>60)continue;for(let k=0;k<p.length;k++)casa=min(casa,aTramo([x,z],p[k],p[(k+1)%p.length]));if(dentro([x,z],p))casa=-1}
 }
 return [casa,calle]
}
const salida=new Map();let metros=0,fuera=0
for(const [,pts] of vias)for(let k=1;k<pts.length;k++){
 const [a,b]=pts[k-1],[c,d]=pts[k],L=hypot(c-a,d-b);if(L<1.5)continue
 const N=ceil(L/1.5);let ini=null,ancho=9
 const cerrar=t=>{if(ini===null)return;const p=[a+(c-a)*ini,b+(d-b)*ini],q=[a+(c-a)*t,b+(d-b)*t],l=hypot(q[0]-p[0],q[1]-p[1]),h=celdaDe([(p[0]+q[0])/2,(p[1]+q[1])/2]);if(l>2.5&&mias.has(h)){if(!salida.has(h))salida.set(h,[]);const x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,color=linea.slice(11).some((e,i,o)=>i&&aTramo([x,z],o[i-1],e)<190)||hypot(x+4180,z-18340)<260;salida.get(h).push([...p,...q].map(v=>round(v*10)).concat(round(ancho*100),+color));metros+=l}ini=null;ancho=9}
 for(let i=0;i<=N;i++){
  const t=i/N,x=a+(c-a)*t,z=b+(d-b)*t,[casa,calle]=holgura(x,z)
  if(casa<.75||calle<1.3||propio(x,z)){fuera++;cerrar(max(0,(i-1)/N));continue}
  ini??=t;ancho=min(ancho,1.45,casa-.12,calle-.2)
 }
 cerrar(1)
}
const orden=[...salida].sort(([a],[b])=>{const [i,j]=a.split('_').map(Number),[k,l]=b.split('_').map(Number);return i-k||j-l})
writeFileSync(new URL('../../dist/bolivarEscalerasDatos.js',import.meta.url),`// © colaboradores de OpenStreetMap, ODbL. Generado por source/ciudadBolivar/escaleras.mjs.
// Por cuadra: x, z de un extremo y del otro en decímetros, medio ancho en centímetros y 1 si las contrahuellas van pintadas.
export const escaleras={
${orden.map(([c,l])=>` '${c}':${JSON.stringify(l)}`).join(',\n')}
}
`)
console.log(orden.length+' cuadras,',[...salida.values()].reduce((s,l)=>s+l.length,0)+' tramos,',round(metros)+' m;',round(fuera*1.5),'m sin espacio')
