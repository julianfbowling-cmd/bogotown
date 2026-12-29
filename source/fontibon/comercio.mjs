// Calles comerciales de Fontibón y Modelia: escribe dist/fontibonCallesDatos.js con el trazo de las cuadras donde hay locales, los
// negocios que el mapa abierto ubica en cada una, y la gente, los puestos y los bolardos de sus andenes.
//   node source/fontibon/comercio.mjs
// negocios.json: [x,z,oficio,nombre] de OpenStreetMap (ODbL), sin cadenas ni nombres de personas. Locales: Predios de Catastro (CC BY 4.0).
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {abrir,aTramo,que,celdaDe,azar,dentro} from './lugar.mjs'
const base=new URL('../../',import.meta.url).pathname,{hypot,min,max,round,ceil,floor,sin,cos,sqrt}=Math
const negocios=JSON.parse(readFileSync(base+'source/fontibon/negocios.json'))
// [nombre en el mapa, x0, x1, z0, z1, distancia del eje a la fachada]
export const calles={cr100:['Carrera 100',-9100,-8380,4180,5300,10.5],cr99:['Carrera 99',-9000,-8650,4560,5460,10.5],cl19:['Calle 19',-9400,-8150,4600,5200,10.5],cl20:['Calle 20',-9000,-8300,4690,5100,10.5],cl18:['Calle 18',-9950,-8250,4540,5300,10.5],
 cr103:['Carrera 103A',-9260,-8800,4100,5210,10.5],cl17:['Avenida Calle 17',-9750,-8300,4840,5460,13],cr75:['Carrera 75',-6260,-5870,3950,4950,14],cr82:['Carrera 82',-7000,-6450,4280,5200,14]}
const CERCA=60,MINIMO=5,red=v=>round(v*10)/10,celdas=JSON.parse(readFileSync(base+'source/fontibon/celdas.json'))
const vias={},locales=negocios.map(q=>q.slice(0,2))
for(const id of celdas){
 const d=abrir(id);if(!d)continue
 for(const v of d.vias)if(!v.nivel)(vias[v.nombre]??=[]).push(v)
 const f=base+'source/casas/datos/'+id+'.json';if(!existsSync(f))continue
 const fichas=JSON.parse(readFileSync(f));for(const e of d.edificios)if(fichas[e.id]?.[4])locales.push([0,1].map(k=>e.p.reduce((s,p)=>s+p[k],0)/e.p.length))
}
const ejes={},anchos={}
for(const k in calles){
 const [nombre,x0,x1,z0,z1]=calles[k],l=[]
 for(const v of vias[nombre]??[])for(let i=1;i<v.p.length;i++){const [a,b]=[v.p[i-1],v.p[i]],n=max(1,ceil(hypot(b[0]-a[0],b[1]-a[1])/12)),q=t=>[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n];for(let j=0;j<n;j++){const m=q(j+.5);if(m[0]>x0&&m[0]<x1&&m[1]>z0&&m[1]<z1)l.push([q(j),q(j+1)])}}
 const suyos=locales.filter(p=>l.some(([a,b])=>aTramo(p,a,b)<19))
 const van=l.filter(([a,b])=>{const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;return suyos.filter(p=>hypot(p[0]-x,p[1]-z)<CERCA).length>=MINIMO})
 const junto=(p,q)=>hypot(p[0]-q[0],p[1]-q[1])<.6,lineas=[],quedan=van.slice()
 while(quedan.length){const o=quedan.shift().slice();for(let s=true;s;){s=false;for(let i=0;i<quedan.length;i++){const [a,b]=quedan[i];if(junto(o.at(-1),a))o.push(b);else if(junto(o.at(-1),b))o.push(a);else if(junto(o[0],a))o.unshift(b);else if(junto(o[0],b))o.unshift(a);else continue;quedan.splice(i,1);s=true;break}}lineas.push(o)}
 ejes[k]=lineas.filter(o=>o.length>3).map(o=>{const r=[o[0]];for(let i=1;i<o.length-1;i++)if(aTramo(o[i],r.at(-1),o[i+1])>.08)r.push(o[i]);r.push(o.at(-1));return r.map(p=>p.map(red))})
 anchos[k]=(vias[nombre]??[])[0]?.w??3.6
}
// Negocios del mapa abierto que dan a estas calles: [calle, x, z, oficio, nombre].
const reales=negocios.flatMap(([x,z,o,n])=>{let m=1e9,c;for(const k in ejes)for(const e of ejes[k])for(let i=1;i<e.length;i++){const h=aTramo([x,z],e[i-1],e[i]);if(h<m&&h<calles[k][5]+7){m=h;c=k}}return c?[[c,x,z,o,...(n?[n]:[])]]:[]})
// ---------- Andenes ----------
const arbol=([x,z],r)=>{const [i,j]=celdaDe([x,z]).split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of abrir((i+a)+'_'+(j+b))?.arboles??[])if(hypot(t[0]-x,t[1]-z)<r)return true;return false}
const libre=(p,m=.5)=>{const q=que(p,m);return !q.has('via')&&!q.has('edificio')&&!q.has('ciclorruta')&&!arbol(p,.7)}
const recorrer=(o,paso,f,desde=0)=>{let s=desde;for(let i=1,l=0;i<o.length;i++){const [a,b]=[o[i-1],o[i]],h=hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/h,v=(b[1]-a[1])/h;while(s<l+h){f([a[0]+u*(s-l),a[1]+v*(s-l)],u,v,s);s+=paso}l+=h}}
const caminan=[],quietos=[],puestos=[],bolardos=[],toldos=[],lejos=(l,p,r)=>l.every(q=>hypot(q[0]-p[0],q[1]-p[1])>r)
// Parasoles de ropa, medias y cacharros: donde se ven, a las puertas de la plaza de mercado (Calle 19) y en la Carrera 100.
for(const k of ['cl19','cr100'])for(const o of ejes[k])for(const g of [1,-1]){const w=anchos[k];recorrer(o,k==='cl19'?4.6:7.5,(p,u,v,s)=>{
 if(k==='cl19'&&(p[0]<-9130||p[0]>-8760)||k==='cr100'&&(p[1]<4640||p[1]>4960)||azar(p[0],g+5)<.3)return
 for(const d of [1.15,1.35]){const q=[p[0]-v*g*(w+d),p[1]+u*g*(w+d)],R=[[-1.1,-.5],[1.1,-.5],[1.1,.65],[-1.1,.65]].map(([a,b])=>[q[0]+u*a-v*g*b,q[1]+v*a+u*g*b]);if(R.every(e=>libre(e,.25))&&lejos(toldos,q,3.4)){toldos.push([...q.map(red),round(Math.atan2(v*g,u*g)*1000)/1000,floor(azar(q[0],3)*6)]);break}}},g>0?2:4)}
