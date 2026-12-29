// Sitios de Fontibón y Modelia: cada uno se dibuja en los tres niveles, choca y queda sobre el suelo, nada invade la calzada, ningún árbol
// nace dentro de un edificio, un sendero o los rieles, y las torres y porterías corregidas quedan como vivienda y de un piso.
//   node source/prueba_fontibonSitios.mjs        VER=1 muestra además el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(r,dist)))
const T=await import('../dist/three.module.min.js'),{altura}=await import('../dist/relieve.js'),B=await import('../dist/fontibonSitios.js'),D=await import('../dist/fontibonSitiosDatos.js'),{celdaDe,dentro}=await import('../dist/almacenesMarcas.js'),{centro}=await import('../dist/nacional.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),en=sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/fontibonSitios\.js'\)/)?.[1].split(' ')??[]
assert.deepEqual([...en].sort(),B.celdasSitios,'celdas de fontibonSitios en sedes.js: corre source/fontibon/registrar.mjs')
const mias=new Set(JSON.parse(await readFile(new URL('fontibon/celdas.json',import.meta.url))));for(const id of B.celdasSitios)assert.ok(mias.has(id),'celda ajena '+id)
const leer=async id=>{const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1],...d[2]]){const r=p[3]?.map?p[3]:p[1];if(r)r.forEach((q,i)=>r[i]=[q[0]/10,q[1]/10])}for(const a of d[3]){a[0]/=10;a[1]/=10}return d}
const cuerpos=Object.entries(D.predios).filter(([,p])=>p).map(([id,p])=>[+id,p]),torres=new Set(Object.values(D.torres).flat()),porterias=new Set(Object.values(D.porterias).flat())
const vias=[],muros=[],vistos=new Set(),hecho={},peso={},materiales=new Set(['solid','glass','road','paving','ladrilloFoto','grass','steel','urbano'])
let bien=0,bajas=0,arboles=0
for(const id of B.celdasSitios){
 const d=await leer(id);await B.prepararCelda(id);for(const v of d[0])if(!v[6]&&!/servicio/.test(v[2]??''))for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2],id])
 B.arboladoOnce(id,d);const n0=JSON.stringify(d);B.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id)
 for(const p of d[1]){if(B.sustituye(p[0]))vistos.add(p[0]);if(torres.has(p[0])){assert.equal(p[2],1,'torre sin vestir '+p[0]);bien++}if(porterias.has(p[0])){assert.equal(p[1],1,'portería alta '+p[0]);bajas++}}
 for(const [x,z] of d[3]){arboles++;for(const [q,p] of cuerpos)assert.ok(!dentro(p,x,z),'árbol dentro de '+q)}
 B.murosInstitucionales(id,(x,z,w,h,a)=>{assert.ok([x,z,w,h,a].every(Number.isFinite),'choque sin medida en '+id);muros.push({x,z,w,h,a,id})})
 for(const n of [0,1,2]){
  let caras=0;const punto=p=>{assert.ok(p.every(Number.isFinite)&&p[1]>-9&&p[1]<30,`${id} nivel ${n}: ${p}`)}
  const alto=(x,z,y)=>{for(const [q,p] of cuerpos){if(Math.abs(p[0][0]-x)>150||Math.abs(p[0][1]-z)>150)continue;if(dentro(p.map(c=>{const o=centro(p);return [o[0]+(c[0]-o[0])*1.04,o[1]+(c[1]-o[1])*1.04]}),x,z)){const e=hecho[q+'/'+n]??=[1e9,-1e9,0];e[0]=Math.min(e[0],y);e[1]=Math.max(e[1],y);e[2]++}}}
  const b={face(m,p,c){assert.ok(materiales.has(m),m);assert.ok(c!==undefined&&c!==null,'cara sin color en '+id);assert.ok(p.length===3||p.length===4,id);p.forEach(punto);caras++;alto(p[0][0],p[0][2],p[0][1])},rod(m,c,p,q){punto(p);punto(q);caras+=6},box(m,c,x,y,z){punto([x,y,z]);caras+=6}}
  for(const _ of B.dibujar(b,{id},n,d,altura,T,{}));(peso[id]??=[])[n]=caras
 }
}
assert.equal(vistos.size,cuerpos.length,'cuerpos sin celda');assert.equal(bien,torres.size,'torres que ya no están');assert.equal(bajas,porterias.size,'porterías que ya no están')
// Cada cuerpo tiene pared desde el suelo y cubierta, en los tres niveles.
for(const [q] of cuerpos)for(const n of [0,1,2]){const e=hecho[q+'/'+n];assert.ok(e&&e[2]>3,`${q} no se dibuja en el nivel ${n}`);assert.ok(e[0]<.3,`${q} flota en el nivel ${n}: ${e[0].toFixed(1)}`);assert.ok(e[1]>2.4,`${q} sin alto en el nivel ${n}`)}
const aVia=(x,z)=>vias.reduce((m,[a,b,w,s])=>{if(Math.abs(a[0]-x)>400||Math.abs(a[1]-z)>400)return m;const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1))),h=Math.hypot(x-a[0]-u*t,z-a[1]-v*t)-w;return h<m[0]?[h,s]:m},[1e9])
const malos=[]
for(const [q,p] of cuerpos)for(const [i,a] of p.entries())for(const t of [0,.25,.5,.75]){const b=p[(i+1)%p.length],x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,[h,s]=aVia(x,z);if(h<.3)malos.push(['cuerpo',q,s,x.toFixed(0),z.toFixed(0),h.toFixed(1)].join(' '))}
for(const m of muros)for(const t of [-.5,0,.5]){const x=m.x+Math.cos(m.a)*m.w*t,z=m.z+Math.sin(m.a)*m.w*t,[h,s]=aVia(x,z);if(h<0)malos.push(['choque',m.id,s,x.toFixed(0),z.toFixed(0),h.toFixed(1)].join(' '))}
assert.deepEqual([...new Set(malos)],[],'invade la calzada')
// Entradas libres: portada y paso del cementerio, atrio de San José, y frente de la plaza de mercado.
for(const [x,z] of [[-9080.2,3770.5],[-9072,3752],[-9065.4,3736],[-8222.3,3702.4],[-8290,4860],[-8178,3690]]){
 for(const m of muros){const u=Math.cos(m.a),v=Math.sin(m.a),s=(x-m.x)*u+(z-m.z)*v,t=(z-m.z)*u-(x-m.x)*v;assert.ok(Math.abs(s)>m.w/2+.6||Math.abs(t)>m.h/2+.6,'paso tapado '+[x,z]+' por '+JSON.stringify(m))}
 for(const [q,p] of cuerpos)assert.ok(!dentro(p,x,z),'paso tapado por '+q+' '+[x,z])
}
for(const l of B.pasos.values())for(const [q,w] of l)for(const [x,z] of q){const [h,s]=aVia(x,z);assert.ok(h>w/2-.3,'sendero en la calzada '+[s,x,z,h.toFixed(1)])}
for(const [x,z] of B.muebles){const [h,s]=aVia(x,z);assert.ok(h>4,'juego o banca junto a la calzada '+[s,x,z,h.toFixed(1)]);for(const [q,p] of cuerpos)assert.ok(!dentro(p,x,z),'juego o banca dentro de '+q)}
// Los rieles van por el separador: cruzan calles, pero nunca corren a lo largo de una calzada.
const largos=[];for(const l of D.rieles)for(let i=1;i<l.length;i++){const [A,C]=[l[i-1],l[i]],L=Math.hypot(C[0]-A[0],C[1]-A[1]);for(let s=5;s<L;s+=10){const x=A[0]+(C[0]-A[0])*s/L,z=A[1]+(C[1]-A[1])*s/L;for(const [a,b,w,n] of vias){if(Math.abs(a[0]-x)>400||Math.abs(a[1]-z)>400)continue;const u=b[0]-a[0],v=b[1]-a[1],U=Math.hypot(u,v)||1,t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(U*U)));if(U>12&&Math.abs(u*(C[0]-A[0])+v*(C[1]-A[1]))/U/L>.9&&Math.hypot(x-a[0]-u*t,z-a[1]-v*t)<w+.7)largos.push([n,x.toFixed(0),z.toFixed(0)].join(' '))}}}
assert.deepEqual([...new Set(largos)],[],'rieles a lo largo de la calzada')
for(const id in peso){assert.ok(peso[id][2]<16000,`${id} pesa ${peso[id][2]} caras de cerca`);assert.ok(peso[id][0]<1500,`${id} pesa ${peso[id][0]} caras de lejos`)}
if(process.env.VER)console.table(peso)
console.log(`Sitios de Fontibón: ${cuerpos.length} cuerpos, ${torres.size} torres y ${porterias.size} porterías corregidas, ${muros.length} choques en ${B.celdasSitios.length} celdas`)
