// Río Tunjuelito en el centro de Bosa: una sola cinta de agua en los tres niveles, sin la del mapa debajo, sin árboles en el
// cauce y lejos de casas y calzadas, salvo en los puentes.   node source/prueba_bosaRio.mjs   (VER=1 muestra el peso)
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(r,dist)))
const T=await import('../dist/three.module.min.js'),{altura}=await import('../dist/relieve.js'),B=await import('../dist/bosaRio.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),en=sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/bosaRio\.js'\)/)?.[1].split(' ')??[]
assert.deepEqual([...en].sort(),B.celdasRio,'celdas de bosaRio en sedes.js')
const peso={}
for(const id of B.celdasRio){
 const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist)))),m=l=>l.map(q=>[q[0]/10,q[1]/10])
 for(const p of [...d[0],...d[1]])p[3]=m(p[3]);for(const z of d[2])z[1]=m(z[1]);for(const a of d[3]){a[0]/=10;a[1]/=10}
 await B.prepararCelda(id);B.arboladoOnce(id,d);const n0=JSON.stringify(d);B.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente')
 assert.ok(d[2].every(z=>z[0]!==10||z[2]==='canal'),'queda la cinta del mapa en '+id)
 for(const [x,z] of d[3])assert.ok(B.aRio(x,z)>2.5,'árbol en el cauce '+[x,z])
 for(const p of d[1])for(const [x,z] of p[3])assert.ok(B.aRio(x,z)>4,'casa en el río '+[x,z])
 for(const v of d[0])for(const [x,z] of v[3])assert.ok(B.aRio(x,z)>v[0]/100||B.puentes.some(q=>Math.hypot(q[0]-x,q[1]-z)<45),'calzada en el río '+v[2]+' '+[x,z])
 for(const n of [0,1,2]){
  let caras=0,agua=0;const b={face(m,p){caras++;if(m==='corriente'){agua++;for(const [x,y,z] of p)assert.ok(y<.18||B.puentes.every(q=>Math.hypot(q[0]-x,q[1]-z)>17),'agua encima del puente '+[x,y,z])}for(const q of p)assert.ok(q.every(Number.isFinite)&&q[1]>-1&&q[1]<6,id+' '+q)},rod(){},box(){}}
  for(const _ of B.dibujar(b,{id},n,d,altura,T,{corriente:{},follaje:{}}));assert.ok(agua,'sin agua '+id+' '+n);(peso[id]??=[])[n]=caras
 }
 assert.ok(peso[id][2]<5000&&peso[id][0]<250,id+' pesa '+peso[id])
}
if(process.env.VER)console.table(peso)
console.log('Río Tunjuelito: '+B.celdasRio.length+' celdas')
