// node source/prueba_kennedyOccidente.mjs [ruta de otro kennedyOccidente.js]
// Occidente de Kennedy: cada sitio se dibuja en los tres niveles, sobre el suelo y sin caras rotas; choca donde se ve;
// nada invade la calzada; las celdas son de sedes.js y el peso queda acotado.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
const D=new URL('../dist/',import.meta.url),leer=f=>readFile(new URL(f,D))
globalThis.fetch=async p=>new Response(await leer(String(p).split('?')[0].replace(/^\.\//,'')))
const M=await import(process.argv[2]??'../dist/kennedyOccidente.js'),P=await import(new URL('kennedyOccidenteParques.js',new URL(process.argv[2]??'../dist/kennedyOccidente.js',import.meta.url))),{altura,cargarPagina}=await import('../dist/relieve.js')
const sedes=String(await leer('sedes.js')),lista=/enCeldas\('([^']+)'\),\(\)=>import\('\.\/kennedyOccidente\.js'\)/.exec(sedes)?.[1].split(' ')
assert.deepEqual([...M.celdasKennedyOccidente].sort(),[...lista??[]].sort(),'las celdas de sedes.js no son las del módulo')
const celdas={}
for(const id of lista){
 await M.prepararCelda(id);const [i,j]=id.split('_').map(Number);await Promise.all([-1,0,1].flatMap(a=>[-1,0,1].map(b=>cargarPagina(i*256+a*150,j*256-115+b*150))))
 for(const [a,c] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){
  const q=(i+a)+'_'+(j+c);if(celdas[q])continue
  const d=JSON.parse(gunzipSync(await leer(`ciudad/urbana/${q}.bin`)))
  for(const r of [...d[0].map(v=>v[3]),...d[1].map(e=>e[3]),...d[2].map(z=>z[1])])for(const p of r){p[0]/=10;p[1]/=10}
  for(const p of d[3]){p[0]/=10;p[1]/=10}
  celdas[q]=d
 }
}
const vias=Object.values(celdas).flatMap(d=>d[0]).filter(v=>!v[6]).map(v=>{const X=v[3].map(p=>p[0]),Z=v[3].map(p=>p[1]),w=v[0]/100;return {w,r:v[3],x0:Math.min(...X)-w-1,x1:Math.max(...X)+w+1,z0:Math.min(...Z)-w-1,z1:Math.max(...Z)+w+1}})
const aCalzada=(x,z)=>{let m=1;for(const v of vias){if(x<v.x0||x>v.x1||z<v.z0||z>v.z1)continue;for(let i=1;i<v.r.length;i++){const [a,b]=v.r[i-1],u=v.r[i][0]-a,q=v.r[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*q)/(u*u+q*q||1)));m=Math.min(m,Math.hypot(x-a-t*u,z-b-t*q)-v.w)}}return m}
const predios=new Set(Object.values(celdas).flatMap(d=>d[1].map(e=>e[0])))
for(const p of M.sitios.flatMap(s=>s.predios)){assert(predios.has(p),'no existe el predio '+p);assert(M.sustituye(p)&&M.huellasCentro(p).length===0)}
const muros=[]
for(const id of lista)M.murosInstitucionales(id,(...r)=>{assert(r.slice(0,5).every(Number.isFinite));muros.push(r)})
for(const [x,z,w,l,g] of muros)for(const i of [-1,0,1])for(const j of [-1,0,1]){const X=x+i*w/2*Math.cos(g)-j*l/2*Math.sin(g),Z=z+i*w/2*Math.sin(g)+j*l/2*Math.cos(g);assert(aCalzada(X,Z)>.25,`choque sobre la calzada en ${X.toFixed(1)},${Z.toFixed(1)}`)}
const rejilla=new Map(),clave=(x,z)=>Math.floor(x/16)+','+Math.floor(z/16)
for(const m of muros){const R=Math.hypot(m[2],m[3])/2+1;for(let a=Math.floor((m[0]-R)/16);a<=Math.floor((m[0]+R)/16);a++)for(let b=Math.floor((m[1]-R)/16);b<=Math.floor((m[1]+R)/16);b++){const k=a+','+b;if(!rejilla.has(k))rejilla.set(k,[]);rejilla.get(k).push(m)}}
const choca=(X,Z,m=.7)=>(rejilla.get(clave(X,Z))??[]).some(([x,z,w,l,g])=>{const c=Math.cos(g),s=Math.sin(g),a=X-x,b=Z-z;return Math.abs(a*c+b*s)<w/2+m&&Math.abs(b*c-a*s)<l/2+m})
const cuenta={};let sinChoque=0,peor=null
for(const id of lista)for(const n of [0,1,2]){
 const d=structuredClone(celdas[id]);M.arboladoOnce(id,d)
 let tri=0,antes=0,turno=0,bajo=9
 const v=(m,[x,y,z])=>{
  assert([x,y,z].every(Number.isFinite),m);assert(y>-9&&y<40,`${m} a ${y.toFixed(1)} m en ${x.toFixed(0)},${z.toFixed(0)}`);bajo=Math.min(bajo,y)
  if(y<4.4&&y>-.3)assert(aCalzada(x,z)>-.05,`${m} sobre la calzada en ${x.toFixed(1)},${z.toFixed(1)}`)
 }
 const b={
  face(m,p,c,uv){
   tri+=p.length-2;assert(p.length===3||p.length===4,'cara de '+p.length);for(const q of p)v(m,q);if(uv)assert.equal(uv.length,p.length*2)
   const [A,B,C]=p.map(q=>new T.Vector3(...q)),N=B.clone().sub(A).cross(C.clone().sub(A)),L=N.length();assert(L>1e-7,`cara sin área ${m} ${JSON.stringify(p)}`)
   if(['pavers','paving','grass','cement','road'].includes(m)&&Math.abs(N.y)>.7*L)assert(N.y>0,m+' boca abajo en '+p[0])
   // Todo muro a la altura del cuerpo choca.
   if(n===2&&L>3&&Math.abs(N.y)<.1*L&&m!=='warm'){const y=p.map(q=>q[1]);if(Math.min(...y)<.7&&Math.max(...y)>1.6){const x=p.reduce((s,q)=>s+q[0],0)/p.length,z=p.reduce((s,q)=>s+q[2],0)/p.length;if(!choca(x,z)){sinChoque++;if(process.env.VER)console.log(id,m,c,x.toFixed(1),z.toFixed(1));peor??=[id,m,x.toFixed(1),z.toFixed(1)]}}}
  },
  box(m,c,x,y,z){tri+=12;v(m,[x,y,z])},rod(m,c,p,q,r,s=r,N=7){tri+=2*N;v(m,p);v(m,q)}
 }
 for(const _ of M.dibujar(b,{id},n,d,altura,T,{})){turno=Math.max(turno,tri-antes);antes=tri}
 cuenta[id]??=[];cuenta[id][n]=tri;assert(turno<5000,`turno de ${turno} en ${id} nivel ${n}`);assert(tri<[2600,9000,21000][n],`${id} nivel ${n}: ${tri} triángulos`)
 if(n)assert(tri>=cuenta[id][n-1],'menos detalle de cerca en '+id)
}
for(const s of M.sitios)assert(cuenta[s.celda].every(q=>q>20),s.nombre+' no se dibuja en todos los niveles: '+cuenta[s.celda])
assert.equal(sinChoque,0,`${sinChoque} muros se ven y no chocan, el primero ${peor}`)
// La gente de Las Flores: en el andén, y nadie metido en una mesa ni en un muro.
const {genteFlores}=await import('../dist/kennedyOccidenteGente.js');assert(genteFlores.length>30)
for(const g of genteFlores){assert(aCalzada(g.x,g.z)>.45,`persona en la calzada ${g.x.toFixed(1)},${g.z.toFixed(1)}`);assert(!choca(g.x,g.z,.18),`persona dentro de algo ${g.x.toFixed(1)},${g.z.toFixed(1)}`)}
// Los árboles que salían por un techo ya no están, y los demás siguen.
const H=await import(new URL('kennedyOccidenteHumedales.js',new URL(process.argv[2]??'../dist/kennedyOccidente.js',import.meta.url))),{espejos}=await import('../dist/kennedyOccidenteAgua.js')
let quitados=0,nuevos=0;const agua=espejos.map(()=>0),sup=r=>Math.abs(r.reduce((s,[x,z],i)=>{const [u,v]=r[(i+1)%r.length];return s+x*v-u*z},0))/2
for(const id of lista){
 const d=structuredClone(celdas[id]),antes=new Set(d[3].map(t=>t[0]+','+t[1]));M.arboladoOnce(id,d);const queda=new Set(d[3].map(t=>t[0]+','+t[1]))
 quitados+=[...antes].filter(t=>!queda.has(t)).length
 for(const [x,z] of d[3]){
  assert(!H.enAgua(x,z),`árbol dentro del agua en ${x},${z}`)
  if(antes.has(x+','+z))continue
  nuevos++;assert(aCalzada(x,z)>.99,`árbol nuevo en la calzada ${x},${z}`);assert(!d[1].some(e=>H.dentro(e[3],x,z)),`árbol nuevo en un edificio ${x},${z}`)
 }
 // Del agua vieja del mapa no queda nada junto a los humedales.
 for(const [t,r,malla] of d[2])if(t===3&&malla!=='humedal')assert(id!=='-31_41'&&!r.some(([x,z])=>H.aOrilla(x,z)<45),'agua vieja del mapa en '+id)
 for(const [t,r,malla] of d[2])if(t===3&&malla==='humedal'){const [x,z]=r.reduce((s,q)=>[s[0]+q[0]/r.length,s[1]+q[1]/r.length],[0,0]);let k=0,m=1e9;espejos.forEach((e,i)=>{const h=Math.min(...e.p.map(q=>Math.hypot(q[0]-x,q[1]-z)));if(h<m){m=h;k=i}});agua[k]+=sup(r)}
 // Cada espejo es plano de lado a lado, también al pasar de una celda a otra.
 for(const _ of H.dibujar({face(m,p){if(m!=='estanque')return;for(const [x,y,z] of p)assert(espejos.some(e=>Math.abs(y+altura(x,z)-e.nivel-H.LAMINA)<.002),`agua inclinada en ${x.toFixed(0)},${z.toFixed(0)}`)},rod(){}},{id},2,d,altura,T,{estanque:1})){}
}
assert(lista.includes('-31_41'),'falta la celda del oriente de La Vaca')
const total=agua.reduce((a,b)=>a+b,0),debe=espejos.reduce((a,e)=>a+sup(e.p),0);assert(Math.abs(total-debe)<debe*.01,`agua cortada en el borde de una celda: ${total.toFixed(0)} de ${debe.toFixed(0)} m²`)
assert(quitados>70&&quitados<320,'árboles quitados: '+quitados);assert(nuevos>120&&nuevos<520,'árboles nuevos: '+nuevos)
console.log('Occidente de Kennedy:',M.sitios.length,'sitios ·',muros.length,'choques ·',quitados,'árboles quitados y',nuevos,'nuevos · más pesadas',Object.entries(cuenta).sort((a,b)=>b[1][2]-a[1][2]).slice(0,6).map(([k,v])=>k+' '+v.join('/')).join(', '))
