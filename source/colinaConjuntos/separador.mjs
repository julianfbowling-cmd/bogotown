// Separador de la Calle 129 entre sus dos calzadas -> datos de dist/colinaSeparador.js.   node source/colinaConjuntos/separador.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {abrir,aTramo} from './lugar.mjs'
const base=new URL('../../',import.meta.url).pathname,C=JSON.parse(readFileSync(base+'source/colinaConjuntos/celdas.json')),S=[],otras=[]
for(const id of C)for(const v of abrir(id)?.vias??[])for(let i=1;i<v.p.length;i++){const s={a:v.p[i-1],b:v.p[i],w:v.w};if(v.nombre==='Calle 129')S.push(s);else if(!v.nivel)otras.push(s)}
// Cada metro y medio de una calzada busca la paralela del lado izquierdo; el punto medio es separador si ninguna otra vía lo cruza.
const P=[],anchos=[]
for(const {a,b} of S){const l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/l,v=(b[1]-a[1])/l;if(u<0)continue
 for(let s=.75;s<l;s+=1.5){const x=a[0]+u*s,z=a[1]+v*s;let m=null
  for(const q of S){const L=Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1]),c=((q.b[0]-q.a[0])*u+(q.b[1]-q.a[1])*v)/L;if(Math.abs(c)<.97)continue;const t=((x-q.a[0])*(q.b[0]-q.a[0])+(z-q.a[1])*(q.b[1]-q.a[1]))/L/L;if(t<-.01||t>1.01)continue
   const X=q.a[0]+(q.b[0]-q.a[0])*t,Z=q.a[1]+(q.b[1]-q.a[1])*t,d=Math.hypot(X-x,Z-z);if(d>6.6&&d<16&&(!m||d<m.d))m={d,X,Z}}
  if(!m)continue;const p=[(x+m.X)/2,(z+m.Z)/2];anchos.push(m.d);if(otras.some(o=>aTramo(p,o.a,o.b)<o.w+2.4))continue
  P.push({p,k:p[0]*u+p[1]*v,ancho:Math.max(.35,m.d-7.35)})}}
P.sort((a,b)=>a.p[0]-b.p[0]);const l=[];for(const q of P){const o=l.at(-1);if(o&&Math.hypot(q.p[0]-o.at(-1).p[0],q.p[1]-o.at(-1).p[1])<1)continue;if(o&&Math.hypot(q.p[0]-o.at(-1).p[0],q.p[1]-o.at(-1).p[1])<3.2)o.push(q);else l.push([q])}
const r=v=>Math.round(v*10)/10,salen=l.filter(o=>o.length>5).map(o=>{const n=[];for(let i=0;i<o.length;i+=6)n.push(o[i]);if(n.at(-1)!==o.at(-1))n.push(o.at(-1));return [r(o.map(q=>q.ancho).sort((a,b)=>a-b)[o.length>>1]),...n.flatMap(q=>q.p.map(r))]})
const f=base+'dist/colinaSeparador.js',s=readFileSync(f,'utf8');writeFileSync(f,s.replace(/export const tramos=.*/,'export const tramos='+JSON.stringify(salen)))
console.log(salen.length,'tramos',Math.round(P.length*1.5),'m; entre ejes',Math.min(...anchos).toFixed(1),Math.max(...anchos).toFixed(1))
