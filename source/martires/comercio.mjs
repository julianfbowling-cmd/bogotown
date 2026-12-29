// Calles comerciales de Los Mártires. Escribe dist/martiresComercioDatos.js con el trazo de las calles, los oficios que trae OpenStreetMap
// (locales.json) y la gente y los puestos de los andenes. Las plazas y los parques ponen su gente en martiresGente.js.
//   node source/martires/comercio.mjs          y después  python3 source/martires/recetas.py
import {readFileSync,writeFileSync} from 'node:fs'
import {abrir,aTramo,que,celdaDe,azar} from './lugar.mjs'
const base=new URL('../../',import.meta.url).pathname
const C=new Set(readFileSync(base+'source/martires/celdas.txt','utf8').trim().split(/\s+/)),red=v=>Math.round(v*10)/10
// calle: [vías, caja x0,z0,x1,z1 en la que cuenta]
const calles={
 ricaurte:[['Carrera 28','Avenida Carrera 27','Carrera 29','Carrera 28A','Calle 11','Calle 10'],[-770,8270,-190,9000]],
 llantas:[['Calle 8','Carrera 23'],[-430,8940,150,9230]],
 calzado:[['Calle 9'],[-250,8880,380,9040]],
 dotacion:[['Avenida Carrera 24'],[-260,8300,-80,9240]],
 herrajes:[['Carrera 22','Transversal 22','Calle 12','Calle 15'],[-390,8010,380,8840]],
 hierbas:[['Calle 22A','Carrera 25','Calle 22B','Carrera 26'],[-120,7130,330,7440]],
 pescado:[['Carrera 24','Avenida Calle 22'],[-130,7040,330,7490]],
 cundinamarca:[['Calle 19B','Calle 19C','Calle 19A'],[-1180,7170,-690,7450]],
 isabel:[['Avenida Carrera 27','Calle 5C','Avenida Calle 3'],[-1660,9230,-100,9700]],
 feria:[['Avenida Calle 24'],[-2310,6190,-1610,6620]]
}
const ejes={},anchos={}
for(const k in calles){
 const [nombres,[x0,z0,x1,z1]]=calles[k];ejes[k]=[]
 for(const nombre of nombres){
  const l=[];for(const id of C)for(const v of abrir(id).vias)if(v.nombre===nombre&&!v.nivel){anchos[k]=Math.max(anchos[k]??0,v.w);for(let i=1;i<v.p.length;i++){const [a,b]=[v.p[i-1],v.p[i]],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(m[0]>x0&&m[0]<x1&&m[1]>z0&&m[1]<z1)l.push([a,b,v.w])}}
  const junto=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.6;let quedan=l
  while(quedan.length){const o=quedan.shift().slice(0,2);for(let s=true;s;){s=false;for(let i=0;i<quedan.length;i++){const [a,b]=quedan[i];if(junto(o.at(-1),a))o.push(b);else if(junto(o.at(-1),b))o.push(a);else if(junto(o[0],a))o.unshift(b);else if(junto(o[0],b))o.unshift(a);else continue;quedan.splice(i,1);s=true;break}}
   const r=[o[0]];for(let i=1;i<o.length-1;i++)if(aTramo(o[i],r.at(-1),o[i+1])>.08)r.push(o[i]);r.push(o.at(-1));if(r.reduce((s,p,i)=>i?s+Math.hypot(p[0]-r[i-1][0],p[1]-r[i-1][1]):0,0)>25)ejes[k].push(r.map(p=>p.map(red)))}
 }
}
const anchoEn=(p)=>{let m=9,w=3.6;for(const v of abrir(celdaDe(p))?.vias??[])for(let i=1;i<v.p.length;i++){const d=aTramo(p,v.p[i-1],v.p[i]);if(d<m){m=d;w=v.w}}return w}
const locales=JSON.parse(readFileSync(base+'source/martires/locales.json')).filter(([x,z])=>Object.values(ejes).some(l=>l.some(o=>o.some((p,i)=>i&&aTramo([x,z],o[i-1],p)<17)))),tipos=[...new Set(locales.map(l=>l[2]))].sort()
// ---------- Gente y puestos ----------
const arbol=([x,z],r)=>{const [i,j]=celdaDe([x,z]).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of abrir((i+a)+'_'+(j+b))?.arboles??[])if(Math.hypot(t[0]-x,t[1]-z)<r)return true;return false}
const libre=(p,m=.5)=>{const q=que(p,m);return C.has(celdaDe(p))&&!q.has('via')&&!q.has('edificio')&&!q.has('ciclorruta')&&!arbol(p,.7)}
const recorrer=(o,paso,f,desde=0)=>{let s=desde;for(let i=1,l=0;i<o.length;i++){const [a,b]=[o[i-1],o[i]],h=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/h,v=(b[1]-a[1])/h;while(s<l+h){f([a[0]+u*(s-l),a[1]+v*(s-l)],u,v,s);s+=paso}l+=h}}
const caminan=[],quietos=[],puestos=[],lejos=(l,p,r)=>l.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>r)
for(const k in ejes)for(const o of ejes[k])for(const g of [1,-1]){
 const lado=(p,u,v,s,d)=>[p[0]+u*s-v*g*d,p[1]+v*s+u*g*d]
 recorrer(o,46,(p,u,v)=>{const w=anchoEn(p);for(const d of [2.1,1.7,1.4,2.6]){const r=[0,4,8,12,16].map(t=>lado(p,u,v,t,w+d));if(r.every(q=>libre(q))&&lejos(caminan,r[0],14)){caminan.push([...r[0],...r[4]].map(red));break}}},g>0?6:27)
 recorrer(o,50,(p,u,v)=>{const w=anchoEn(p);for(const d of [2.4,1.9,1.5]){const a=lado(p,u,v,0,w+d),b=lado(p,u,v,.95,w+d);if(libre(a)&&libre(b)&&lejos(quietos,a,14)){quietos.push([...a,...b].map(red),[...b,...a].map(red));break}}},g>0?33:12)
 recorrer(o,130,(p,u,v)=>{const w=anchoEn(p);for(const d of [1.3,1.7]){const a=lado(p,u,v,0,w+d);if(libre(a,.4)&&lejos(puestos,a,34)){puestos.push(a.map(red));break}}},g>0?20:58)
}
// En la plaza de las hierbas ya atienden y compran otras dieciséis (martiresGente.js).
const TOPE=18,van={},cupo=(l,de)=>{const r=[];for(let i=0;i<l.length;i+=de){const c=celdaDe(l[i]);if((van[c]??0)+de<=(c==='0_29'?8:TOPE)){van[c]=(van[c]??0)+de;r.push(...l.slice(i,i+de))}}return r},cv=cupo(caminan,1),qv=cupo(quietos,2),J=JSON.stringify
writeFileSync(base+'dist/martiresComercioDatos.js',`// Lo escribe source/martires/comercio.mjs. Trazo de las calles y oficios: © colaboradores de OpenStreetMap (ODbL).
export const ejes=${J(ejes)}
export const oficiosMapa=${J(tipos)}
// Negocio del mapa: x, z y su oficio en la lista de arriba.
export const locales=${J(locales.map(([x,z,t])=>[x,z,tipos.indexOf(t)]))}
// Van y vuelven por el andén.
export const caminan=${J(cv)}
// Quieto en (x,z) mirando hacia (X,Z): parejas que conversan.
export const quietos=${J(qv)}
export const puestos=${J(puestos)}
`)
for(const k in ejes)console.log(k,ejes[k].length,'tramos',Math.round(ejes[k].reduce((s,o)=>s+o.reduce((t,p,i)=>i?t+Math.hypot(p[0]-o[i-1][0],p[1]-o[i-1][1]):0,0),0)),'m')
console.log(locales.length,'locales',cv.length,'caminan',qv.length,'quietos',puestos.length,'puestos')
// Celdas que tocan estas calles: su receta pasa a la que trae comercio (mt_…), con recetas.py.
const toca=new Set();for(const k in ejes)for(const o of ejes[k])recorrer(o,4,(p,u,v)=>{for(const d of [-13,0,13])toca.add(celdaDe([p[0]-v*d,p[1]+u*d]))})
writeFileSync(base+'source/martires/celdasComercio.json',J([...toca].filter(c=>C.has(c)).sort())+'\n')
