// Calles comerciales de Quiroga, Santa Lucía, Claret, Inglés, San Jorge, Marco Fidel Suárez y Olaya: escribe
// dist/rafaelUribeCalles.js con el trazo de las cuadras donde Catastro registra locales, su gente, sus puestos y las celdas que tocan.
//   node source/rafaelUribe/comercio.mjs
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {abrir,aTramo,que,celdaDe,dentro} from './lugar.mjs'
const base=new URL('../../',import.meta.url).pathname,C=JSON.parse(readFileSync(base+'source/rafaelUribe/celdas.json'))
// clave: nombres de vía, y si hace falta la caja [x0,x1,z0,z1] que deja sólo el tramo del barrio.
export const calles={
 cl32:[['Calle 32 Sur','Carrera 23C'],[-1620,-700,12350,13100]],
 cl33:[['Calle 33 Sur'],[-1560,-960,12600,13140]],
 cl33r:[['Calle 33 Sur'],[-3200,-2500,11200,11600]],
 ak24:[['Avenida Carrera 24']],ac44:[['Avenida Calle 44 Sur']],
 cr27:[['Carrera 27','Calle 42 Sur'],[-2960,-2000,12500,13400]],
 cr20:[['Carrera 20'],[-1960,-1780,13500,14100]],
 dg45:[['Diagonal 45A Sur','Diagonal 45B Sur','Diagonal 45 Bis B Sur','Diagonal 45F Sur','Diagonal 46 Sur'],[-1960,-700,13600,14300]],
 cl43:[['Calle 43 Sur'],[-1500,-300,13700,14100]],
 cl28:[['Calle 28 Sur'],[-1560,-440,11500,12520]]}
const CERCA=70,MINIMO=7,red=v=>Math.round(v*10)/10
const vias={},locales=[]
for(const id of C){
 const d=abrir(id);if(!d)continue
 for(const v of d.vias)if(!v.nivel)(vias[v.nombre]??=[]).push(v)
 const f=base+'source/casas/datos/'+id+'.json';if(!existsSync(f))continue
 const fichas=JSON.parse(readFileSync(f));for(const e of d.edificios)if(fichas[e.id]?.[4])locales.push([0,1].map(k=>e.p.reduce((s,p)=>s+p[k],0)/e.p.length))
}
const ejes={},anchos={}
for(const k in calles){
 const [nombres,q]=calles[k],enCaja=p=>!q||p[0]>=q[0]&&p[0]<=q[1]&&p[1]>=q[2]&&p[1]<=q[3],suyas=nombres.flatMap(n=>vias[n]??[])
 // Cuadras cortadas cada 12 m como mucho; quedan las que tienen locales a los lados.
 const l=[];for(const v of suyas)for(let i=1;i<v.p.length;i++){const [a,b]=[v.p[i-1],v.p[i]],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12)),t=s=>[a[0]+(b[0]-a[0])*s/n,a[1]+(b[1]-a[1])*s/n];for(let j=0;j<n;j++)if(enCaja(t(j))&&enCaja(t(j+1)))l.push([t(j),t(j+1)])}
 const suyos=locales.filter(p=>l.some(([a,b])=>aTramo(p,a,b)<17))
 const van=l.filter(([a,b])=>{const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;return suyos.filter(p=>Math.hypot(p[0]-x,p[1]-z)<CERCA).length>=MINIMO})
 // Se empatan por las puntas en líneas largas.
 const junto=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.6,lineas=[];let quedan=van.slice()
 while(quedan.length){const o=quedan.shift().slice();for(let s=true;s;){s=false;for(let i=0;i<quedan.length;i++){const [a,b]=quedan[i];if(junto(o.at(-1),a))o.push(b);else if(junto(o.at(-1),b))o.push(a);else if(junto(o[0],a))o.unshift(b);else if(junto(o[0],b))o.unshift(a);else continue;quedan.splice(i,1);s=true;break}}lineas.push(o)}
 ejes[k]=lineas.filter(o=>o.length>3).map(o=>{const r=[o[0]];for(let i=1;i<o.length-1;i++)if(aTramo(o[i],r.at(-1),o[i+1])>.08)r.push(o[i]);r.push(o.at(-1));return r.map(p=>p.map(red))})
 anchos[k]=suyas[0]?.w??3.6
}
// ---------- Andenes: gente y puestos ----------
const arbol=([x,z],r)=>{const [i,j]=celdaDe([x,z]).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of abrir((i+a)+'_'+(j+b))?.arboles??[])if(Math.hypot(t[0]-x,t[1]-z)<r)return true;return false}
const libre=(p,m=.5)=>{const q=que(p,m);return !q.has('via')&&!q.has('edificio')&&!q.has('ciclorruta')&&!arbol(p,.7)}
const recorrer=(o,paso,f,desde=0)=>{let s=desde;for(let i=1,l=0;i<o.length;i++){const [a,b]=[o[i-1],o[i]],h=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/h,v=(b[1]-a[1])/h;while(s<l+h){f([a[0]+u*(s-l),a[1]+v*(s-l)],u,v,s);s+=paso}l+=h}}
const caminan=[],quietos=[],puestos=[],lejos=(l,p,r)=>l.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>r)
for(const k in ejes)for(const o of ejes[k])for(const g of [1,-1]){
 const lado=(p,u,v,s,d)=>[p[0]+u*s-v*g*d,p[1]+v*s+u*g*d],w=anchos[k]
 recorrer(o,40,(p,u,v)=>{for(const d of [2.1,1.7,1.4,2.6]){const r=[0,4,8,12,16].map(t=>lado(p,u,v,t,w+d));if(r.every(q=>libre(q))&&lejos(caminan,r[0],14)){caminan.push([...r[0],...r[4]].map(red));break}}},g>0?6:25)
 recorrer(o,52,(p,u,v)=>{for(const d of [2.4,1.9,1.5]){const a=lado(p,u,v,0,w+d),b=lado(p,u,v,.95,w+d);if(libre(a)&&libre(b)&&lejos(quietos,a,14)){quietos.push([...a,...b].map(red),[...b,...a].map(red));break}}},g>0?33:12)
 recorrer(o,64,(p,u,v)=>{for(const d of [1.3,1.7]){const a=lado(p,u,v,0,w+d);if(libre(a,.4)&&lejos(puestos,a,30)){puestos.push(a.map(red));break}}},g>0?20:52)
}
// Sitios con gente quieta o paseando: [x, z, radio, cuántos caminan, cuántas parejas]. Los escribe a mano quien los dibuja.
const sitios=[[-1750,12960,50,6,3],[-2110,11735,55,6,4],[-2230,11760,30,3,2],[-1995,11900,40,3,2],[-2660,13020,45,4,3],[-1190,12690,26,4,3],[-1345,13560,40,4,3],[-2306,12768,17,2,3],[-1270,12590,20,3,2],[-1460,12800,40,3,3]]
const {sitios:zonas}=await import(base+'dist/rafaelUribeDatos.js').catch(()=>({sitios:[]}))
const estorbos=zonas.flatMap(s=>[...s.canchas.map(c=>c[1]),...s.edificios.map(e=>e.p)]),enParque=p=>libre(p,.6)&&!estorbos.some(r=>dentro(p,r)),azar=(x,k=0)=>{const s=Math.sin(x*12.9898+k*37.719)*43758.5453;return s-Math.floor(s)}
for(const [x,z,R,n,m] of sitios){let a=0,b=0
 for(let i=0;i<900&&(a<n||b<m);i++){
  const t=azar(x+i*.37,1)*6.283,r=R*Math.sqrt(azar(z+i*.71,2)),p=[x+r*Math.cos(t),z+r*Math.sin(t)],g=azar(i+x,5)*6.283
  if(a<n){const q=[0,.25,.5,.75,1].map(k=>[p[0]+k*14*Math.cos(g),p[1]+k*14*Math.sin(g)]);if(q.every(enParque)&&lejos(caminan,p,7)){caminan.unshift([...q[0],...q[4]].map(red));a++;continue}}
  if(b<m){const q=[p[0]+.95*Math.cos(g),p[1]+.95*Math.sin(g)];if(enParque(p)&&enParque(q)&&lejos(quietos,p,7)){quietos.unshift([...p,...q].map(red),[...q,...p].map(red));b++}}}
 if(a<n||b<m)console.log('sitio con poco campo',x,z,a+'/'+n,b+'/'+m)}
