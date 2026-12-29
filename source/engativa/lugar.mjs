// Lo que ya hay en la ciudad alrededor de un punto: calzadas, andenes, ciclorrutas, senderos y edificios.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const D=new URL('../../dist/ciudad/',import.meta.url).pathname
export const celdaDe=([x,z])=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256)
export const dentro=(p,r)=>{let d=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>p[1])!==(e>p[1])&&p[0]<(c-a)*(p[1]-b)/(e-b)+a)d=!d}return d}
export const aTramo=(p,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],l=u*u+v*v,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*v)/l)):0;return Math.hypot(p[0]-a[0]-t*u,p[1]-a[1]-t*v)}
export const area=r=>r.reduce((s,[a,b],i)=>{const [c,d]=r[(i+1)%r.length];return s+a*d-c*b},0)/2
export const medio=r=>[0,1].map(k=>r.reduce((s,p)=>s+p[k],0)/r.length)
const memoria=new Map()
export function abrir(id){
 if(!memoria.has(id)){
  const f=['urbana/','','norte/'].map(k=>D+k+id+'.bin').find(existsSync);let d=null
  if(f){d=JSON.parse(gunzipSync(readFileSync(f)));const m=p=>p.map(([x,z])=>[x/10,z/10]);d={arboles:(d[3]??[]).map(([x,z,...r])=>[x/10,z/10,...r]),vias:d[0].map(v=>({w:v[0]/100,clase:v[1],nombre:v[2],p:m(v[3]),nivel:v[6]??0})),edificios:d[1].map(e=>({id:e[0],pisos:e[1],p:m(e[3])})),zonas:d[2].map(z=>({t:z[0],p:m(z[1])})),andenes:(d[4]??[]).map(m)}}
  memoria.set(id,d)
 }
 return memoria.get(id)
}
// Predios que un módulo reemplaza: no cuentan como edificio.
export const ignora=new Set()
const obstaculos=new Map()
function piezas(id){
 if(obstaculos.has(id))return obstaculos.get(id)
 const d=abrir(id),r=[],caja=(p,g)=>[Math.min(...p.map(q=>q[0]))-g,Math.min(...p.map(q=>q[1]))-g,Math.max(...p.map(q=>q[0]))+g,Math.max(...p.map(q=>q[1]))+g]
 if(d){
  for(const v of d.vias)if(Math.abs(v.nivel)<1)for(let i=1;i<v.p.length;i++)r.push({que:'via',nombre:v.nombre,a:v.p[i-1],b:v.p[i],w:v.w+.15,caja:caja([v.p[i-1],v.p[i]],v.w+.15)})
  for(const p of d.andenes)for(let i=1;i<p.length;i++){const [a,b]=[p[i-1],p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)continue;const n=[-(b[1]-a[1])/l*2.5,(b[0]-a[0])/l*2.5],q=[a,b,[b[0]+n[0],b[1]+n[1]],[a[0]+n[0],a[1]+n[1]]];r.push({que:'anden',q,caja:caja(q,0)})}
  for(const z of d.zonas)if(z.t===7||z.t===8)for(let i=1;i<z.p.length;i++)r.push({que:z.t===7?'ciclorruta':'peatonal',a:z.p[i-1],b:z.p[i],w:z.t===7?1.3:2.6,caja:caja([z.p[i-1],z.p[i]],2.6)})
  for(const e of d.edificios)if(!ignora.has(e.id))r.push({que:'edificio',id:e.id,q:e.p,caja:caja(e.p,0)})
 }
 obstaculos.set(id,r);return r
}
// Qué hay en el punto; `margen` agranda edificios y vías.
export function que(p,margen=0){
 const [i,j]=celdaDe(p).split('_').map(Number),r=new Set()
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const o of piezas((i+a)+'_'+(j+b))){
  const c=o.caja;if(p[0]<c[0]-margen||p[1]<c[1]-margen||p[0]>c[2]+margen||p[1]>c[3]+margen)continue
  if(o.q?dentro(p,o.q)||margen&&o.que==='edificio'&&o.q.some((v,k)=>aTramo(p,v,o.q[(k+1)%o.q.length])<margen):aTramo(p,o.a,o.b)<o.w+margen)r.add(o.que)
 }
 return r
}
// Distancia a la calzada con nombre más cercana.
export function aCalle(p,radio=60){
 const [i,j]=celdaDe(p).split('_').map(Number);let m=radio
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const v of abrir((i+a)+'_'+(j+b))?.vias??[])if(v.nombre&&v.nombre!=='Vía de servicio')for(let k=1;k<v.p.length;k++)m=Math.min(m,aTramo(p,v.p[k-1],v.p[k])-v.w)
 return m
}
// Anillo cerrado metido `d` metros. Sin el último punto repetido.
export function meter(r,d){
 const s=Math.sign(area(r)),n=r.length,u=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l]}
 return r.map((q,i)=>{const a=u(r[(i+n-1)%n],q),b=u(q,r[(i+1)%n]),x=-(a[1]+b[1]),z=a[0]+b[0],k=2/Math.max(.6,x*x+z*z)*d*s;return [q[0]+x*k,q[1]+z*k]})
}
export const azar=(x,k=0)=>{const s=Math.sin(x*12.9898+k*37.719)*43758.5453;return s-Math.floor(s)}
