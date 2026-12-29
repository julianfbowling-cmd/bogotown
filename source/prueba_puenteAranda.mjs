// Puente Aranda: tanques, plaza de mercado, Outlet Factory, parroquias, paseo del Fucha y murales del Distrito Grafiti.
//   node source/prueba_puenteAranda.mjs        VER=1 muestra los triángulos por celda
// Cada sitio se dibuja en los tres niveles, choca donde se ve, queda sobre el suelo y fuera de la calzada.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
const D=new URL('../dist/',import.meta.url);globalThis.fetch=async p=>new Response(readFileSync(new URL(String(p).split('?')[0].replace(/^\.\//,''),D)))
const H=await import('../dist/puenteArandaHitos.js'),G=await import('../dist/puenteArandaGrafiti.js'),{muros}=await import('../dist/puenteArandaMurosDatos.js'),{tanques,sobran}=await import('../dist/puenteArandaHitosDatos.js'),{altura,cargarPagina}=await import('../dist/relieve.js')
const {conjuntoDe,prepararSede}=await import('../dist/sedes.js')
const metros=id=>{const f=new URL('ciudad/urbana/'+id+'.bin',D);if(!existsSync(f))return null;const d=JSON.parse(gunzipSync(readFileSync(f)));for(const r of [...d[0].map(v=>v[3]),...d[1].map(e=>e[3]),...d[2].map(z=>z[1]),d[3]])for(const p of r){p[0]/=10;p[1]/=10}return d}
const celdas={},todas=[...new Set([...H.celdasHitos,...G.celdasGrafiti])]
for(const id of todas){const [i,j]=id.split('_').map(Number);for(const [a,c] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const q=(i+a)+'_'+(j+c);celdas[q]??=metros(q)??[[],[],[],[],[],[]];await cargarPagina((i+a)*256,(j+c)*256-115).catch(()=>{})}}
const antes=Object.values(celdas).flatMap(d=>d[1]).map(p=>[p[0],p[3].map(q=>[...q])])
for(const id of H.celdasHitos){H.arboladoOnce(id,celdas[id]);const a=JSON.stringify(celdas[id]);H.arboladoOnce(id,celdas[id]);assert.equal(JSON.stringify(celdas[id]),a,'no es idempotente en '+id)}
const predios=Object.values(celdas).flatMap(d=>d[1]),vias=Object.values(celdas).flatMap(d=>d[0]).filter(v=>!v[6]&&v[2]!=='Vía de servicio')
const aCalzada=([x,z])=>{let m=1e9;for(const [w,,,r] of vias)for(let i=1;i<r.length;i++){const [a,b]=r[i-1],u=r[i][0]-a,v=r[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));m=Math.min(m,Math.hypot(x-a-t*u,z-b-t*v)-w/100)}return m}
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
// --- Choques: cada tanque y cada edificio tiene su huella una sola vez, sin otro predio encima.
const mios=[...tanques.map(t=>[t[0],t[1],t[2],'tanque']),[2212775546,-3806,8716,'La Trinidad'],[2212283904,-4040,7950,'Outlet Factory'],[2214500044,-2885,8432,'San Rafael'],[2215298771,-2212,10005,'Santa Águeda'],[2210817655,-4848,8812,'El Carmelo']]
for(const [id,x,z,que] of mios){const l=predios.filter(p=>p[0]===id);assert.equal(l.length,1,que+' '+id+' aparece '+l.length+' veces');assert(dentro(l[0][3],x,z),que+' '+id+' no choca en su centro');assert(H.sustituye(id));for(const q of l[0][3])assert(aCalzada(q)>.2,que+' sobre la calzada en '+q.map(Math.round));assert(!predios.some(p=>p[0]!==id&&dentro(p[3],x,z)),que+' '+id+' con otro edificio encima')}
for(const id of sobran)assert(!predios.some(p=>p[0]===id),'quedó el predio '+id)
// --- Murales: pegados a un muro de verdad, sin tapar la calle.
let murales=0;for(const id in muros)for(const [x,z,X,Z,h] of muros[id]){const L=Math.hypot(X-x,Z-z),n=[(Z-z)/L,-(X-x)/L],m=[(x+X)/2,(z+Z)/2];murales++;assert(h>2.5&&h<5&&L>5);assert(predios.some(p=>dentro(p[3],m[0]-n[0]*.4,m[1]-n[1]*.4)),'mural sin muro en '+m.map(Math.round));assert(aCalzada([m[0]+n[0]*.3,m[1]+n[1]*.3])>.5,'mural en la calzada '+m.map(Math.round))}
assert(murales>60)
// --- Dibujo.
const cuenta={}
for(const [M,l] of [[H,H.celdasHitos],[G,G.celdasGrafiti]])for(const id of l){
 await prepararSede(id);assert(conjuntoDe(id).some(g=>g.mod===M||g.mod.celdasHitos||g.mod.celdasGrafiti),'sin registrar '+id)
 const cajas=[];M.murosInstitucionales?.(id,(x,z,w,l,g)=>{assert([x,z,w,l,g].every(Number.isFinite));assert(aCalzada([x,z])>.3,'choque en la calzada '+[x,z].map(Math.round));cajas.push([x,z])})
 for(const n of [0,1,2]){
  let tri=0,turno=0,ant=0
  const v=(m,[x,y,z])=>{assert([x,y,z].every(Number.isFinite),m+' en '+id);assert(y>-9&&y<22,`${m} a ${y.toFixed(1)} m en ${x.toFixed(0)},${z.toFixed(0)}`);if(y<4&&y>.35)assert(aCalzada([x,z])>-.05,`${m} sobre la calzada en ${x.toFixed(1)},${z.toFixed(1)}`)}
  const b={face(m,p,c,uv){tri+=p.length-2;assert(p.length===3||p.length===4,'cara de '+p.length);assert(c!==undefined,'sin color '+m);for(const q of p)v(m,q);if(uv)assert.equal(uv.length,p.length*2);const [A,B,C]=p.map(q=>new T.Vector3(...q));assert(B.clone().sub(A).cross(C.clone().sub(A)).length()>1e-7,`cara sin área ${m} ${JSON.stringify(p)}`)},box(m,c,x,y,z){tri+=12;v(m,[x,y,z])},rod(m,c,p,q,r,s,N=7){tri+=2*N;v(m,p);v(m,q)}}
  for(const _ of M.dibujar(b,{id},n,celdas[id],altura,T,{})){turno=Math.max(turno,tri-ant);ant=tri}
  cuenta[(M===G?'mural ':'')+id+' n'+n]=tri;assert(turno<6000,'turno de '+turno+' en '+id)
 }
}
if(process.env.VER)console.log(cuenta)
console.log(`Puente Aranda: ${tanques.length} tanques y silos, ${murales} murales, ${Object.values(cuenta).reduce((a,b)=>a+b,0)} triángulos en los tres niveles`)
process.exit(0)