const TOPE=22,van={},cupo=(l,de)=>{const r=[];for(let i=0;i<l.length;i+=de){const c=celdaDe(l[i]);if((van[c]??0)+de<=TOPE){van[c]=(van[c]??0)+de;r.push(...l.slice(i,i+de))}}return r}
const caminanVan=cupo(caminan,1),quietosVan=cupo(quietos,2)
const mias=new Set(C),celdas=new Set();for(const k in ejes)for(const o of ejes[k])recorrer(o,4,(p,u,v)=>{for(const d of [-12,0,12])celdas.add(celdaDe([p[0]-v*d,p[1]+u*d]))})
const J=JSON.stringify
writeFileSync(base+'dist/rafaelUribeCalles.js',`// Lo escribe source/rafaelUribe/comercio.mjs. Trazo de las calles: © colaboradores de OpenStreetMap (ODbL); locales: Catastro.
export const ejes=${J(ejes)}
// Celdas por donde pasan: rafaelUribeCasas.js les pone la receta con comercio.
export const celdasCalles=${J([...celdas].filter(c=>mias.has(c)).sort().join(' '))}
// Van y vienen por el andén.
export const caminan=${J(caminanVan.filter(q=>mias.has(celdaDe(q))))}
// Quieto en (x,z) mirando hacia (X,Z): parejas que conversan.
export const quietos=${J(quietosVan.filter(q=>mias.has(celdaDe(q))))}
export const puestos=${J(puestos.filter(q=>mias.has(celdaDe(q))))}
`)
for(const k in ejes)console.log(k,ejes[k].length,'tramos',Math.round(ejes[k].reduce((s,o)=>s+o.reduce((t,p,i)=>i?t+Math.hypot(p[0]-o[i-1][0],p[1]-o[i-1][1]):0,0),0)),'m')
console.log(caminanVan.length,'caminan',quietosVan.length,'quietos',puestos.length,'puestos',celdas.size,'celdas')
