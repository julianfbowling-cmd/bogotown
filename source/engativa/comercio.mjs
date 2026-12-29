// Calles comerciales de Engativá occidental y del borde de Suba: escribe dist/engativaComercioDatos.js con el trazo de las cuadras donde
// Catastro o el mapa abierto registran locales, el oficio de los que trae el mapa y la gente, los puestos y los bolardos de sus andenes.
//   node source/engativa/comercio.mjs
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {abrir,aTramo,que,celdaDe,azar} from './lugar.mjs'
const base=new URL('../../',import.meta.url).pathname,C=readFileSync(base+'source/engativa/celdas.txt','utf8').trim().split(' '),mias=new Set(C)
// calle: vías y caja x0,z0,x1,z1 en la que cuentan.
export const calles={
 cr121:[['Carrera 121'],[-11000,100,-10000,1500]],
 cl67:[['Calle 67'],[-10700,300,-9700,1200]],
 tv113f:[['Transversal 113F','Calle 66A'],[-10400,600,-9600,1500]],
 cl70c:[['Calle 70C'],[-9900,300,-8900,1000]],
 garces:[['Carrera 112A','Carrera 111C','Carrera 112'],[-9700,300,-8900,1300]],
 cl72f:[['Calle 72F'],[-9900,-300,-8900,500]],
 unir:[['Calle 76A','Calle 76','Carrera 116C'],[-10420,-330,-9780,-60]],
 cl132d:[['Calle 132D'],[-11300,-3300,-9900,-2000]],
 cl138:[['Calle 138'],[-11300,-3600,-9900,-2400]]
}
const CERCA=70,MINIMO=7,red=v=>Math.round(v*10)/10
const vias={},locales=[],mapa=JSON.parse(readFileSync(base+'source/engativa/locales.json'))
for(const id of C){
 const d=abrir(id);if(!d)continue
 for(const v of d.vias)if(!v.nivel)(vias[v.nombre]??=[]).push(v)
 const f=base+'source/casas/datos/'+id+'.json';if(!existsSync(f))continue
 const fichas=JSON.parse(readFileSync(f));for(const e of d.edificios)if(fichas[e.id]?.[4])locales.push([0,1].map(k=>e.p.reduce((s,p)=>s+p[k],0)/e.p.length))
}
for(const [x,z] of mapa)locales.push([x,z],[x,z])
const ejes={},anchos={}
for(const k in calles){
 // Cuadras cortadas cada 12 m como mucho; quedan las que tienen locales a los lados.
 const [nombres,[x0,z0,x1,z1]]=calles[k];ejes[k]=[]
 for(const nombre of nombres){
  const l=[];for(const v of vias[nombre]??[])for(let i=1;i<v.p.length;i++){const [a,b]=[v.p[i-1],v.p[i]];if(a[0]<x0||a[0]>x1||a[1]<z0||a[1]>z1)continue;const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12)),q=t=>[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n];anchos[k]=Math.max(anchos[k]??0,v.w);for(let j=0;j<n;j++)l.push([q(j),q(j+1)])}
  const suyos=locales.filter(p=>l.some(([a,b])=>aTramo(p,a,b)<18))
  const van=l.filter(([a,b])=>{const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;return suyos.filter(p=>Math.hypot(p[0]-x,p[1]-z)<CERCA).length>=MINIMO})
  // Se empatan por las puntas en líneas largas.
  const junto=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.6,lineas=[];let quedan=van.slice()
  while(quedan.length){const o=quedan.shift().slice();for(let s=true;s;){s=false;for(let i=0;i<quedan.length;i++){const [a,b]=quedan[i];if(junto(o.at(-1),a))o.push(b);else if(junto(o.at(-1),b))o.push(a);else if(junto(o[0],a))o.unshift(b);else if(junto(o[0],b))o.unshift(a);else continue;quedan.splice(i,1);s=true;break}}lineas.push(o)}
  ejes[k].push(...lineas.filter(o=>o.length>3).map(o=>{const r=[o[0]];for(let i=1;i<o.length-1;i++)if(aTramo(o[i],r.at(-1),o[i+1])>.08)r.push(o[i]);r.push(o.at(-1));return r.map(p=>p.map(red))}))
 }
}
// ---------- Andenes: gente, puestos y bolardos ----------
const anchoEn=p=>{let m=9,w=3.6;for(const v of abrir(celdaDe(p))?.vias??[])for(let i=1;i<v.p.length;i++){const d=aTramo(p,v.p[i-1],v.p[i]);if(d<m){m=d;w=v.w}}return w}
const arbol=([x,z],r)=>{const [i,j]=celdaDe([x,z]).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of abrir((i+a)+'_'+(j+b))?.arboles??[])if(Math.hypot(t[0]-x,t[1]-z)<r)return true;return false}
const libre=(p,m=.5)=>{const q=que(p,m);return mias.has(celdaDe(p))&&!q.has('via')&&!q.has('edificio')&&!q.has('ciclorruta')&&!arbol(p,.7)}
const recorrer=(o,paso,f,desde=0)=>{let s=desde;for(let i=1,l=0;i<o.length;i++){const [a,b]=[o[i-1],o[i]],h=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/h,v=(b[1]-a[1])/h;while(s<l+h){f([a[0]+u*(s-l),a[1]+v*(s-l)],u,v,s);s+=paso}l+=h}}
const caminan=[],quietos=[],puestos=[],bolardos=[],lejos=(l,p,r)=>l.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>r)
for(const k in ejes)for(const o of ejes[k])for(const g of [1,-1]){
 const lado=(p,u,v,s,d)=>[p[0]+u*s-v*g*d,p[1]+v*s+u*g*d]
 recorrer(o,44,(p,u,v)=>{const w=anchoEn(p);for(const d of [2.1,1.7,1.4,2.6]){const r=[0,4,8,12,16].map(t=>lado(p,u,v,t,w+d));if(r.every(q=>libre(q))&&lejos(caminan,r[0],14)){caminan.push([...r[0],...r[4]].map(red));break}}},g>0?6:27)
 recorrer(o,52,(p,u,v)=>{const w=anchoEn(p);for(const d of [2.4,1.9,1.5]){const a=lado(p,u,v,0,w+d),b=lado(p,u,v,.95,w+d);if(libre(a)&&libre(b)&&lejos(quietos,a,14)){quietos.push([...a,...b].map(red),[...b,...a].map(red));break}}},g>0?33:12)
 recorrer(o,72,(p,u,v)=>{const w=anchoEn(p);for(const d of [1.3,1.7]){const a=lado(p,u,v,0,w+d);if(libre(a,.4)&&lejos(puestos,a,30)){puestos.push(a.map(red));break}}},g>0?20:55)
 // Bolardos de Villas de Granada y de la principal del pueblo, en el borde del andén.
 if(k==='cl72f'||k==='cr121')recorrer(o,5.2,(p,u,v)=>{const w=anchoEn(p),a=lado(p,u,v,0,w+.62);if(libre(a,.3)&&libre(lado(p,u,v,0,w+2),.3)&&lejos(bolardos,a,2)&&azar(a[0],3)<.8)bolardos.push(a.map(red))},3)
}
// ---------- Parques: en los senderos y el pasto, fuera de canchas, juegos y agua ----------
const {sitios,discos,infantiles,bancas,postes}=await import(base+'dist/engativaSitiosDatos.js'),{mojado}=await import(base+'dist/jaboque.js'),dentro=(p,r)=>{let d=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>p[1])!==(e>p[1])&&p[0]<(c-a)*(p[1]-b)/(e-b)+a)d=!d}return d}
const llenos=sitios.flatMap(s=>[...(s.edificios??[]).map(e=>e.p),...(s.canchas??[]).map(q=>q[1])]),cosas=[...infantiles.map(q=>[...q.slice(0,2),6]),...bancas.map(q=>[...q.slice(0,2),1.6]),...postes.map(q=>[...q.slice(0,2),1])]
const enParque=p=>libre(p,.8)&&!que(p,.4).has('anden')&&!llenos.some(r=>dentro(p,r))&&!cosas.some(([x,z,r])=>Math.hypot(p[0]-x,p[1]-z)<r)&&mojado(...p)!==2,pasean=[],charlan=[]
// Mirador, Los Cerezos, plaza de Abel Rodríguez, jardín de Emaús, Santa Cecilia, Lisboa, La Riviera y Bosques de Granada.
for(const [x,z,R,n,m] of [[-9606,225,70,7,5],[-9378,372,34,3,3],[-9470,372,30,3,3],[-10565,712,26,2,2],[-10606,-2294,45,4,3],[-10143,-3007,40,4,3],[-9397,634,40,4,3],[-9350,39,45,3,3]]){
 let a=0,b=0;for(let i=0;i<900&&(a<n||b<m);i++){
  const t=azar(x+i*.37,1)*6.283,r=R*Math.sqrt(azar(z+i*.71,2)),p=[x+r*Math.cos(t),z+r*Math.sin(t)],g=azar(i+x,5)*6.283
  if(a<n){const q=[0,.25,.5,.75,1].map(k=>[p[0]+k*15*Math.cos(g),p[1]+k*15*Math.sin(g)]);if(q.every(enParque)&&lejos(pasean,p,7)&&lejos(charlan,p,3)){pasean.push([...q[0],...q[4]].map(red));a++;continue}}
  if(b<m){const q=[p[0]+.95*Math.cos(g),p[1]+.95*Math.sin(g)];if(enParque(p)&&enParque(q)&&lejos(charlan,p,7)&&lejos(pasean,p,3)){charlan.push([...p,...q].map(red),[...q,...p].map(red));b++}}
 }
 if(a<n||b<m)console.log('parque con poco campo',x,z,a+'/'+n,b+'/'+m)
}
const TOPE=26,van={}
const cupo=(l,de)=>{const r=[];for(let i=0;i<l.length;i+=de){const c=celdaDe(l[i]);if((van[c]??0)+de<=TOPE){van[c]=(van[c]??0)+de;r.push(...l.slice(i,i+de))}}return r}
const pv=cupo(pasean,1),hv=cupo(charlan,2),cv=cupo(caminan,1),qv=cupo(quietos,2),J=JSON.stringify
const cerca=mapa.filter(p=>Object.values(ejes).some(l=>l.some(o=>o.some((q,i)=>i&&aTramo(p,o[i-1],q)<16)))),tipos=[...new Set(cerca.map(l=>l[2]))].sort()
writeFileSync(base+'dist/engativaComercioDatos.js',`// Lo escribe source/engativa/comercio.mjs. Trazo de las calles y oficios: © colaboradores de OpenStreetMap (ODbL); locales: Catastro.
export const ejes=${J(ejes)}
export const oficiosMapa=${J(tipos)}
// Negocio del mapa: x, z y su oficio en la lista de arriba.
export const locales=${J(cerca.map(([x,z,t])=>[x,z,tipos.indexOf(t)]))}
// Van y vuelven por el andén.
export const caminan=${J(cv)}
// Quieto en (x,z) mirando hacia (X,Z): parejas que conversan.
export const quietos=${J(qv)}
// Lo mismo en los parques.
export const pasean=${J(pv)}
export const charlan=${J(hv)}
export const puestos=${J(puestos)}
export const bolardos=${J(bolardos)}
`)
for(const k in ejes)console.log(k,ejes[k].length,'tramos',Math.round(ejes[k].reduce((s,o)=>s+o.reduce((t,p,i)=>i?t+Math.hypot(p[0]-o[i-1][0],p[1]-o[i-1][1]):0,0),0)),'m',ejes[k].map(o=>o[0].map(Math.round)+' > '+o.at(-1).map(Math.round)).join(' | '))
console.log(cv.length,'caminan',qv.length,'quietos',puestos.length,'puestos',bolardos.length,'bolardos',cerca.length,'oficios del mapa')
