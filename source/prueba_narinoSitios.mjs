// Sitios de Antonio Nariño: San Antonio, la Valvanera, las iglesias, la plaza de Santander, los colegios y los parques.
//   node source/prueba_narinoSitios.mjs        VER=1 muestra los triángulos por celda
// Cada sitio se dibuja en los tres niveles, choca donde se ve, queda sobre el suelo y fuera de la calzada.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
const D=new URL('../dist/',import.meta.url);globalThis.fetch=async p=>new Response(readFileSync(new URL(String(p).split('?')[0].replace(/^\.\//,''),D)))
console.warn=()=>{} // sin navegador las láminas de casas no cargan: no hacen falta aquí
globalThis.matchMedia??=()=>({matches:false,addEventListener(){}});globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}});globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const H=await import('../dist/narinoSitios.js'),{altura,cargarPagina}=await import('../dist/relieve.js'),{conjuntoDe,prepararSede}=await import('../dist/sedes.js')
const metros=id=>{const f=new URL('ciudad/urbana/'+id+'.bin',D);if(!existsSync(f))return null;const d=JSON.parse(gunzipSync(readFileSync(f)));for(const r of [...d[0].map(v=>v[3]),...d[1].map(e=>e[3]),...d[2].map(z=>z[1]),d[3]])for(const p of r){p[0]/=10;p[1]/=10}return d}
const celdas={}
for(const id of H.celdasSitios){const [i,j]=id.split('_').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const q=(i+a)+'_'+(j+b);celdas[q]??=metros(q)??[[],[],[],[],[],[]];await cargarPagina((i+a)*256,(j+b)*256-115).catch(()=>{})}}
for(const id of H.celdasSitios){H.arboladoOnce(id,celdas[id]);const a=JSON.stringify(celdas[id]);H.arboladoOnce(id,celdas[id]);assert.equal(JSON.stringify(celdas[id]),a,'no es idempotente en '+id)}
const predios=Object.values(celdas).flatMap(d=>d[1]),vias=Object.values(celdas).flatMap(d=>d[0]).filter(v=>!v[6]&&v[2]!=='Vía de servicio')
const aCalzada=([x,z])=>{let m=1e9;for(const [w,,,r] of vias)for(let i=1;i<r.length;i++){const [a,b]=r[i-1],u=r[i][0]-a,v=r[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));m=Math.min(m,Math.hypot(x-a-t*u,z-b-t*v)-w/100)}return m}
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
const aBorde=(r,x,z)=>Math.min(...r.map((p,i)=>{const q=r[(i+1)%r.length],u=q[0]-p[0],v=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*u+(z-p[1])*v)/(u*u+v*v||1)));return Math.hypot(x-p[0]-u*t,z-p[1]-v*t)}))
// --- Predios: cada uno una sola vez, en su sitio y sin otro encima.
const mios=[[2219284014,470,10828,'colegio San Antonio'],[2219284011,530,10870,'capilla de San Antonio'],[2999760001,504,10880,'claustro sur'],[2218292954,-380,11350,'la Valvanera'],[2219906560,928,10892,'iglesia rosada'],[2219300476,535,11925,'San Gabriel'],[2216842809,-1241,10850,'Santo Cura de Ars'],[2216478304,-1500,11440,'plaza de Santander'],[2218948176,275,10950,'colegio de Luna Park'],[2218952320,340,11250,'Montessori']],huellas=[]
for(const [id,x,z,que] of mios){const l=predios.filter(p=>p[0]===id);assert.equal(l.length,1,que+' aparece '+l.length+' veces');assert(dentro(l[0][3],x,z),que+' no choca donde se ve');assert(H.sustituye(id));huellas.push(l[0][3]);for(const q of l[0][3])assert(aCalzada(q)>.2,que+' sobre la calzada en '+q);assert(!predios.some(p=>p[0]!==id&&dentro(p[3],x,z)),que+' con otro edificio encima')}
// --- Dibujo: lo que se alza a la altura de una persona queda dentro de su huella o junto a su reja.
const cuenta={},chocan=[]
for(const id of H.celdasSitios)H.murosInstitucionales(id,(x,z,w,l,g)=>{assert([x,z,w,l,g].every(Number.isFinite));assert(aCalzada([x,z])>.4,'choque en la calzada '+[x,z]);assert(!huellas.some(r=>dentro(r,x,z)),'mueble dentro de un edificio '+[x,z]);chocan.push([x,z])})
for(const id of H.celdasSitios){
 await prepararSede(id);assert(conjuntoDe(id)?.some(g=>g.mod===H||g.mod.celdasSitios),'sin registrar '+id)
 for(const n of [0,1,2]){
  let tri=0,turno=0,ant=0
  const v=(m,[x,y,z])=>{assert([x,y,z].every(Number.isFinite),m+' en '+id);assert(y>-9&&y<24,`${m} a ${y.toFixed(1)} m en ${x.toFixed(0)},${z.toFixed(0)}`)
   if(y>.5&&y<2.4){assert(aCalzada([x,z])>0,`${m} sobre la calzada en ${x.toFixed(1)},${z.toFixed(1)}`);assert(huellas.some(r=>dentro(r,x,z)||aBorde(r,x,z)<1.1)||H.pintadas.some(([,q])=>dentro(q,x,z)||aBorde(q,x,z)<1.2)||chocan.some(c=>Math.hypot(c[0]-x,c[1]-z)<4),`${m} se ve y no choca en ${x.toFixed(1)},${z.toFixed(1)}`)}}
  const b={face(m,p,c,uv){tri+=p.length-2;assert(p.length===3||p.length===4,'cara de '+p.length);assert(c!==undefined,'sin color '+m);for(const q of p)v(m,q);if(uv)assert.equal(uv.length,p.length*2);const [A,B,C]=p.map(q=>new T.Vector3(...q));assert(B.clone().sub(A).cross(C.clone().sub(A)).length()>1e-7,`cara sin área ${m} ${JSON.stringify(p)}`)},box(m,c,x,y,z){tri+=12;v(m,[x,y,z])},rod(m,c,p,q,r,s,N=7){tri+=2*N;v(m,p);v(m,q)}}
  for(const _ of H.dibujar(b,{id},n,celdas[id],altura,T,{})){turno=Math.max(turno,tri-ant);ant=tri}
  cuenta[id+' n'+n]=tri;assert(turno<6000,'turno de '+turno+' en '+id)
 }
 assert(cuenta[id+' n0']<=cuenta[id+' n2']);assert(cuenta[id+' n0']<2500,'de lejos pesa '+cuenta[id+' n0']+' en '+id)
}
if(process.env.VER)console.log(cuenta)
console.log(`Antonio Nariño: ${mios.length} edificios en ${H.celdasSitios.length} celdas, ${Object.values(cuenta).reduce((a,b)=>a+b,0)} triángulos en los tres niveles`)
process.exit(0)
