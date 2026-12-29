// Humedal Tibanica: el espejo queda siempre por encima del pasto, sin árboles en el agua, con la alameda libre, la reja con sus
// tres pasos abiertos y un peso prudente por celda.   node source/prueba_bosaTibanica.mjs   (VER=1 muestra el peso)
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(r,dist)))
const T=await import('../dist/three.module.min.js'),{altura}=await import('../dist/relieve.js'),B=await import('../dist/bosaTibanica.js'),{dentro}=await import('../dist/colegiosNorte.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),en=sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/bosaTibanica\.js'\)/)?.[1].split(' ')??[]
assert.deepEqual([...en].sort(),B.celdasTibanica,'celdas de bosaTibanica en sedes.js')
const vias=[],muros=[],peso={},agua=[0,0,0]
for(const id of B.celdasTibanica){
 const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const a of d[3]){a[0]/=10;a[1]/=10}
 for(const v of d[0])for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])
 await B.prepararCelda(id);B.arboladoOnce(id,d);const n0=JSON.stringify(d);B.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente')
 for(const [x,z] of d[3])assert.ok(!B.espejos.some(p=>dentro(p,x,z)),'árbol en el agua '+[x,z])
 for(const z of d[2])assert.ok(z[0]!==3||z[2]==='humedal','queda agua del mapa en '+id)
 B.murosInstitucionales(id,(x,z,w,h,a)=>muros.push([x,z,w,a]))
 for(const n of [0,1,2]){
  let caras=0;const b={face(m,p){caras++;for(const q of p)assert.ok(q.every(Number.isFinite)&&q[1]>-1&&q[1]<9,id+' '+n+' '+m+' '+q);if(m==='estanque'){agua[n]++;assert.ok(p.every(q=>q[1]>.28),'espejo bajo el pasto')}},rod(){caras+=4},box(){caras+=6}}
  for(const _ of B.dibujar(b,{id},n,d,altura,T,{estanque:{},cerca:{},follaje:{}}));(peso[id]??=[])[n]=caras
 }
 assert.ok(peso[id][2]<16000&&peso[id][0]<1200,id+' pesa '+peso[id])
}
assert.ok(agua.every(v=>v>3),'sin agua en algún nivel: '+agua)
for(const [x,z] of B.pasos)assert.ok(muros.every(([a,b,w])=>Math.hypot(a-x,b-z)>w/2+1),'paso tapado '+[x,z])
const malos=[];for(const [x,z] of [...muros,...B.alameda])for(const [a,b,w,s] of vias){const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));if(Math.hypot(x-a[0]-u*t,z-a[1]-v*t)<w+.3)malos.push(s+' '+[x|0,z|0])}
assert.deepEqual([...new Set(malos)],[],'invade la calzada')
if(process.env.VER)console.table(peso)
console.log('Humedal Tibanica: '+B.celdasTibanica.length+' celdas, '+muros.length+' tramos de reja')
