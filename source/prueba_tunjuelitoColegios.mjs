// node source/prueba_tunjuelitoColegios.mjs
// Colegios distritales y patios del Portal Tunal: predios que existen, dibujo en los tres niveles, nada sobre la calzada ni flotando,
// canchas y buses fuera de los edificios.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
const D=new URL('../dist/',import.meta.url),leer=f=>readFile(new URL(f,D))
globalThis.fetch=async p=>new Response(await leer(String(p).split('?')[0].replace(/^\.\//,'')))
const C=await import(process.env.MODULO??'../dist/tunjuelitoColegios.js'),P=await import('../dist/tunjuelitoPortal.js'),{colegios}=await import('../dist/tunjuelitoColegiosDatos.js'),{altura,cargarPagina}=await import('../dist/relieve.js')
const {tramosTM}=await import('../dist/recorridosTM.js'),sedes=(await readFile(new URL('sedes.js',D),'utf8')).split('\n')
const celdas={},leerCelda=async q=>{if(celdas[q])return;const d=JSON.parse(gunzipSync(await leer(`ciudad/urbana/${q}.bin`)));for(const r of [...d[0].map(v=>v[3]),...d[1].map(e=>e[3]),...d[2].map(z=>z[1])])for(const p of r){p[0]/=10;p[1]/=10}for(const p of d[3]){p[0]/=10;p[1]/=10}celdas[q]=d}
for(const [m,archivo,ids] of [[C,'./tunjuelitoColegios.js',C.celdasColegios],[P,'./tunjuelitoPortal.js',P.celdasPortal]]){
 const lista=sedes.find(l=>l.includes(archivo)).match(/'([^']+)'/)[1].split(' ');for(const id of ids){assert(lista.includes(id),`sedes.js no carga ${archivo} en ${id}`);const [i,j]=id.split('_').map(Number);for(const a of [-1,0,1])for(const b of [-1,0,1]){await leerCelda((i+a)+'_'+(j+b)).catch(()=>{});await cargarPagina(i*256+a*150,j*256-115+b*150)}}
}
const vias=Object.values(celdas).flatMap(d=>d[0]).filter(v=>!v[6]&&v[2]!=='Vía de servicio'),casas=Object.values(celdas).flatMap(d=>d[1])
const aCalzada=([x,z])=>{let m=1e9;for(const [w,,,r] of vias)for(let i=1;i<r.length;i++){const [a,b]=r[i-1],u=r[i][0]-a,v=r[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));m=Math.min(m,Math.hypot(x-a-t*u,z-b-t*v)-w/100)}return m}
const dentro=(r,x,z)=>{let s=false;for(let a=0,b=r.length-1;a<r.length;b=a++){const [p,q]=r[a],[e,g]=r[b];if((q>z)!==(g>z)&&x<(e-p)*(z-q)/(g-q)+p)s=!s}return s}
const ids=new Set(casas.map(e=>e[0]));for(const p of C.prediosColegios.keys())assert(ids.has(p),'no existe '+p)
for(const s of colegios)for(const [t,x,z,,L] of s.canchas){const e=casas.find(e=>dentro(e[3],x,z));assert(!e,`${s.nombre}: cancha ${t} dentro del edificio ${e?.[0]}`);assert(aCalzada([x,z])>L/2-3,s.nombre+': cancha en la calle')}
const lineaTM=(l,x,z)=>{let m=1e9;for(let i=1;i<l.length;i++){const [a,b]=l[i-1],u=l[i][0]-a,v=l[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));m=Math.min(m,Math.hypot(x-a-t*u,z-b-t*v))}return m}
for(const [x,z] of P.quietos)for(const a of [-9,-4,0,4,9]){const q=[x-.229*a,z-.973*a];assert(!casas.some(e=>dentro(e[3],...q)),'bus dentro de un edificio en '+q);assert(aCalzada(q)>1.5,'bus en la calle');assert(tramosTM.every(t=>lineaTM(t.puntos,...q)>3.4),'bus parqueado en el camino de la troncal '+q)}
const cuenta={}
for(const [m,lista] of [[C,C.celdasColegios],[P,P.celdasPortal]])for(const id of lista)for(const n of [0,1,2]){
 let tri=0,turno=0,mayor=0,bajo=1e9,alto=-1e9;const pies=[];const v=(m,[x,y,z])=>{assert([x,y,z].every(Number.isFinite),m);assert(y>-8&&y<26,`${m} a ${y} en ${x},${z}`);bajo=Math.min(bajo,y);alto=Math.max(alto,y);if(y<4&&y>-.3)assert(aCalzada([x,z])>-.35,`${m} sobre la calzada en ${x.toFixed(1)},${z.toFixed(1)}`)}
 const b={face(m,p,c,uv){if(m==='ladrilloFoto')pies.push(...p.filter(q=>q[1]<.3));tri+=p.length-2;turno++;for(const q of p)v(m,q);if(uv)assert.equal(uv.length,p.length*2)},box(m,c,x,y,z){tri+=12;turno++;v(m,[x,y,z])},rod(m,c,p,q,r,s,N=6){tri+=2*N;turno++;v(m,p);v(m,q)}}
 for(const _ of m.dibujar(b,{id},n,celdas[id],altura,T,{estanque:true})){mayor=Math.max(mayor,turno);turno=0}
 // Cada esquina de cada bloque llega al suelo.
 if(m===C)for(const e of celdas[id][1])if(C.prediosColegios.has(e[0]))for(const [x,z] of e[3])assert(pies.some(q=>Math.hypot(q[0]-x,q[2]-z)<.4),`${e[0]} flota en ${x},${z}`)
 assert(mayor<900,`${id}: turno de ${mayor}`);assert(tri>0,'vacío '+id);assert(bajo<.3,'flota '+id);(cuenta[id+(m===P?'p':'')]??=[])[n]=tri
}
console.log('Colegios ·',colegios.length,'·',C.prediosColegios.size,'edificios · Portal ·',P.quietos.length,'buses · triángulos',JSON.stringify(cuenta))
