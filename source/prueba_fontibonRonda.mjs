// Ronda del río, prados y patios de Fontibón: se dibuja en los tres niveles sólo en su zona, los buses quietos caben en el asfalto, chocan y no se
// encaraman unos en otros, ningún árbol nace en el agua, en un patio, en una calle o en una casa, y nada pisa la calzada.
//   node source/prueba_fontibonRonda.mjs        VER=1 muestra además el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(r,dist)))
const T=await import('../dist/three.module.min.js'),{altura}=await import('../dist/relieve.js'),B=await import('../dist/fontibonRonda.js'),D=await import('../dist/fontibonRondaDatos.js'),{dentro}=await import('../dist/almacenesMarcas.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),en=sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/fontibonRonda\.js'\)/)?.[1].split(' ')??[]
assert.deepEqual([...en].sort(),B.celdasRonda,'celdas de fontibonRonda en sedes.js: corre source/fontibon/registrar.mjs')
const mias=new Set(JSON.parse(await readFile(new URL('fontibon/celdas.json',import.meta.url))));for(const id of B.celdasRonda)assert.ok(mias.has(id),'celda ajena '+id)
const leer=async id=>{const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1],...d[2]]){const r=p[3]?.map?p[3]:p[1];if(r)r.forEach((q,i)=>r[i]=[q[0]/10,q[1]/10])}for(const a of d[3]){a[0]/=10;a[1]/=10}return d}
const seg=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return Math.hypot(x-a[0]-u*t,z-a[1]-v*t)}
const muros=[],peso={},malos=new Set();let nuevos=0,buses=[0,0,0]
for(const id of B.celdasRonda){
 const d=await leer(id),antes=new Set(d[3].map(a=>a.join()));B.arboladoOnce(id,d);const n0=JSON.stringify(d);B.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id)
 const agua=d[2].filter(z=>z[0]===3&&z[1].length>2).map(z=>z[1]),vias=d[0].filter(v=>v[1]>0&&!v[6]&&!/servicio/.test(v[2]??'')).flatMap(v=>v[3].slice(1).map((b,i)=>[v[3][i],b,v[0]/100]))
 for(const a of d[3]){const [x,z]=a;for(const p of agua)assert.ok(!dentro(p,x,z),'árbol en el agua '+[id,x,z]);for(const [p] of D.patios)assert.ok(!dentro(p,x,z),'árbol en un patio '+[x,z]);if(antes.has(a.join()))continue;nuevos++;for(const [p,q,w] of vias)assert.ok(seg(x,z,p,q)>w+1,'árbol en la calle '+[x,z]);for(const p of d[1])assert.ok(!dentro(p[3],x,z),'árbol en una casa '+[x,z])}
 B.murosInstitucionales(id,(x,z,w,h,a)=>{assert.ok([x,z,w,h,a].every(Number.isFinite));muros.push([x,z,w,h,a])})
 for(const n of [0,1,2]){let caras=0;const punto=p=>assert.ok(p.every(Number.isFinite)&&p[1]>-4&&p[1]<12,`${id} nivel ${n}: ${p}`)
  const b={face(m,p,c){assert.ok(m==='solid'||m==='road',m);assert.ok(c!==undefined);assert.ok(p.length===3||p.length===4);p.forEach(punto);caras++;if(m==='solid')buses[n]++;else for(const [x,,z] of p)for(const [a,q,w] of vias)if(seg(x,z,a,q)<w-.4)malos.add(id+' '+x.toFixed(0)+','+z.toFixed(0))},rod(){},box(){}}
  for(const _ of B.dibujar(b,{id},n,d,altura,T));(peso[id]??=[])[n]=caras}
}
assert.deepEqual([...malos],[],'patio sobre la calzada')
assert.ok(B.quietos.length>70,'faltan buses en el patio: '+B.quietos.length);assert.ok(nuevos>1500,'pocos árboles en la ronda: '+nuevos);assert.ok(buses.every(n=>n>500),'faltan buses en algún nivel: '+buses)
for(const [x,z,g] of B.quietos)for(const a of [-9,0,9])for(const o of [-1.3,1.3])assert.ok(dentro(D.patioTM,x+Math.cos(g)*a-Math.sin(g)*o,z+Math.sin(g)*a+Math.cos(g)*o),'bus fuera del patio '+[x,z])
// Ningún bus encima de otro: se muestrea el eje de cada uno contra el rectángulo de los demás.
for(const [i,p] of B.quietos.entries())for(const [j,q] of B.quietos.entries())if(i!==j)for(let a=-8.5;a<=8.5;a+=1){const x=p[0]+Math.cos(p[2])*a-q[0],z=p[1]+Math.sin(p[2])*a-q[1],u=x*Math.cos(q[2])+z*Math.sin(q[2]),v=-x*Math.sin(q[2])+z*Math.cos(q[2]);assert.ok(Math.abs(u)>9||Math.abs(v)>1.9,'buses encimados '+[p,q])}
assert.equal(muros.length,B.quietos.length+D.contenedores.length,'choques de buses y contenedores')
for(const id in peso){assert.ok(peso[id][2]<13000,`${id} pesa ${peso[id][2]}`);assert.ok(peso[id][0]<1200,`${id} pesa ${peso[id][0]} de lejos`)}
if(process.env.VER)console.table(peso)
console.log(`Ronda de Fontibón: ${B.celdasRonda.length} celdas, ${nuevos} árboles nuevos, ${B.quietos.length} buses quietos, ${D.patios.length} patios`)
