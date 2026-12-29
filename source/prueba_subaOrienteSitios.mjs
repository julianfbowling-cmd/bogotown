// Sitios del oriente de Suba: cada uno se dibuja en los tres niveles, sus edificios y cercas chocan, nada invade la calzada, las
// entradas quedan libres y ningún árbol nace dentro de una cancha, un edificio o los juegos.
//   node source/prueba_subaOrienteSitios.mjs        VER=1 muestra el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(String(r).split('?')[0],dist)))
const T=await import('../dist/three.module.min.js'),{altura}=await import('../dist/relieve.js'),B=await import('../dist/subaOrienteSitios.js'),D=await import('../dist/subaOrienteSitiosDatos.js'),{dentro,celdaDe}=await import('../dist/subaPiezas.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),en=sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/subaOrienteSitios\.js'\)/)?.[1].split(' ')??[]
assert.deepEqual([...en].sort(),B.celdasSitios,'celdas de subaOrienteSitios en sedes.js')
const leer=async id=>{const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1],...d[2]]){const r=p[3]?.map?p[3]:p[1];if(r)r.forEach((q,i)=>r[i]=[q[0]/10,q[1]/10])}for(const a of d[3]){a[0]/=10;a[1]/=10}return d}
const materiales=new Set(['solid','glass','paving','road','ladrilloFoto','concretoFoto','grass','cerca','old']),vias=[],muros=[],peso={},hecho={},ajenos=[]
for(const id of B.celdasSitios){
 const d=await leer(id);await B.prepararCelda(id)
 for(const v of d[0])if(!/servicio/.test(v[2]??''))for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])
 B.arboladoOnce(id,d);const n0=JSON.stringify(d);B.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id)
 for(const p of d[1]){if(!B.sustituye(p[0]))ajenos.push([p[0],p[3]]);if(D.vivienda.includes(p[0]))assert.equal(p[2],1,'sigue de oficina '+p[0])}
 for(const [x,z] of d[3]){for(const e of B.edificios)assert.ok(!dentro(e.p,x,z),'árbol en un edificio de '+e.colegio);for(const c of B.sitios)for(const q of c.canchas)assert.ok(!dentro(q[1],x,z),'árbol en una cancha de '+c.id);for(const [a,b] of D.parques.juegos)assert.ok(Math.hypot(a-x,b-z)>5,'árbol en los juegos')}
 B.murosInstitucionales(id,(x,z,w,h,a)=>{assert.ok([x,z,w,h,a].every(Number.isFinite),'choque sin medida en '+id);muros.push({x,z,w,h,a})})
 for(const n of [0,1,2]){let c=0;const punto=p=>assert.ok(p.every(Number.isFinite)&&p[1]>-9&&p[1]<60,`${id} nivel ${n}: ${p}`),toca=(x,z)=>{hecho[n+celdaDe([x,z])]=1},b={face(m,p){assert.ok(materiales.has(m),m);assert.ok(p.length===3||p.length===4);p.forEach(punto);c+=p.length-2;toca(p[0][0],p[0][2])},rod(m,k,p,q){punto(p);punto(q);c+=10},box(m,k,x,y,z){punto([x,y,z]);c+=12}}
  for(const _ of B.dibujar(b,{id},n,d,altura,T,{cerca:{}}));(peso[id]??=[])[n]=c}
}
for(const c of B.sitios)for(const n of [0,1,2])if(n||c.edificios.length>1)assert.ok(c.lindero.some(q=>hecho[n+celdaDe(q)]),c.id+' no se dibuja en el nivel '+n)
const aVia=(x,z)=>vias.reduce((m,[a,b,w,s])=>{const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1))),h=Math.hypot(x-a[0]-u*t,z-a[1]-v*t)-w;return h<m[0]?[h,s]:m},[1e9]),malos=new Set()
for(const e of B.edificios)for(const [i,a] of e.p.entries())for(const t of [0,.25,.5,.75]){const b=e.p[(i+1)%e.p.length],x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,[h,s]=aVia(x,z);if(h<.6)malos.add('edificio '+e.colegio+' '+s+' '+x.toFixed()+','+z.toFixed());for(const [id,r] of ajenos)if(dentro(r,x,z)&&[.8].every(f=>dentro(r,x+(e.p.reduce((q,p)=>q+p[0]/e.p.length,0)-x)*.12,z+(e.p.reduce((q,p)=>q+p[1]/e.p.length,0)-z)*.12)))malos.add('edificio '+e.colegio+' encima del predio '+id)}
for(const m of muros)for(const t of [-.5,-.25,0,.25,.5]){const x=m.x+Math.cos(m.a)*m.w*t,z=m.z+Math.sin(m.a)*m.w*t,[h,s]=aVia(x,z);if(h<.3)malos.add('choque '+s+' '+x.toFixed(1)+','+z.toFixed(1))}
assert.deepEqual([...malos],[],'invade')
// Cada puerta se cruza de la calle al patio.
for(const c of B.sitios)for(const [x,z] of c.puertas){
 for(const m of muros){const u=Math.cos(m.a),v=Math.sin(m.a),s=(x-m.x)*u+(z-m.z)*v,t=(z-m.z)*u-(x-m.x)*v;assert.ok(Math.abs(s)>m.w/2+.5||Math.abs(t)>m.h/2+.5,'entrada tapada en '+c.id+' por '+JSON.stringify(m))}
 for(const e of B.edificios)assert.ok(!dentro(e.p,x,z),'edificio en la entrada de '+c.id)
}
for(const id in peso){assert.ok(peso[id][2]<18000,`${id} pesa ${peso[id][2]} de cerca`);assert.ok(peso[id][0]<1500,`${id} pesa ${peso[id][0]} de lejos`)}
if(process.env.VER)console.table(peso)
console.log(`Oriente de Suba: ${B.sitios.length} sitios, ${B.edificios.length} edificios, ${muros.length} choques en ${B.celdasSitios.length} celdas`)
