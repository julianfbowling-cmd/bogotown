// Calles comerciales de Antonio Nariño: escribe dist/narinoComercioDatos.js con el trazo de las cuadras donde Catastro o el mapa
// registran locales, el oficio de cada uno y la gente y los puestos de sus andenes.
//   node source/narino/comercio.mjs        Se corre antes de recetas.py.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {abrir,aTramo,que,celdaDe,azar,dentro} from './lugar.mjs'
const base=new URL('../../',import.meta.url).pathname,C=JSON.parse(readFileSync(base+'source/narino/celdas.json'))
// clave: nombres de la calle y caja [x0,z0,x1,z1] del tramo.
export const calles={
 cr24:[['Carrera 24B','Carrera 24C','Carrera 24D','Carrera 24F','Carrera 24G','Carrera 24H'],[-880,11170,-310,11740]],
 cl18:[['Calle 18 Sur','Calle 19 Sur'],[-900,11290,-420,11760]],cl17:[['Calle 17 Sur','Calle 16 Sur'],[-900,11080,-130,11520]],
 plaza:[['Carrera 19','Carrera 18','Calle 18 Sur','Calle 19 Sur','Calle 20 Sur','Avenida Carrera 24'],[-420,11330,-70,11740]],
 bares:[['Carrera 17','Calle 18 Sur','Calle 17 Sur','Carrera 16'],[-128,11290,140,11730]],
 mayo:[['Avenida Calle 22 Sur'],[-1720,11140,-880,11620]],ropa:[['Avenida Calle 22 Sur'],[-880,11500,420,12010]],
 poli:[['Calle 3 Sur','Calle 4 Sur','Calle 5 Sur','Carrera 10','Carrera 10A','Carrera 11','Carrera 11A','Carrera 11B','Carrera 11C','Carrera 11D','Carrera 12'],[840,10480,1215,10850]],
 muebles:[['Avenida Calle 26 Sur','Calle 26 Sur'],[-2440,10850,-1980,11010]],autos:[['Avenida Calle 1','Calle 1'],[-760,10190,560,10640]],
 isabel:[['Avenida Calle 3','Calle 2','Avenida Carrera 27'],[-1000,9580,-180,10180]],cl27:[['Calle 27 Sur'],[-760,11880,240,12480]]}
