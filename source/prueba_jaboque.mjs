// Humedal Jaboque: hay agua en los tres niveles, el espejo sigue de una celda a otra, ningún árbol nace dentro del
// agua, nada pisa la calzada y el suelo bajo cada espejo va a su cota.
//   node source/prueba_jaboque.mjs        VER=1 muestra además el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(r,dist)))
const T=await import('../dist/three.module.min.js'),{altura}=await import('../dist/relieve.js'),H=await import('../dist/jaboque.js'),D=await import('../dist/jaboqueDatos.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),en=sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/jaboque\.js'\)/)?.[1].split(' ')??[]
assert.deepEqual([...en].sort(),H.celdasJaboque,'celdas de jaboque en sedes.js')
const leer=async id=>{for(const c of ['urbana/','norte/',''])try{const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/'+c+id+'.bin',dist))));for(const p of [...d[0],...d[1],...d[2]]){const r=p[3]?.map?p[3]:p[1];if(r)r.forEach((q,i)=>r[i]=[q[0]/10,q[1]/10])}for(const a of d[3]){a[0]/=10;a[1]/=10}return d}catch(e){if(e.code!=='ENOENT')throw e}}
const materiales=new Set(['solid','grass','paving','estanque','corriente','follaje','trunk']),peso={},agua=[0,0,0],bordes=[{},{},{}],malos=new Set()
// En la orilla del mapa no hay celda vecina con la cual empatar.
const hay=(k,x,z)=>[-1,1].every(s=>existsSync(new URL('ciudad/urbana/'+Math.floor((x+(k==='x'?s:0)+128)/256)+'_'+Math.floor((z+(k==='z'?s:0)+243)/256)+'.bin',dist)))
for(const id of H.celdasJaboque){
 const d=await leer(id);await H.prepararCelda(id);H.arboladoOnce(id,d);const n0=JSON.stringify(d);H.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id)
 for(const [x,z] of d[3])assert.ok(H.mojado(x,z)!==2,`árbol en el agua ${id} ${x},${z}`)
 const vias=d[0].filter(v=>v[1]>0&&!v[6]&&!/servicio/.test(v[2]??'')).flatMap(v=>v[3].slice(1).map((b,i)=>[v[3][i],b,v[0]/100]))
 for(const n of [0,1,2]){
  let caras=0;const punto=p=>assert.ok(p.every(Number.isFinite)&&p[1]>-3&&p[1]<9,`${id} nivel ${n}: ${p}`)
  const b={face(m,p){assert.ok(materiales.has(m),m);assert.ok(p.length===3||p.length===4);p.forEach(punto);caras++
   if(m==='estanque'){let a=0;p.forEach(([x,,z],i)=>{const [u,,v]=p[(i+1)%p.length];a+=x*v-z*u});assert.ok(a<0,'espejo de espaldas '+id);agua[n]-=a/2;for(const [x,,z] of p)for(const [v,k] of [[x+128,'x'],[z+243,'z']])if(Math.abs(v/256-Math.round(v/256))<1e-6)hay(k,x,z)&&(bordes[n][k+Math.round(v/256)]??=[]).push(k==='x'?z:x)}
   if(m!=='follaje')for(const [x,y,z] of p)for(const [a,c,w] of vias){const u=c[0]-a[0],v=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));if(Math.hypot(x-a[0]-u*t,z-a[1]-v*t)<w-.2)malos.add(m+' '+id+' '+x.toFixed(0)+','+z.toFixed(0))}
  },rod(m,c,p,q){punto(p);punto(q);caras+=6},box(m,c,x,y,z){punto([x,y,z]);caras+=6}}
  for(const _ of H.dibujar(b,{id},n,d,altura,T,{follaje:{},estanque:{},corriente:{}}));(peso[id]??=[])[n]=caras
 }
}
assert.deepEqual([...malos],[],'sobre la calzada')
for(const n of [0,1,2])assert.ok(agua[n]>170000,`nivel ${n}: ${agua[n].toFixed(0)} m² de espejo`)
// En el borde de dos celdas el espejo llega por los dos lados: cada punto sale repetido.
for(const n of [0,1,2])for(const k in bordes[n]){const l=bordes[n][k],a=Math.min(...l),c=Math.max(...l);assert.ok(l.filter(v=>Math.abs(v-a)<.02).length>=2&&l.filter(v=>Math.abs(v-c)<.02).length>=2,'agua cortada en '+k)}
for(const l of D.humedal)for(const e of l.espejos){let m=0,c=0;const X=e.p.map(p=>p[0]),Z=e.p.map(p=>p[1]);for(let x=Math.min(...X);x<Math.max(...X);x+=7)for(let z=Math.min(...Z);z<Math.max(...Z);z+=7)if(H.mojado(x,z)===2){c++;if(Math.abs(altura(x,z)-e.f)>.3)m++}
 assert.ok(m<=c*.06,`espejo en ${e.p[0]}: ${m} de ${c} puntos del lecho fuera de cota`)}
for(const id in peso){assert.ok(peso[id][2]<21000,`${id} pesa ${peso[id][2]} caras de cerca`);assert.ok(peso[id][0]<700,`${id} pesa ${peso[id][0]} de lejos`)}
if(process.env.VER)console.table(peso)
console.log(`Jaboque: ${H.celdasJaboque.length} celdas, ${agua.map(a=>(a/1e4).toFixed(1)).join(', ')} hectáreas de espejo por nivel`)
