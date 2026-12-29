// Barrios de la Calle 80: cada sitio se dibuja en los tres niveles, posado en el suelo y sin pisar la calzada; los lotes
// rehechos quitan el bloque viejo; las torres de apartamentos no salen de oficina; y casetas, buses y bolardos dejan libre la vía.
//   node source/prueba_calle80Barrios.mjs        VER=1 muestra además el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(r,dist)))
const T=await import('../dist/three.module.min.js'),{altura}=await import('../dist/relieve.js'),B=await import('../dist/calle80Barrios.js'),D=await import('../dist/calle80BarriosDatos.js'),{dentro}=await import('../dist/almacenesMarcas.js'),G=await import('../dist/calle80Gente.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),en=sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/calle80Barrios\.js'\)/)?.[1].split(' ')??[]
assert.deepEqual([...en].sort(),B.celdasBarrios,'celdas de calle80Barrios en sedes.js')
const leer=async id=>{for(const c of ['urbana/','norte/',''])try{const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/'+c+id+'.bin',dist))));for(const p of [...d[0],...d[1],...d[2]]){const r=p[3]?.map?p[3]:p[1];if(r)r.forEach((q,i)=>r[i]=[q[0]/10,q[1]/10])}for(const a of d[3]){a[0]/=10;a[1]/=10}return d}catch(e){if(e.code!=='ENOENT')throw e}}
const materiales=new Set(['solid','glass','ladrilloFoto','carpinteria-calle','road','grass']),vias=[],peso={},cima={},pie={},predios=[],vistos=new Set(),quitados=new Set(),malos=new Set(),muros=[]
for(const id of B.celdasBarrios){
 const d=await leer(id),antes=new Set(d[1].map(p=>p[0]));await B.prepararCelda(id);B.arboladoOnce(id,d);const n0=JSON.stringify(d);B.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id)
 for(const v of d[0])if(v[1]>0&&!v[6]&&!/servicio/.test(v[2]??''))for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])
 for(const q of D.quita)if(antes.has(q)){quitados.add(q);assert.ok(!d[1].some(p=>p[0]===q),'sigue el bloque '+q)}
 for(const p of d[1]){vistos.add(p[0]);if(D.vivienda.includes(p[0]))assert.equal(p[2],1,'oficina '+p[0]);if(D.casetas.includes(p[0]))assert.equal(p[1],1);predios.push(p)}
 B.murosInstitucionales(id,(x,z,w,h,a)=>muros.push([x,z,w,h,a]))
 for(const n of [0,1,2]){
  let caras=0;const punto=p=>assert.ok(p.every(Number.isFinite)&&p[1]>-14&&p[1]<40,`${id} nivel ${n}: ${p}`)
  const anota=p=>{const s=B.sitios.find(s=>dentro(s.p,p[0],p[2]));if(s){const k=n+s.n,y=p[1]+altura(p[0],p[2]);cima[k]=Math.max(cima[k]??-1e9,y);pie[k]=Math.min(pie[k]??1e9,p[1])}}
  const b={face(m,p){assert.ok(materiales.has(m),m);assert.ok(p.length===3||p.length===4);p.forEach(punto);const x=p.reduce((s,q)=>s+q[0]/p.length,0),z=p.reduce((s,q)=>s+q[2]/p.length,0);for(const q of p)anota([q[0]*.9+x*.1,q[1],q[2]*.9+z*.1]);caras++},rod(m,c,p,q){punto(p);punto(q);caras+=6},box(m,c,x,y,z){punto([x,y,z]);caras+=6}}
  for(const _ of B.dibujar(b,{id},n,d,altura,T,{'carpinteria-calle':{}}));(peso[id]??=[])[n]=caras
 }
}
for(const q of D.quita)assert.ok(quitados.has(q),'no estaba '+q)
for(const q of [...D.vivienda.filter(q=>!D.quita.includes(q)),...B.sitios.map(s=>s.id),...B.nuevos.map(q=>q[0])])assert.ok(vistos.has(q),'falta '+q)
for(const s of B.sitios)for(const n of [0,1,2]){const c=s.p.reduce(([a,b],[x,z])=>[a+x/s.p.length,b+z/s.p.length],[0,0]),y=altura(...c);assert.ok(cima[n+s.n]>y+2.3,`${s.n} no se levanta en el nivel ${n}`);assert.ok(pie[n+s.n]<.25,`${s.n} flota en el nivel ${n}: ${pie[n+s.n]}`)}
const aVia=(x,z)=>vias.reduce((m,[a,b,w,s])=>{if(Math.abs(a[0]-x)>400||Math.abs(a[1]-z)>400)return m;const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1))),h=Math.hypot(x-a[0]-u*t,z-a[1]-v*t)-w;return h<m[0]?[h,s]:m},[1e9])
const borde=(p,g,que)=>{for(const [i,a] of p.entries())for(const t of [0,.25,.5,.75]){const b=p[(i+1)%p.length],x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,[h,s]=aVia(x,z);if(h<g)malos.add([que,s,x.toFixed(0),z.toFixed(0),h.toFixed(1)].join(' '))}}
for(const s of B.sitios)borde(s.p,.8,s.n);for(const q of B.nuevos)borde(q[3],.8,'bloque '+q[0]);for(const [,,p] of D.suelos)borde(p,1,'suelo')
for(const [x,z] of B.buses)for(const [u,v] of [[-6,0],[6,0]]){const [h]=aVia(x+u,z+v);if(h<1)malos.add('bus '+x)}
for(const c of B.casetasTv){for(const o of [-1.5,0,1.2]){const [h]=aVia(c.x,c.z);if(h<1.5)malos.add('caseta '+[c.x,c.z])}if(predios.some(p=>dentro(p[3],c.x,c.z)))malos.add('caseta en un predio '+[c.x.toFixed(0),c.z.toFixed(0)])}
for(const q of G.gente80)for(const t of q.ruta?[0,.25,.5,.75,1]:[0]){const x=q.ruta?q.ruta[0]+(q.ruta[2]-q.ruta[0])*t:q.x,z=q.ruta?q.ruta[1]+(q.ruta[3]-q.ruta[1])*t:q.z;if(aVia(x,z)[0]<.4)malos.add('persona en la calzada '+[x,z]);if(predios.some(p=>dentro(p[3],x,z)))malos.add('persona en un predio '+[x,z])}
for(const q of G.puestos80)if(aVia(q.x,q.z)[0]<.5||predios.some(p=>dentro(p[3],q.x,q.z)))malos.add('puesto '+[q.x,q.z])
for(const [x,z] of B.bolardos){const [h]=aVia(x,z);if(h<.12)malos.add('bolardo '+[x.toFixed(0),z.toFixed(0),h.toFixed(2)])}
assert.deepEqual([...malos],[],'fuera de sitio')
// Un edificio nuevo no se monta sobre otro que se queda.
for(const q of [...B.nuevos.map(q=>[q[0],q[3]]),...B.sitios.map(s=>[s.id,s.p])]){const c=q[1].reduce(([a,b],[x,z])=>[a+x/q[1].length,b+z/q[1].length],[0,0]);for(const p of predios)if(p[0]!==q[0]&&(dentro(p[3],...c)||p[3].some(e=>dentro(q[1],e[0]+(c[0]-e[0])*.12,e[1]+(c[1]-e[1])*.12)&&q[1].reduce((m,a,i)=>Math.min(m,Math.hypot(a[0]-e[0],a[1]-e[1])),9)>2.5&&dentro(q[1],...e))))malos.add(`${q[0]} sobre ${p[0]} en ${c.map(v=>v.toFixed(0))}`)}
assert.deepEqual([...malos],[],'edificios encimados')
for(const id in peso){assert.ok(peso[id][2]<16000,`${id} pesa ${peso[id][2]} caras de cerca`);assert.ok(peso[id][0]<1600,`${id} pesa ${peso[id][0]} de lejos`)}
if(process.env.VER)console.table(peso)
console.log(`Barrios de la 80: ${B.sitios.length} sitios, ${B.nuevos.length} edificios rehechos, ${D.vivienda.length} torres de vivienda, ${B.casetasTv.length} casetas, ${B.buses.length} buses, ${B.bolardos.length} bolardos, ${muros.length} choques, ${G.gente80.length} personas y ${G.puestos80.length} puestos`)