const CERCA=70,MINIMO=7,red=v=>Math.round(v*10)/10,J=JSON.stringify
const locales=JSON.parse(readFileSync(base+'source/narino/locales.json')) // [oficio,x,z] de OpenStreetMap
const vias={},puntos=locales.map(([,x,z])=>[x,z]),predios=[]
for(const id of C){
 const d=abrir(id);if(!d)continue
 for(const v of d.vias)if(!v.nivel)(vias[v.nombre]??=[]).push(v)
 for(const e of d.edificios)predios.push(e.p)
 const f=base+'source/casas/datos/'+id+'.json';if(!existsSync(f))continue
 const F=JSON.parse(readFileSync(f));for(const e of d.edificios)if(F[e.id]?.[4])puntos.push([0,1].map(k=>e.p.reduce((s,p)=>s+p[k],0)/e.p.length))
}
const ejes={}
for(const k in calles){
 const [nombres,caja]=calles[k],en=([x,z])=>!caja||x>caja[0]&&z>caja[1]&&x<caja[2]&&z<caja[3]
 // Cuadras cortadas cada 12 m como mucho; quedan las que tienen locales a los lados.
 const l=[];for(const v of nombres.flatMap(n=>vias[n]??[]))for(let i=1;i<v.p.length;i++){const [a,b]=[v.p[i-1],v.p[i]],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12)),q=t=>[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n];for(let j=0;j<n;j++)if(en(q(j)))l.push([q(j),q(j+1),v.w])}
 const suyos=puntos.filter(p=>l.some(([a,b,w])=>aTramo(p,a,b)<(w>4.5?w+18:17)))
 const van=l.filter(([a,b])=>{const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;return suyos.filter(p=>Math.hypot(p[0]-x,p[1]-z)<CERCA).length>=MINIMO})
 // Se empatan por las puntas en líneas largas del mismo ancho.
 const junto=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.6,lineas=[];let quedan=van.slice()
 while(quedan.length){const [a0,b0,w]=quedan.shift(),o=[a0,b0];for(let s=true;s;){s=false;for(let i=0;i<quedan.length;i++){const [a,b,W]=quedan[i];if(W!==w)continue;if(junto(o.at(-1),a))o.push(b);else if(junto(o.at(-1),b))o.push(a);else if(junto(o[0],a))o.unshift(b);else if(junto(o[0],b))o.unshift(a);else continue;quedan.splice(i,1);s=true;break}}lineas.push([w,o])}
 ejes[k]=lineas.filter(([,o])=>o.length>3).map(([w,o])=>{// sin puntos de sobra en las rectas
  const r=[o[0]];for(let i=1;i<o.length-1;i++)if(aTramo(o[i],r.at(-1),o[i+1])>.08)r.push(o[i]);r.push(o.at(-1));return [w,...r.map(p=>p.map(red))]})
}
// El punto del mapa a veces cae en el andén: se corre al predio más cercano, hasta 9 m.
const cerca=p=>{let m=9,c=null;for(const r of predios){if(Math.abs(r[0][0]-p[0])>70||Math.abs(r[0][1]-p[1])>70)continue;if(dentro(p,r))return p;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],d=aTramo(p,a,b);if(d<m){m=d;const x=r.reduce((s,q)=>s+q[0],0)/r.length,z=r.reduce((s,q)=>s+q[1],0)/r.length;c=dentro([x,z],r)?[x,z]:null}}}return c}
const enCalles=p=>Object.values(ejes).some(l=>l.some(([w,...o])=>o.some((q,i)=>i&&aTramo(p,o[i-1],q)<w+19))),censo={}
for(const [o,x,z] of locales)if(enCalles([x,z])){const p=cerca([x,z]);if(p)(censo[o]??=[]).push(...p.map(red))}
// ---------- Andenes: gente y puestos ----------
const arbol=([x,z],r)=>{const [i,j]=celdaDe([x,z]).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of abrir((i+a)+'_'+(j+b))?.arboles??[])if(Math.hypot(t[0]-x,t[1]-z)<r)return true;return false}
const motos=[]
const libre=(p,m=.5)=>{const q=que(p,m);return !q.has('via')&&!q.has('edificio')&&!q.has('ciclorruta')&&!arbol(p,.7)&&!motos.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<1.35)&&C.includes(celdaDe(p))}
const recorrer=(o,paso,f,desde=0)=>{let s=desde;for(let i=1,l=0;i<o.length;i++){const [a,b]=[o[i-1],o[i]],h=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/h,v=(b[1]-a[1])/h;while(s<l+h){f([a[0]+u*(s-l),a[1]+v*(s-l)],u,v,s);s+=paso}l+=h}}
// Motos en fila contra el sardinel, de frente a la calzada: filas largas en la Primero de Mayo y unas pocas en el Restrepo. Debe quedar
// más de un metro de paso hasta la fachada. [x, z, rumbo]
const filas={mayo:[44,7],cr24:[110,4]}
for(const k in filas)for(const [w,...o] of ejes[k])for(const g of [1,-1]){const [paso,n]=filas[k];recorrer(o,paso,(p,u,v,s)=>{
 const fila=[];for(let i=0;i<n-Math.floor(azar(s+g,3)*3);i++){const q=[p[0]+u*i*.92-v*g*(w+1.25),p[1]+v*i*.92+u*g*(w+1.25)],f=[q[0]-v*g*2.1,q[1]+u*g*2.1];if(!libre(q,.45)||!libre(f,.2)||que([q[0]+v*g*.95,q[1]-u*g*.95],0).has('via'))break;fila.push([...q.map(red),+Math.atan2(v*g,u*g).toFixed(2)])}
 const atras=fila[0]&&[2.5,4,5.5,7,8.5].some(d=>que([fila[0][0]-v*g*d,fila[0][1]+u*g*d],0).has('edificio')) // no en el separador
 if(atras&&fila.length>2&&motos.filter(q=>celdaDe(q)===celdaDe(fila[0])).length<34)motos.push(...fila)},g>0?9:17)}
