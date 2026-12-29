// node source/prueba_parqueTunal.mjs
// Parque El Tunal: cada sitio se dibuja en los tres niveles, choca, se apoya en el suelo y no pisa la calzada.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
const D=new URL('../dist/',import.meta.url),leer=f=>readFile(new URL(f,D))
globalThis.fetch=async p=>new Response(await leer(String(p).split('?')[0].replace(/^\.\//,'')))
const M=await import(process.env.MODULO??'../dist/parqueTunal.js'),{altura}=await import('../dist/relieve.js'),sedes=(await readFile(new URL('sedes.js',D),'utf8')).split('\n').find(l=>l.includes('./parqueTunal.js'))
const celdas={}
for(const id of M.celdasParqueTunal){
 await M.prepararCelda(id);const [i,j]=id.split('_').map(Number)
 for(const [a,c] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){
  const q=(i+a)+'_'+(j+c);if(celdas[q])continue
  const d=JSON.parse(gunzipSync(await leer(`ciudad/urbana/${q}.bin`)))
  for(const r of [...d[0].map(v=>v[3]),...d[1].map(e=>e[3]),...d[2].map(z=>z[1])])for(const p of r){p[0]/=10;p[1]/=10}
  for(const p of d[3]){p[0]/=10;p[1]/=10}
  celdas[q]=d
 }
 assert(sedes.match(/'([^']+)'/)[1].split(' ').includes(id),'sedes.js no carga el parque en '+id)
}
// La vía de servicio del parque es del parque: la cruzan sus senderos.
const vias=Object.values(celdas).flatMap(d=>d[0]).filter(v=>!v[6]&&v[2]!=='Vía de servicio')
const aCalzada=([x,z])=>{let m=1e9;for(const [w,,,r] of vias)for(let i=1;i<r.length;i++){const [a,b]=r[i-1],u=r[i][0]-a,v=r[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));m=Math.min(m,Math.hypot(x-a-t*u,z-b-t*v)-w/100)}return m}
const predios=new Set(Object.values(celdas).flatMap(d=>d[1].map(e=>e[0])))
for(const p of M.sitios.flatMap(s=>s.predios)){assert(predios.has(p),'no existe el predio '+p);assert(M.sustituye(p)&&M.huellasCentro(p).length===0)}
const muros=[];for(const id of M.celdasParqueTunal)M.murosInstitucionales(id,(...r)=>{assert(r.slice(0,5).every(Number.isFinite));muros.push(r)})
const choca=([x0,z0],m=0)=>muros.some(([x,z,w,l,g])=>{const c=Math.cos(g),s=Math.sin(g),a=x0-x,b=z0-z;return Math.abs(a*c+b*s)<w/2+m&&Math.abs(b*c-a*s)<l/2+m})
for(const [x,z,w,l,g] of muros)for(const i of [-1,0,1])for(const j of [-1,0,1]){const q=[x+i*w/2*Math.cos(g)-j*l/2*Math.sin(g),z+i*w/2*Math.sin(g)+j*l/2*Math.cos(g)];assert(aCalzada(q)>.3,`choque sobre la calzada en ${q.map(v=>v.toFixed(0))}`)}
for(const s of M.sitios){
 for(const [n,[a,b,c,d]] of Object.entries(s.cuerpos))assert(choca(s.m.p((a+b)/2,(c+d)/2)),`${s.nombre}: ${n} no choca`)
 // El paso de cada portería queda libre para una persona.
 if(s.paso)for(let v=s.paso[1];v>=s.paso[2];v-=.25)assert(!choca(s.m.p(s.paso[0],v),.35),`${s.nombre}: el paso está tapado`)
}
// Nadie queda parado en un sendero contra un estorbo: los del paseo van libres.
const {caminos}=await import('../dist/parqueTunalDatos.js')
for(const [,w,l] of caminos)if(w>7)for(let i=1;i<l.length;i++)for(let t=0;t<1;t+=.1){const q=[l[i-1][0]+(l[i][0]-l[i-1][0])*t,l[i-1][1]+(l[i][1]-l[i-1][1])*t];assert(!choca(q,1.5),'estorbo en el paseo, '+q.map(v=>v.toFixed(0)))}
for(const id of M.celdasParqueTunal)for(const [x,z,h] of celdas[id][3])for(const s of M.sitios)for(const [a,b,c,d] of Object.values(s.cuerpos)){const [u,v]=s.m.local([x,z]);assert(!(u>a-.3&&u<b+.3&&v>c-.3&&v<d+.3),`${s.nombre}: árbol adentro`)}
// Lo que choca llega hasta donde se ve: por cada cuerpo, el tramo dibujado a la altura de una persona.
const visto=new Map(M.sitios.flatMap(s=>Object.values(s.cuerpos).map(c=>[c,[1e9,-1e9,1e9,-1e9]])))
const cuenta={}
for(const id of M.celdasParqueTunal)for(const n of [0,1,2]){
 let tri=0,turno=0,maximo=0;const sitios=new Map(M.sitios.filter(s=>s.celda===id).map(s=>[s,[1e9,-1e9]]))
 const v=(m,[x,y,z])=>{
  assert([x,y,z].every(Number.isFinite),m)
  assert(y>-9&&y<30,`${m} a ${y.toFixed(1)} m en ${x.toFixed(0)},${z.toFixed(0)}`)
  if(y<4&&y>-.3)assert(aCalzada([x,z])>-.35,`${m} sobre la calzada en ${x.toFixed(1)},${z.toFixed(1)}`)
  if(n===2&&y<4)for(const [s] of sitios){const [u,w]=s.m.local([x,z]);for(const c of Object.values(s.cuerpos))if(u>c[0]-1.2&&u<c[1]+1.2&&w>c[2]-1.2&&w<c[3]+1.2){const q=visto.get(c);q[0]=Math.min(q[0],u);q[1]=Math.max(q[1],u);q[2]=Math.min(q[2],w);q[3]=Math.max(q[3],w)}}
  for(const [s,r] of sitios){const q=s.m.local([x,z]);if(Object.values(s.cuerpos).some(([a,b,c,d])=>q[0]>a-1&&q[0]<b+1&&q[1]>c-1&&q[1]<d+1)){r[0]=Math.min(r[0],y);r[1]=Math.max(r[1],y)}}
 }
 const b={face(m,p,c,uv){tri+=p.length-2;turno++;for(const q of p)v(m,q);if(uv)assert.equal(uv.length,p.length*2)
   const [A,B,C]=p.map(q=>new T.Vector3(...q)),N=B.clone().sub(A).cross(C.clone().sub(A)),L=N.length();assert(L>1e-7||p.length===4,`cara sin área ${m}`)
   if(['pavers','road','grass','cement'].includes(m)&&Math.max(...p.map(q=>q[1]))<.4&&Math.min(...p.map(q=>q[1]))>.15&&Math.abs(N.y)>.7*L)assert(N.y>0,m+' boca abajo en '+A.toArray().map(q=>q.toFixed(1)))},
  box(m,c,x,y,z,w,h,l,a=0){tri+=12;turno++;for(const i of [-.5,.5])for(const j of [-.5,.5])v(m,[x+i*w*Math.cos(a)-j*l*Math.sin(a),y,z+i*w*Math.sin(a)+j*l*Math.cos(a)])},rod(m,c,p,q,r,s=r,N=7){tri+=2*N;turno++;v(m,p);v(m,q)}}
 for(const _ of M.dibujar(b,{id},n,[[],[],[],[]],altura,T,{estanque:true})){maximo=Math.max(maximo,turno);turno=0}
 maximo=Math.max(maximo,turno);assert(maximo<900,`${id}: turno de ${maximo} piezas`)
 for(const [s,[a,c]] of sitios){assert(c-a>.4,`${s.nombre} no se dibuja en el nivel ${n}`);assert(a<.3,`${s.nombre} flota ${a.toFixed(2)} m`)}
 ;(cuenta[id]??=[])[n]=tri
}
for(const s of M.sitios)for(const [k,c] of Object.entries(s.cuerpos)){const q=visto.get(c);assert(q[0]<c[0]+1&&q[1]>c[1]-1&&q[2]<c[2]+1&&q[3]>c[3]-1,`${s.nombre}: ${k} choca donde no se ve`)}
for(const [id,c] of Object.entries(cuenta))assert(c[2]<26000&&c[0]<4000,`${id} pesa ${c}`)
console.log('Parque El Tunal ·',M.sitios.length,'sitios ·',muros.length,'choques · triángulos',JSON.stringify(cuenta))
