// Pasillos y cajones de parqueo de los conjuntos cerrados.
//   node source/bosaOccidente/parqueos.mjs [respuestas de Overpass.json ...]      con archivos vuelve a sacar pasillos.json
// Los pasillos son los de OpenStreetMap (highway=service). A cada lado se ponen los cajones de 2,6 × 4,6 m que caben sin tocar
// un edificio, otro pasillo ni el lindero. Escribe dist/bosaOccidenteParqueosDatos.js.
import {readFileSync,writeFileSync} from 'node:fs'
import {aJuego} from '../vacios/aerea.mjs'
import {celdasCasas} from '../../dist/casasIndice.js'
import {que,dentro,medio,aTramo,celdaDe,abrir} from './lugar.mjs'
const AQUI=new URL('.',import.meta.url).pathname,conjuntos=JSON.parse(readFileSync(AQUI+'conjuntos.json','utf8')),r1=v=>Math.round(v*10)/10
const lado=(p,r)=>r.reduce((m,b,i)=>i?Math.min(m,aTramo(p,r[i-1],b)):m,1e9)
if(process.argv.length>2){
 const l=[],vistos=new Set()
 for(const f of process.argv.slice(2))for(const e of JSON.parse(readFileSync(f,'utf8')).elements){
  if(e.type!=='way'||e.tags?.highway!=='service'||!e.geometry||vistos.has(e.id))continue
  vistos.add(e.id);const p=e.geometry.map(q=>aJuego(q.lon,q.lat).map(r1)),k=conjuntos.findIndex(c=>dentro(medio(p),c.p));if(k>=0)l.push([e.tags.service==='parking_aisle'?1:0,p])
 }
 l.sort((a,b)=>a[1][0][0]-b[1][0][0]);writeFileSync(AQUI+'pasillos.json','[\n'+l.map(e=>JSON.stringify(e)).join(',\n')+'\n]\n')
}
const pasillos=JSON.parse(readFileSync(AQUI+'pasillos.json','utf8')),A=2.6,F=4.6,W=2.7
const tramos=[]
for(const [cajones,p] of pasillos)for(let i=1;i<p.length;i++){
 let [a,b]=[p[i-1],p[i]];const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<3)continue
 const c=conjuntos.find(c=>dentro(medio([a,b]),c.p));if(!c)continue
 // Sólo la parte de adentro del lindero y fuera de una vía ya dibujada.
 const n=Math.ceil(l),bien=t=>{const q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],o=que(q);return dentro(q,c.p)&&!o.has('via')&&!o.has('edificio')&&abrir(celdaDe(q))}
 let s=0;while(s<n&&!bien((s+.5)/n))s++;let e=n;while(e>s&&!bien((e-.5)/n))e--;if(e-s<3)continue
 [a,b]=[[a[0]+(b[0]-a[0])*s/n,a[1]+(b[1]-a[1])*s/n],[a[0]+(b[0]-a[0])*e/n,a[1]+(b[1]-a[1])*e/n]]
 tramos.push({a,b,c,cajones:cajones&&Math.hypot(b[0]-a[0],b[1]-a[1])>8})
}
const puestos=[],filas=[];let total=0
for(const t of tramos){
 const {a,b,c}=t,l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],v=[-u[1],u[0]],m=Math.floor((l-1)/A),borde=(l-m*A)/2,lados=['','']
 if(t.cajones)for(const g of [0,1])for(let i=0;i<m;i++){
  const s=borde+(i+.5)*A,k=g?-1:1,P=(x,y)=>[a[0]+u[0]*(s+x)+v[0]*k*y,a[1]+u[1]*(s+x)+v[1]*k*y],o=P(0,W+F/2)
  const cabe=[[-1.2,W+.2],[1.2,W+.2],[-1.2,W+F],[1.2,W+F],[0,W+F/2],[0,W+F]].every(([x,y])=>{const q=P(x,y);return dentro(q,c.p)&&lado(q,c.p)>.5&&!que(q,.3).size})&&tramos.every(z=>z===t||aTramo(o,z.a,z.b)>W+1.5)&&!puestos.some(q=>Math.hypot(q[0]-o[0],q[1]-o[1])<2.5)
  lados[g]+=cabe?1:0
 }
 // Un cajón suelto no se pinta.
 const limpio=s=>s.replace(/(?<!1)1(?!1)/g,'0'),q=lados.map(limpio)
 q.forEach((r,g)=>{for(let i=0;i<r.length;i++)if(r[i]==='1'){const s=borde+(i+.5)*A,k=g?-1:1;puestos.push([a[0]+u[0]*s+v[0]*k*(W+F/2),a[1]+u[1]*s+v[1]*k*(W+F/2)]);total++}})
 const cod=s=>/1/.test(s)?s:'';filas.push([celdaDe(medio([a,b])),[...a.map(r1),...b.map(r1),cod(q[0]),cod(q[1])]])
}
// Se cargan con la receta de casas de la celda: donde no hay receta no hay patio.
const celdas={};for(const [id,f] of filas)if(/Conjuntos$/.test(celdasCasas.get(id)?.[1]??''))(celdas[id]??=[]).push(f)
writeFileSync(new URL('../../dist/bosaOccidenteParqueosDatos.js',import.meta.url),`// Generado por source/bosaOccidente/parqueos.mjs. Pasillos: © colaboradores de OpenStreetMap (ODbL).
// Por celda, cada pasillo: x,z,x,z y los cajones de sus dos lados, uno por cada 2,6 m (1 hay, 0 no cabe).
export const pasillos={
${Object.keys(celdas).sort().map(k=>JSON.stringify(k)+':'+JSON.stringify(celdas[k])).join(',\n')}
}
`)
console.log(filas.length+' pasillos, '+total+' cajones, '+Object.keys(celdas).length+' celdas')