const caminan=[],quietos=[],puestos=[],lejos=(l,p,r)=>l.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>r)
for(const k in ejes)for(const [w,...o] of ejes[k])for(const g of [1,-1]){
 const lado=(p,u,v,s,d)=>[p[0]+u*s-v*g*d,p[1]+v*s+u*g*d]
 recorrer(o,42,(p,u,v)=>{for(const d of [2.1,1.7,1.4,2.6,1.1]){const r=[0,4,8,12,16].map(t=>lado(p,u,v,t,w+d));if(r.every(q=>libre(q))&&lejos(caminan,r[0],14)){caminan.push([...r[0],...r[4]].map(red));break}}},g>0?6:27)
 recorrer(o,50,(p,u,v)=>{for(const d of [2.4,1.9,1.5,1.1]){const a=lado(p,u,v,0,w+d),b=lado(p,u,v,.95,w+d);if(libre(a)&&libre(b)&&lejos(quietos,a,14)){quietos.push([...a,...b].map(red),[...b,...a].map(red));break}}},g>0?33:12)
 recorrer(o,70,(p,u,v)=>{for(const d of [1.3,1.7]){const a=lado(p,u,v,0,w+d);if(libre(a,.4)&&lejos(puestos,a,30)){puestos.push(a.map(red));break}}},g>0?20:55)
}
const TOPE=24,van={}
const cupo=(l,de)=>{const r=[];for(let i=0;i<l.length;i+=de){const c=celdaDe(l[i]);if((van[c]??0)+de<=TOPE){van[c]=(van[c]??0)+de;r.push(...l.slice(i,i+de))}}return r}
const caminanVan=cupo(caminan,1),quietosVan=cupo(quietos,2)
writeFileSync(base+'dist/narinoComercioDatos.js',`// Lo escribe source/narino/comercio.mjs. Trazo y oficios: © colaboradores de OpenStreetMap (ODbL); locales: Catastro.
// calle -> tramos [medio ancho de la calzada, puntos...]
export const ejes=${J(ejes)}
// [oficio, x, z, x, z...]
export const locales=${J(Object.entries(censo).map(([o,p])=>[o,...p]))}
// Van y vuelven por el andén.
export const caminan=${J(caminanVan)}
// Quieto en (x,z) mirando hacia (X,Z): parejas que conversan.
export const quietos=${J(quietosVan)}
export const puestos=${J(puestos)}
// Motos quietas junto al sardinel: [x, z, rumbo].
export const motos=${J(motos)}
`)
const celdas=new Set();for(const k in ejes)for(const [,...o] of ejes[k])recorrer(o,4,(p,u,v)=>{for(const d of [-12,0,12])celdas.add(celdaDe([p[0]-v*d,p[1]+u*d]))})
writeFileSync(base+'source/narino/celdasComercio.json',J([...celdas].filter(c=>C.includes(c)).sort())+'\n')
for(const k in ejes)console.log(k,ejes[k].length,'tramos',Math.round(ejes[k].reduce((s,[,...o])=>s+o.reduce((t,p,i)=>i?t+Math.hypot(p[0]-o[i-1][0],p[1]-o[i-1][1]):0,0),0)),'m')
console.log(Object.entries(censo).map(([o,p])=>o+' '+p.length/2).join(', '));console.log(caminanVan.length,'caminan',quietosVan.length,'quietos',puestos.length,'puestos',motos.length,'motos',celdas.size,'celdas')