for(const k in ejes)for(const o of ejes[k])for(const g of [1,-1]){
 const lado=(p,u,v,s,d)=>[p[0]+u*s-v*g*d,p[1]+v*s+u*g*d],w=anchos[k],lleno=/cl19|cr100|cl20/.test(k),aparte=q=>lejos(toldos,q,1.5)
 recorrer(o,lleno?26:44,(p,u,v,s)=>{for(const d of [2.6,2.1,1.7,1.4,3.2]){const r=[0,4,8,12,16].map(t=>lado(p,u,v,t,w+d));if(r.every(q=>libre(q)&&aparte(q))&&lejos(caminan,r[0],9)){caminan.push([...r[0],...r[4]].map(red));break}}},g>0?6:27)
 recorrer(o,lleno?34:52,(p,u,v,s)=>{for(const d of [2.4,1.9,1.5]){const a=lado(p,u,v,0,w+d),b=lado(p,u,v,.95,w+d);if(libre(a)&&libre(b)&&aparte(a)&&aparte(b)&&lejos(quietos,a,14)){quietos.push([...a,...b].map(red),[...b,...a].map(red));break}}},g>0?33:12)
 recorrer(o,70,(p,u,v,s)=>{for(const d of [1.3,1.7]){const a=lado(p,u,v,0,w+d);if(libre(a,.4)&&lejos(toldos,a,3)&&lejos(puestos,a,30)){puestos.push(a.map(red));break}}},g>0?20:55)
 if(k==='cr75'||k==='cr99')recorrer(o,5.2,(p,u,v,s)=>{const a=lado(p,u,v,0,w+.62);if(libre(a,.3)&&libre(lado(p,u,v,0,w+2),.3)&&lejos(bolardos,a,2)&&azar(a[0],3)<.7)bolardos.push(a.map(red))},3)
}
// Puestos de fruta y verdura alrededor de la plaza de mercado, a metro y medio del muro.
const mercado=[],nave=[[-9011.3,4740.5],[-9033.6,4790.6],[-9006.3,4802.7],[-8984.1,4752.6]]
nave.forEach((a,i)=>{const b=nave[(i+1)%4],l=hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/l,v=(b[1]-a[1])/l;for(let s=2.2;s<l-1.5;s+=3.1){if(azar(s+i,7)<.16)continue
 for(const d of i===1?[2.2,5.4]:[1.7])for(const n of [[-v,u],[v,-u]]){const q=[a[0]+u*s+n[0]*d,a[1]+v*s+n[1]*d];if(dentro(q,nave))continue;const g=Math.atan2(v,u),R=[[-1.05,-.5],[1.05,-.5],[1.05,.5],[-1.05,.5]].map(([x,z])=>[q[0]+u*x-v*z,q[1]+v*x+u*z]);if(R.every(e=>libre(e,.15))&&lejos(mercado,q,2.6)&&lejos(toldos,q,3))mercado.push([...q.map(red),round((-u*n[1]+v*n[0]>0?g:g+Math.PI)*1000)/1000,floor(azar(q[1],3)*6)])}}})
