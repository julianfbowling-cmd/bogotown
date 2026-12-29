// San Cristóbal: cada sitio, estación y pilona se dibuja en los tres niveles, choca donde se ve, queda sobre el suelo, no invade la
// calzada, tiene su entrada libre y ningún árbol nace adentro; y el cable pasa por encima de las casas.
//   node source/prueba_sanCristobal.mjs        VER=1 muestra además el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(String(r).split('?')[0],dist)))
const T=await import('../dist/three.module.min.js'),{altura,cargarPagina}=await import('../dist/relieve.js'),P=await import('../dist/sanCristobal.js'),K=await import('../dist/cableSanCristobal.js'),{dentro}=await import('../dist/colegiosNorte.js'),{celdaDe}=await import('../dist/almacenesMarcas.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8'),lista=m=>(sedes.match(new RegExp("enCeldas\\('([^']+)'\\),\\(\\)=>import\\('\\./"+m+"\\.js'\\)"))?.[1].split(' ')??[]).sort()
assert.deepEqual(lista('sanCristobal'),P.celdasSanCristobal,'celdas de sanCristobal en sedes.js');assert.deepEqual(lista('cableSanCristobal'),K.celdasCable,'celdas del cable en sedes.js')
const cache=new Map(),leer=async id=>{if(!cache.has(id))cache.set(id,(async()=>{const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1],...d[2]]){const r=p[3]?.map?p[3]:p[1];if(r)r.forEach((q,i)=>r[i]=[q[0]/10,q[1]/10])}for(const a of d[3]){a[0]/=10;a[1]/=10}return d})());return cache.get(id)}
const vias=[],muros=[],vistos=new Set(),dibujado={},peso={},todas=[...new Set([...P.celdasSanCristobal,...K.celdasCable])],predios=new Set(),pisoBajo={}
const materiales=new Set(['solid','glass','road','paving','cement','ladrilloFoto','grass','old'])
for(const id of todas){const d=await leer(id);for(const p of d[1])predios.add(p[0]);const [i,j]=id.split('_').map(Number);for(const a of [-1,0,1])for(const b of [-1,0,1]){const e=await leer((i+a)+'_'+(j+b)).catch(()=>null);if(e)for(const v of e[0])if(!/servicio/i.test(v[2]??''))for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])}}
for(const e of K.estaciones)for(const p of e.predios)assert.ok(predios.has(p),'no existe el predio '+p)
for(const id in P.catastro)for(const p in P.catastro[id])assert.ok(predios.has(+p),'no existe el predio '+p)
for(const s of P.sitios)for(const p of s.quita)assert.ok(predios.has(p),'no existe el predio '+p+' de '+s.id)
for(const id of todas){
 const d=await leer(id)
 for(const M of [P,K]){
  if(!(M===P?P.celdasSanCristobal:K.celdasCable).includes(id))continue
  await M.prepararCelda(id);M.arboladoOnce(id,d);const n0=JSON.stringify(d);M.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id)
  M.murosInstitucionales(id,(x,z,w,h,a)=>{assert.ok([x,z,w,h,a].every(Number.isFinite),'choque sin medida en '+id);assert.equal(celdaDe([x,z]),id,'choque de otra celda');muros.push({x,z,w,h,a,id})})
  for(const n of [0,1,2]){
   let caras=0,turno=0,mayor=0;const punto=p=>{assert.ok(p.every(Number.isFinite)&&p[1]>-20&&p[1]<42,`${id} nivel ${n}: ${p}`);const k=n+celdaDe([p[0],p[2]]);dibujado[k]=1}
   const cuenta=q=>{caras+=q;turno+=q},b={face(m,p){assert.ok(materiales.has(m),m);assert.ok(p.length===3||p.length===4,id);p.forEach(punto);cuenta(p.length-2)},rod(m,c,p,q,r,s,N=6){punto(p);punto(q);assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>1e-4,'barra nula');cuenta(N*2)},box(m,c,x,y,z){punto([x,y,z]);cuenta(12)}}
   for(const _ of M.dibujar(b,{id},n,d,altura,T,{})){mayor=Math.max(mayor,turno);turno=0}
   assert.ok(Math.max(mayor,turno)<2600,`${id} nivel ${n}: turno de ${mayor} caras`);(peso[id]??=[0,0,0])[n]+=caras
  }
 }
 for(const p of d[1])if(P.sustituye(p[0]))vistos.add(p[0])
 for(const [x,z] of d[3]){for(const e of P.edificios)assert.ok(!dentro(e.p,x,z),'árbol en un edificio de '+e.colegio);for(const s of P.sitios)for(const q of s.canchas)assert.ok(!dentro(q[1],x,z),'árbol en una cancha de '+s.id);assert.ok(P.alzaPista(x,z)<.01,'árbol en la pista')}
}
assert.equal(vistos.size,P.edificios.length,'edificios sin celda')
for(const c of P.sitios)for(const n of [0,1,2])assert.ok(c.lindero.some(q=>dibujado[n+celdaDe(q)]),`${c.id} no se dibuja en el nivel ${n}`)
const aVia=(x,z)=>vias.reduce((m,[a,b,w,s])=>{if(Math.min(a[0],b[0])-30>x||Math.max(a[0],b[0])+30<x||Math.min(a[1],b[1])-30>z||Math.max(a[1],b[1])+30<z)return m;const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1))),h=Math.hypot(x-a[0]-u*t,z-a[1]-v*t)-w;return h<m[0]?[h,s]:m},[1e9])
const malos=[]
for(const e of P.edificios)for(const [i,a] of e.p.entries())for(const t of [0,.25,.5,.75]){const b=e.p[(i+1)%e.p.length],x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,[h,s]=aVia(x,z);if(h<.6)malos.push(['edificio',e.colegio,s,x.toFixed(0),z.toFixed(0),h.toFixed(1)].join(' '))}
for(const m of muros)for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){const c=Math.cos(m.a),q=Math.sin(m.a),x=m.x+c*m.w*u-q*m.h*v,z=m.z+q*m.w*u+c*m.h*v,[h,s]=aVia(x,z);if(h<.3)malos.push(['choque',m.id,s,x.toFixed(0),z.toFixed(0),h.toFixed(1)].join(' '))}
for(const l of P.rocas.values())for(const [x,z] of l){const [h,s]=aVia(x,z);if(h<1)malos.push('piedra en '+s+' '+x.toFixed(0)+','+z.toFixed(0))}
assert.deepEqual([...new Set(malos)],[],'invade la calzada')
for(const [c,q] of K.plazoletas)for(const [i,a] of q.entries())for(const t of [0,.5]){const b=q[(i+1)%q.length],p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],[h,s]=aVia(...p);assert.ok(h>.2,`plazoleta de ${c} sobre ${s} en ${p.map(v=>v.toFixed(0))}`)}
const libre=(x,z,m)=>!muros.some(r=>{const c=Math.cos(r.a),s=Math.sin(r.a);return Math.abs((x-r.x)*c+(z-r.z)*s)<r.w/2+m&&Math.abs((z-r.z)*c-(x-r.x)*s)<r.h/2+m})&&!P.edificios.some(e=>dentro(e.p,x,z))
// Caminos que deben quedar abiertos: entrar al velódromo por la recta, pasar bajo cada estación y llegar a las iglesias y los parques.
const caminos={velodromo:[[1727,12066],[1700,12080],[1672,12090]],...Object.fromEntries(K.estaciones.map(e=>[e.nombre,[e.m.p(0,-e.ancho/2-3),e.m.p(0,e.ancho/2+3)]])),javier:[[1770,11174],[1766,11166]],felicidad:[[1990,11930],[1978,11922]]}
for(const [k,l] of Object.entries(caminos))for(let i=1;i<l.length;i++)for(let t=0;t<=1;t+=.02){const x=l[i-1][0]+(l[i][0]-l[i-1][0])*t,z=l[i-1][1]+(l[i][1]-l[i-1][1])*t;assert.ok(libre(x,z,.35),`${k}: paso tapado en ${x.toFixed(1)},${z.toFixed(1)}`)}
// Ninguna pilona sale por el techo de una casa.
for(const [x,z,,,p] of K.linea)if(p)for(const c of new Set([-40,0,40].flatMap(u=>[-40,0,40].map(v=>celdaDe([x+u,z+v])))))for(const e of (await leer(c))[1])if(!K.sustituye(e[0]))for(const [u,v] of [[0,0],[-1,-1],[1,-1],[1,1],[-1,1]])assert.ok(!dentro(e[3],x+u*.8,z+v*.8),`pilona dentro del predio ${e[0]} en ${x},${z}`)
// El peralte sube sin escalones y su borde alto está cerrado.
for(let a=0;a<6.28;a+=.05)for(let r=20,h=0;r<130;r+=.5){const x=1670+r*Math.cos(a),z=12090+r*Math.sin(a),y=P.alzaPista(x,z);if(y-h>.3)assert.fail('escalón en la pista '+[x,z]);if(h>.9&&!y)assert.ok(!libre(x,z,.8),'borde alto abierto en '+[x.toFixed(0),z.toFixed(0)]);h=y}
// Entre pilonas el cable, con la cabina colgando 3,6 m, libra siete metros sobre el terreno.
for(let i=1;i<K.linea.length;i++){const a=K.linea[i-1],b=K.linea[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),f=Math.min(4,l*l*.000085);for(let t=0;t<=1;t+=.05){const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;await cargarPagina(x,z);const y=a[3]+(b[3]-a[3])*t-4*f*t*(1-t)-altura(x,z);assert.ok(y>10.6,`cable bajo en ${x.toFixed(0)},${z.toFixed(0)}: ${y.toFixed(1)}`)}}
for(const id in peso)assert.ok(peso[id][2]<34000&&peso[id][0]<3600,`${id} pesa ${peso[id]}`)
if(process.env.VER)console.table(peso)
console.log(`San Cristóbal: ${P.sitios.length} sitios, ${P.edificios.length} edificios, ${K.linea.filter(p=>p[4]).length} pilonas, ${muros.length} choques en ${todas.length} celdas`)
