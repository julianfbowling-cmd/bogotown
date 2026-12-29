// Santa Fe: lugares sueltos, casas de las calles comerciales y su gente. Cada sitio se dibuja en los tres niveles, está sobre el suelo,
// choca donde se ve y no invade la calzada; nadie queda parado dentro de un muro ni en la vía; y los tableros no se repiten.
//   node source/prueba_santafeLugares.mjs [carpeta dist]
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const dist=process.argv[2]?pathToFileURL(process.argv[2]+'/'):new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(r,dist)))
const de=m=>import(new URL(m+'.js',dist)),T=await de('three.module.min'),{altura}=await de('relieve'),M=await de('santafeLugares'),C=await de('santafeCementerio'),G=await de('santafeGente'),K=await de('casasSantafe'),{celdasCasas}=await de('casasIndice')
const {hypot,cos,sin,abs}=Math,celdaDe=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256)
const sedes=await readFile(new URL('sedes.js',dist),'utf8');assert.deepEqual(sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/santafeLugares\.js'\)/)?.[1].split(' '),M.celdasLugares,'celdas en sedes.js')
const leer=async id=>{const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist)).catch(()=>readFile(new URL('ciudad/'+id+'.bin',dist))).catch(()=>readFile(new URL('ciudad/norte/'+id+'.bin',dist)))));for(const p of [...d[0],...d[1],...d[2]]){const r=p[3]?.map?p[3]:p[1];if(r)r.forEach((q,i)=>r[i]=[q[0]/10,q[1]/10])}for(const a of d[3]){a[0]/=10;a[1]/=10}return d}
const vias=[],muros=[],dibujado={},peso={},hechas=new Set(),predios=new Set()
const traer=async id=>{if(hechas.has(id))return;hechas.add(id);let d;try{d=await leer(id)}catch{return}for(const v of d[0])for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]]);return d}
for(const id of M.celdasLugares){
 const d=await traer(id);for(const p of d[1])if(M.sustituye(p[0]))predios.add(p[0])
 M.arboladoOnce(id,d);const antes=JSON.stringify(d);M.arboladoOnce(id,d);assert.equal(JSON.stringify(d),antes,'dos veces '+id)
 M.murosInstitucionales(id,(x,z,w,h,a)=>{assert.ok([x,z,w,h,a].every(Number.isFinite),'choque sin medida '+id);muros.push({x,z,w,h,a})})
 for(const n of [0,1,2]){let c=0
  const punto=p=>{assert.ok(p.every(Number.isFinite)&&p[1]>-5&&p[1]<24,`${id} nivel ${n}: ${p}`);dibujado[n+'_'+Math.round(p[0]/6)+'_'+Math.round(p[2]/6)]=1}
  const b={face(m,p){assert.ok(['solid','glass','ladrilloFoto','concretoFoto','pavers','old'].includes(m),m);p.forEach(punto);c+=p.length-2},rod(m,k,p,q){punto(p);punto(q);c+=10},box(m,k,x,y,z){punto([x,y,z]);c+=12}}
  for(const _ of M.dibujar(b,{id},n,d,altura,T));(peso[id]??=[])[n]=c}
}
assert.equal(predios.size,2,'predios que se reemplazan')
const cerca=(n,x,z)=>[-1,0,1].some(i=>[-1,0,1].some(j=>dibujado[n+'_'+(Math.round(x/6)+i)+'_'+(Math.round(z/6)+j)]))
for(const [nombre,x,z] of [['La Rebeca',1435.9,7339],['terrazas',1684,7355],['iglesia',1866,6462],['San Martín',1441,6486],['tenis',1438,5654],['arenera',1775.4,5824],['mapa',1812.5,5884.5]])for(const n of [0,1,2])assert.ok(cerca(n,x,z),`${nombre} no se dibuja en el nivel ${n}`)
for(const id of C.celdasCementerio){await traer(id);C.murosInstitucionales(id,(x,z,w,h,a)=>muros.push({x,z,w,h,a,c:1}))}
for(const q of G.genteSantafe)await traer(celdaDe(q.x,q.z))
const aVia=(x,z)=>vias.reduce((m,[a,b,w,s])=>{if(abs(a[0]-x)>300||abs(a[1]-z)>300)return m;const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1))),h=hypot(x-a[0]-u*t,z-a[1]-v*t)-w;return h<m[0]?[h,s]:m},[1e9])
const malos=new Set();for(const m of muros)if(!m.c)for(const t of [-.5,0,.5]){const x=m.x+cos(m.a)*m.w*t,z=m.z+sin(m.a)*m.w*t,[h,n]=aVia(x,z);if(h<.2)malos.add([n,x.toFixed(0),z.toFixed(0),h.toFixed(1)].join(' '))}
assert.deepEqual([...malos],[],'invade la calzada')
const tapa=(x,z,r=.25)=>muros.find(m=>{const c=cos(m.a),e=sin(m.a),s=(x-m.x)*c+(z-m.z)*e,o=(z-m.z)*c-(x-m.x)*e;return abs(s)<m.w/2+r&&abs(o)<m.h/2+r})
for(const q of G.genteSantafe){const [x,z,X,Z]=q.ruta??[q.x,q.z,q.x,q.z];for(let t=0;t<=1;t+=q.ruta?.05:1){const a=x+(X-x)*t,c=z+(Z-z)*t;assert.ok(hypot(a-1435.9,c-7339)>8.2&&hypot(a-1812.5,c-5884.5)>10,'persona dentro del agua '+[a,c]);assert.ok(!tapa(a,c),'persona contra un muro '+[a.toFixed(1),c.toFixed(1)]);// Bajo el Bicentenario la 26 va por el túnel.
 if(!(a>1655&&a<1800&&c>7325&&c<7405))assert.ok(aVia(a,c)[0]>.3,'persona en la vía '+[a.toFixed(1),c.toFixed(1),aVia(a,c)])}}
// Paso libre: a la cancha de La Perseverancia, alrededor de La Rebeca y entre las canchas de tenis.
for(const l of [[[1844,6499],[1843.6,6490]],[[1424,7352],[1446,7352],[1450,7336]]])for(let i=1;i<l.length;i++)for(let t=0;t<=1;t+=.05){const x=l[i-1][0]+(l[i][0]-l[i-1][0])*t,z=l[i-1][1]+(l[i][1]-l[i-1][1])*t;assert.ok(!tapa(x,z,.35),'paso tapado '+[x.toFixed(1),z.toFixed(1)])}
// Casas: cada celda con su receta, todo tablero se puede escribir y todo oficio de una calle existe.
for(const [c,r] of [['7_28','sfMacarena'],['7_26','sfPerseverancia'],['8_29','sfBosque'],['8_24','sfMerced'],['8_21','sfPardo']])assert.equal(celdasCasas.get(c)?.[1],r,'receta de '+c)
for(const k in K.callesSantafe)for(const r of K.callesSantafe[k].rubros.split(' ')){assert.ok(K.oficiosSantafe[r],'oficio sin vitrina '+r);for(const t of K.oficiosSantafe[r][1])assert.ok(K.palabra(t).trazos.length>=t.length,'tablero '+t)}
if(process.env.VER)console.table(peso)
for(const id in peso)assert.ok(peso[id][2]<16000&&peso[id][0]<900,id+' pesa '+peso[id])
console.log(`Santa Fe: ${muros.length} choques, ${G.genteSantafe.length} personas y ${G.puestosSantafe.length} puestos`)
