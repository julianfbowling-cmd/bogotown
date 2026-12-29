// node source/prueba_ciudadTunal.mjs
// Tejados de Ciudad Tunal: todos los edificios existen, cada uno lleva tejado, ninguno se sale de su planta ni flota.
import assert from 'node:assert/strict'
import * as T from '../dist/three.module.min.js'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const D=new URL('../dist/',import.meta.url),leer=f=>readFile(new URL(f,D))
globalThis.fetch=async p=>new Response(await leer(String(p).split('?')[0].replace(/^\.\//,'')))
const M=await import(process.env.MODULO??'../dist/ciudadTunal.js'),{altura,cargarPagina}=await import('../dist/relieve.js')
const linea=(await readFile(new URL('sedes.js',D),'utf8')).split('\n').find(l=>l.includes('./ciudadTunal.js'))
const fuente=await readFile(new URL('ciudadTunal.js',D),'utf8'),ids=[...fuente.matchAll(/\b2\d{9}\b/g)].map(m=>+m[0])
assert.match(await readFile(new URL('edificios.js',D),'utf8'),new RegExp('alturas=\\[[\\d.]+,'+fuente.match(/ENTREPISO=([\d.]+)/)[1]),'cambió el entrepiso de edificios.js')
const sale=[0,0,0];let vistos=0,sin=0,total=0;const cuenta={}
const cerca=(r,x,z)=>{let s=false,m=1/0;for(let a=0,b=r.length-1;a<r.length;b=a++){const [p,q]=r[a],[e,f]=r[b];if((q>z)!==(f>z)&&x<(e-p)*(z-q)/(f-q)+p)s=!s;const u=e-p,v=f-q,t=Math.max(0,Math.min(1,((x-p)*u+(z-q)*v)/(u*u+v*v||1)));m=Math.min(m,Math.hypot(x-p-t*u,z-q-t*v))}return s?0:m}
for(const id of M.celdasCiudadTunal){
 assert(linea.match(/'([^']+)'/)[1].split(' ').includes(id),'sedes.js no carga '+id)
 const [i,j]=id.split('_').map(Number);for(const a of [-1,0,1])for(const b of [-1,0,1])await cargarPagina(i*256+a*150,j*256-115+b*150)
 const d=JSON.parse(gunzipSync(await leer(`ciudad/urbana/${id}.bin`)));for(const e of d[1])e[3]=e[3].map(([x,z])=>[x/10,z/10])
 const mios=d[1].filter(e=>ids.includes(e[0]));vistos+=mios.length
 for(const e of mios){total++;if(!M.tramos(e[3]).length)sin++}
 for(const n of [0,1,2]){let tri=0,turno=0,mayor=0,piso=0
  const b={face(m,p,c){tri+=p.length-2;turno++;for(const [x,y,z] of p){if(y<.5){assert(y>.18&&m!=='solid'||y<.24,'piso del patio a '+y);piso++;continue}
   assert([x,y,z].every(Number.isFinite));assert(y>2.4&&y<26,`tejado a ${y.toFixed(1)} m en ${x.toFixed(0)},${z.toFixed(0)}`);const lejos=Math.min(...mios.map(e=>cerca(e[3],x,z)));sale[n]=Math.max(sale[n],lejos);assert(lejos<4,`tejado fuera de su planta en ${x.toFixed(1)},${z.toFixed(1)}`+' '+lejos.toFixed(1)+' nivel '+n)}}}
  for(const _ of M.dibujar(b,{id},n,d,altura,T)){mayor=Math.max(mayor,turno);turno=0}
  assert(mayor<400);(cuenta[id]??=[])[n]=tri}
}
assert.equal(vistos,ids.length,'hay predios que ya no existen');assert(sin<total*.2,`${sin} de ${total} edificios sin tejado`)
// Los salones comunales son de un piso y ninguna caseta suelta queda con altura de torre.
{const {salones}=await import('../dist/ciudadTunalDatos.js'),todos=new Map();for(const id of M.celdasCiudadTunal)for(const e of JSON.parse(gunzipSync(await leer(`ciudad/urbana/${id}.bin`)))[1])todos.set(e[0],e)
 assert(salones.length===15&&salones.every(i=>todos.get(i)?.[1]===1),'un salón volvió a tener cinco pisos')
 for(const i of ids){const e=todos.get(i),r=e?.[3];if(!r)continue;const a=Math.abs(r.reduce((s,[x,z],k)=>{const [X,Z]=r[(k+1)%r.length];return s+x*Z-X*z},0))/200;assert(a>=75||e[1]===1,`caseta ${i} de ${a.toFixed(0)} m² con ${e[1]} pisos`)}}
// Patios: ninguna bahía ni andén dentro de un edificio ni sobre la calle; los carros miran al pasillo.
const P=await import('../dist/ciudadTunalDatos.js'),todo=new Map()
for(const id of M.celdasCiudadTunal){const [i,j]=id.split('_').map(Number);for(const a of [-1,0,1])for(const b of [-1,0,1]){const k=(i+a)+'_'+(j+b);if(!todo.has(k))todo.set(k,JSON.parse(gunzipSync(await leer(`ciudad/urbana/${k}.bin`))))}}
const casas=[...todo.values()].flatMap(d=>d[1]).map(e=>e[3].map(([x,z])=>[x/10,z/10])),vias=[...todo.values()].flatMap(d=>d[0]).filter(v=>!v[6]).map(v=>[v[0]/100,v[3].map(([x,z])=>[x/10,z/10])])
const linea2=(l,x,z)=>{let m=1e9;for(let k=1;k<l.length;k++){const [a,b]=l[k-1],u=l[k][0]-a,v=l[k][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));m=Math.min(m,Math.hypot(x-a-u*t,z-b-v*t))}return m}
for(const [x,z] of P.bahias){assert(!casas.some(r=>Math.abs(r[0][0]-x)<120&&Math.abs(r[0][1]-z)<120&&!cerca(r,x,z)),'bahía dentro de un edificio en '+[x,z]);assert(vias.every(([w,l])=>linea2(l,x,z)>w+1),'bahía en la calle en '+[x,z])}
assert(M.parqueaderos[0].cupos.length===P.bahias.length&&M.parqueaderos[0].cupos.some(c=>c.ocupado)&&M.parqueaderos[0].cupos.some(c=>!c.ocupado))
console.log('Ciudad Tunal ·',total,'edificios ·',sin,'sin tejado · vuelo máximo',sale.map(v=>v.toFixed(1)).join('/'),'·',P.bahias.length,'bahías · triángulos',JSON.stringify(cuenta))
