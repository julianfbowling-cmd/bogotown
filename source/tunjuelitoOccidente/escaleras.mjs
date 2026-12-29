// Escaleras de la ladera, de Candelaria La Nueva a Potosí: los pasos de OpenStreetMap (highway=steps, ODbL) dentro de las celdas de la zona. El ancho se
// ajusta a lo que dejan los predios y nada pisa la calzada. Escribe dist/tunjuelitoOccidenteEscalerasDatos.js.
//   node source/tunjuelitoOccidente/escaleras.mjs        después de predios.py
import {readFileSync,writeFileSync} from 'node:fs'
import {aJuego,leerCelda} from '../parques/comun.mjs'
const {hypot,min,max,round,floor,ceil,abs}=Math,r1=v=>round(v*10)/10
const osm=JSON.parse(readFileSync(new URL('escalerasOsm.json',import.meta.url))),zona=new Set(JSON.parse(readFileSync(new URL('celdas.json',import.meta.url))))
const celdaDe=(x,z)=>floor((x+128)/256)+'_'+floor((z+243)/256),cache=new Map()
const leer=id=>{if(!cache.has(id)){const d=leerCelda(id);if(d)for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);cache.set(id,d)}return cache.get(id)}
const cerca=(x,z)=>[-1,0,1].flatMap(a=>[-1,0,1].map(b=>leer((floor((x+128)/256)+a)+'_'+(floor((z+243)/256)+b)))).filter(Boolean)
const seg=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return hypot(x-a[0]-u*t,z-a[1]-v*t)}
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)s=!s}return s}
const aire=(x,z,D)=>{let m=9;for(const d of D)for(const v of d[0])for(let i=1;i<v[3].length;i++)m=min(m,seg(x,z,v[3][i-1],v[3][i])-v[0]/100-.35);for(const d of D)for(const p of d[1]){if(p[3].every(q=>q[0]<x-9)||p[3].every(q=>q[0]>x+9)||p[3].every(q=>q[1]<z-9)||p[3].every(q=>q[1]>z+9))continue;if(dentro(p[3],x,z))return -1;for(let i=0;i<p[3].length;i++)m=min(m,seg(x,z,p[3][i],p[3][(i+1)%p[3].length])-.1)}return m}
// Lo que cae en un predio de tunjuelitoOccidente.js es de él.
const {sitios}=await import('../../dist/tunjuelitoOccidenteDatos.js'),ajena=p=>sitios.some(s=>dentro(s.lindero,...p))
// Lo que casi no sube no lleva peldaños: ahí queda el sendero del mapa.
globalThis.fetch=async r=>new Response(readFileSync(new URL(String(r).split('?')[0],new URL('../../dist/',import.meta.url))))
const {altura,cargarPagina}=await import('../../dist/relieve.js'),sube=async q=>{let s=0;for(const p of q)await cargarPagina(...p);for(let i=1;i<q.length;i++)s+=abs(altura(...q[i])-altura(...q[i-1]));return s}
const ANCHO=1.7,salida={};let metros=0,fuera=0
for(const [id,g] of osm.vias){
 let l=g.map(p=>aJuego(...p));if(!zona.has(celdaDe(...l[l.length>>1]))||l.some(ajena))continue
 // El trazo del mapa no siempre va por la mitad del pasaje: se corre de lado, parejo, hasta donde la escalera queda más ancha.
 {const A=l[0],B=l.at(-1),H=hypot(B[0]-A[0],B[1]-A[1])||1,nx=-(B[1]-A[1])/H,nz=(B[0]-A[0])/H,m=[];for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],n=ceil(hypot(b[0]-a[0],b[1]-a[1])/3)||1;for(let j=0;j<=n;j++)m.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n])}
  const D=[...new Set(m.flatMap(p=>cerca(...p)))],nota=o=>m.reduce((s,[x,z])=>s+max(-.5,min(ANCHO,aire(x+nx*o,z+nz*o,D))),0)-abs(o)*m.length*.03;let mejor=[nota(0),0];for(let o=-3;o<=3;o+=.5){const v=nota(o);if(v>mejor[0]+.01)mejor=[v,o]}
  if(mejor[1])l=l.map(([x,z])=>[x+nx*mejor[1],z+nz*mejor[1]])}
 // Pedazos de 1,5 m; se juntan los seguidos que caben, con el ancho menor.
 let t=null;const cerrar=()=>{if(t?.fin)t.p.push(t.fin);if(t&&t.p.length>1){const L=t.p.slice(1).reduce((s,q,i)=>s+hypot(q[0]-t.p[i][0],q[1]-t.p[i][1]),0);if(L>2.5){metros+=L;const c=celdaDe(...t.p[t.p.length>>1]);if(zona.has(c))(salida[c]??=[]).push([r1(t.w),...t.p.flatMap(q=>q.map(r1))])}}t=null}
 for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],L=hypot(b[0]-a[0],b[1]-a[1]),n=ceil(L/1.5)||1,D=cerca(...a)
  for(let j=0;j<n;j++){const p=k=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],q=p(j),r=p(j+1),w=2*min(aire(...q,D),aire((q[0]+r[0])/2,(q[1]+r[1])/2,D),aire(...r,D),ANCHO)
   if(w<.9){cerrar();fuera+=L/n;continue}
   if(t&&(abs(t.w-w)>.7||celdaDe(...q)!==t.c))cerrar()
   if(!t)t={w,p:[q],c:celdaDe(...q)};t.w=min(t.w,w)
   if(j===n-1){t.p.push(r);t.fin=null}else t.fin=r}
 }
 cerrar()
}
for(const c in salida){const l=[];for(const t of salida[c]){const q=Array.from({length:(t.length-1)/2},(_,i)=>[t[1+2*i],t[2+2*i]]),L=q.slice(1).reduce((s,p,i)=>s+hypot(p[0]-q[i][0],p[1]-q[i][1]),0),h=await sube(q);if(h>.5&&h/L>.05)l.push(t);else metros-=L}if(l.length)salida[c]=l;else delete salida[c]}
writeFileSync(new URL('../../dist/tunjuelitoOccidenteEscalerasDatos.js',import.meta.url),'// Generado por source/tunjuelitoOccidente/escaleras.mjs. © colaboradores de OpenStreetMap (ODbL). Por celda: [ancho, x, z, x, z, ...].\nexport const escaleras='+JSON.stringify(salida)+'\n')
console.log(Object.keys(salida).length+' celdas',Object.values(salida).flat().length+' tramos',round(metros)+' m',round(fuera)+' m sin espacio')
