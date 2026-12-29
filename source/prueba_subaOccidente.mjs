// Occidente de Suba: cada sitio se dibuja en los tres niveles, sus edificios y cerramientos chocan, nada invade la calzada, las
// entradas quedan libres y ningún árbol nace dentro de una cancha o de un edificio.
//   node source/prueba_subaOccidente.mjs        VER=1 muestra además el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(r,dist)))
const T=await import('../dist/three.module.min.js'),{altura}=await import('../dist/relieve.js'),B=await import('../dist/subaOccidente.js'),{dentro}=await import('../dist/colegiosNorte.js'),{celdaDe}=await import('../dist/almacenesMarcas.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),en=sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/subaOccidente\.js'\)/)?.[1].split(' ')??[]
assert.deepEqual([...en].sort(),B.celdasSubaOccidente,'celdas de subaOccidente en sedes.js')
const leer=async id=>{const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1],...d[2]]){const r=p[3]?.map?p[3]:p[1];if(r)r.forEach((q,i)=>r[i]=[q[0]/10,q[1]/10])}for(const a of d[3]){a[0]/=10;a[1]/=10}return d}
const vias=[],muros=[],vistos=new Set(),dibujado={},peso={}
const materiales=new Set(['solid','glass','road','paving','ladrilloFoto','concretoFoto','grass','old','cerca','estanque','pielPopular'])
for(const id of B.celdasSubaOccidente){
 const d=await leer(id);await B.prepararCelda(id)
 for(const v of d[0])if(!/servicio|local/.test(v[2]??''))for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2],id])
 B.arboladoOnce(id,d);const n0=JSON.stringify(d);B.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id)
 for(const p of d[1])if(B.sustituye(p[0]))vistos.add(p[0])
 for(const [x,z] of d[3]){
  for(const e of B.edificios)assert.ok(!dentro(e.p,x,z),'árbol en un edificio de '+e.colegio)
  for(const c of B.sitios)for(const q of c.canchas)assert.ok(!dentro(q[1],x,z),'árbol en una cancha de '+c.id)
 }
 B.murosInstitucionales(id,(x,z,w,h,a)=>{assert.ok([x,z,w,h,a].every(Number.isFinite),'choque sin medida en '+id);muros.push({x,z,w,h,a,id})})
 for(const n of [0,1,2]){
  let caras=0;const punto=p=>assert.ok(p.every(Number.isFinite)&&p[1]>-9&&p[1]<55,`${id} nivel ${n}: ${p}`)
  const b={face(m,p){assert.ok(materiales.has(m),m);assert.ok(p.length===3||p.length===4,id);p.forEach(punto);caras++;const k=celdaDe([p[0][0],p[0][2]]);dibujado[n+k]=1},rod(m,c,p,q){punto(p);punto(q);caras+=6},box(m,c,x,y,z){punto([x,y,z]);caras+=6}}
  for(const _ of B.dibujar(b,{id},n,d,altura,T,{cerca:{},pielPopular:{},estanque:{}}));(peso[id]??=[])[n]=caras
 }
}
assert.equal(vistos.size,B.edificios.length,'edificios sin celda')
for(const c of B.sitios)for(const n of [0,1,2])assert.ok(c.lindero.some(q=>dibujado[n+celdaDe(q)]),`${c.id} no se dibuja en el nivel ${n}`)
const aVia=(x,z)=>vias.reduce((m,[a,b,w,s])=>{if(Math.abs(a[0]-x)>300||Math.abs(a[1]-z)>300)return m;const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1))),h=Math.hypot(x-a[0]-u*t,z-a[1]-v*t)-w;return h<m[0]?[h,s]:m},[1e9])
const malos=[]
for(const e of B.edificios)for(const [i,a] of e.p.entries())for(const t of [0,.25,.5,.75]){const b=e.p[(i+1)%e.p.length],x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,[h,s]=aVia(x,z);if(h<.6)malos.push(['edificio',e.colegio,s,x.toFixed(0),z.toFixed(0),h.toFixed(1)].join(' '))}
for(const m of muros)for(const t of [-.5,-.25,0,.25,.5]){const x=m.x+Math.cos(m.a)*m.w*t,z=m.z+Math.sin(m.a)*m.w*t,[h,s]=aVia(x,z);if(h<.3)malos.push(['choque',m.id,s,x.toFixed(0),z.toFixed(0),h.toFixed(1)].join(' '))}
assert.deepEqual([...new Set(malos)],[],'invade la calzada')
// Los pasos: ningún choque ni edificio a menos de un metro del centro.
const pasos=[[-9764,-4694],[-9752,-4615],[-9717,-4866],[-9800,-4806],[-9945,-4647],[-9900,-4852],[-8784.5,-3516],[-8776,-3580],[-8784,-3354],[-9907,-3812],[-8285,-2936],[-9820,-3840]]
for(const [x,z] of pasos){
 for(const m of muros){const u=Math.cos(m.a),v=Math.sin(m.a),s=(x-m.x)*u+(z-m.z)*v,t=(z-m.z)*u-(x-m.x)*v;assert.ok(Math.abs(s)>m.w/2+.8||Math.abs(t)>m.h/2+.8,'paso tapado '+[x,z]+' por '+JSON.stringify(m))}
 for(const e of B.edificios)assert.ok(!dentro(e.p,x,z),'paso tapado por un edificio '+[x,z])
}
for(const id in peso){assert.ok(peso[id][2]<16000,`${id} pesa ${peso[id][2]} caras de cerca`);assert.ok(peso[id][0]<1500,`${id} pesa ${peso[id][0]} caras de lejos`)}
if(process.env.VER)console.table(peso)
console.log(`Occidente de Suba: ${B.sitios.length} sitios, ${B.edificios.length} edificios, ${muros.length} choques en ${B.celdasSubaOccidente.length} celdas`)