// ---------- Plaza, mercado y parques ----------
const sitios=[[-8888,5053,42,9,8],[-6260,4180,48,5,4],[-9526,5330,55,5,4],[-8965,4040,38,4,3],[-8335,4925,26,3,3],[-5985,4790,52,4,3],[-6568,5027,45,4,3]],verde=p=>libre(p,.6)&&!que(p,.4).has('anden'),pasean=[],charlan=[]
for(const [x,z,R,n,m] of sitios){let a=0,b=0;for(let i=0;i<900&&(a<n||b<m);i++){
 const t=azar(x+i*.37,1)*6.283,r=R*sqrt(azar(z+i*.71,2)),p=[x+r*cos(t),z+r*sin(t)],g=azar(i+x,5)*6.283
 if(a<n){const q=[0,.25,.5,.75,1].map(k=>[p[0]+k*14*cos(g),p[1]+k*14*sin(g)]);if(q.every(verde)&&lejos(pasean,p,7)&&lejos(charlan,p,3)){pasean.push([...q[0],...q[4]].map(red));a++;continue}}
 if(b<m){const q=[p[0]+.95*cos(g),p[1]+.95*sin(g)];if(verde(p)&&verde(q)&&lejos(charlan,p,7)&&lejos(pasean,p,3)){charlan.push([...p,...q].map(red),[...q,...p].map(red));b++}}}
 if(a<n||b<m)console.log('sitio con poco campo',x,z,a+'/'+n,b+'/'+m)}
// Tope por celda.
const TOPE=26,van={},cupo=(l,de)=>{const r=[];for(let i=0;i<l.length;i+=de){const c=celdaDe(l[i]);if((van[c]??0)+de<=TOPE){van[c]=(van[c]??0)+de;r.push(...l.slice(i,i+de))}}return r}
const O={pasean:cupo(pasean,1),charlan:cupo(charlan,2),caminan:cupo(caminan,1),quietos:cupo(quietos,2),puestos,bolardos,toldos},J=JSON.stringify
const C=new Set();for(const k in ejes)for(const o of ejes[k])recorrer(o,4,(p,u,v)=>{for(const d of [-13,0,13])C.add(celdaDe([p[0]-v*d,p[1]+u*d]))})
writeFileSync(base+'dist/fontibonCallesDatos.js',`// Lo escribe source/fontibon/comercio.mjs. Trazo de las calles y negocios: © colaboradores de OpenStreetMap (ODbL).
export const ejes=${J(ejes)}
// Negocios del mapa abierto: [calle, x, z, oficio, nombre].
export const reales=${J(reales)}
export const celdasCalles=${J([...C].filter(c=>celdas.includes(c)).sort().join(' '))}.split(' ')
// Van y vienen; quieto en (x,z) mirando hacia (X,Z).
export const caminan=${J(O.caminan)}
export const quietos=${J(O.quietos)}
export const pasean=${J(O.pasean)}
export const charlan=${J(O.charlan)}
export const puestos=${J(puestos)}
export const bolardos=${J(bolardos)}
// Parasoles con mesa o perchero, y puestos de la plaza de mercado: [x, z, giro, color].
export const toldos=${J(toldos)}
export const mercado=${J(mercado)}
`)
for(const k in ejes)console.log(k,ejes[k].length,'tramos',round(ejes[k].reduce((s,o)=>s+o.reduce((t,p,i)=>i?t+hypot(p[0]-o[i-1][0],p[1]-o[i-1][1]):0,0),0)),'m',reales.filter(r=>r[0]===k).length,'reales')
console.log(mercado.length,'puestos de mercado');console.log(Object.entries(O).map(([k,l])=>k+' '+l.length).join(', '),'celdas',C.size,[...C].filter(c=>!celdas.includes(c)))
