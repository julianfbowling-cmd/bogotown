// Cementerio Central y vecinos: se dibuja en los tres niveles, choca donde se ve, no invade la calzada, ningún árbol nace en una
// tumba, y desde la 26 se llega a pie por la portada hasta la capilla y por las calles de los mausoleos.
//   node source/prueba_santafeCementerio.mjs [carpeta dist]
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const dist=process.argv[2]?pathToFileURL(process.argv[2]+'/'):new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(r,dist)))
const T=await import(new URL('three.module.min.js',dist)),{altura}=await import(new URL('relieve.js',dist)),M=await import(new URL('santafeCementerio.js',dist)),D=await import(new URL('santafeCementerioDatos.js',dist))
const {hypot,cos,sin,abs}=Math,celdaDe=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256)
const sedes=await readFile(new URL('sedes.js',dist),'utf8');assert.deepEqual(sedes.match(/enCeldas\('([^']+)'\),\(\)=>import\('\.\/santafeCementerio\.js'\)/)?.[1].split(' '),M.celdasCementerio,'celdas en sedes.js')
// Todo lo que se dibuja o choca tiene su celda en la lista.
const mias=new Set(M.celdasCementerio);for(const [x,z] of D.filas)assert.ok(mias.has(celdaDe(x,z)),'fila sin celda '+[x,z])
const leer=async id=>{const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist)).catch(()=>readFile(new URL('ciudad/'+id+'.bin',dist))).catch(()=>readFile(new URL('ciudad/norte/'+id+'.bin',dist)))));for(const p of [...d[0],...d[1],...d[2]]){const r=p[3]?.map?p[3]:p[1];if(r)r.forEach((q,i)=>r[i]=[q[0]/10,q[1]/10])}for(const a of d[3]){a[0]/=10;a[1]/=10}return d}
const torre=[0,0,0],vias=[],muros=[],arboles=[],peso={},dibujado={}
for(const id of M.celdasCementerio){
 const d=await leer(id);for(const v of d[0])if(v[1]<3)for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])
 M.arboladoOnce(id,d);const antes=JSON.stringify(d);M.arboladoOnce(id,d);assert.equal(JSON.stringify(d),antes,'dos veces '+id)
 for(const p of d[1])assert.ok(!M.enSitio(...p[3].reduce(([a,b],[x,z])=>[a+x/p[3].length,b+z/p[3].length],[0,0])),'predio viejo dentro del cementerio '+p[0])
 for(const a of d[3])if(M.enSitio(a[0],a[1]))arboles.push(a)
 M.murosInstitucionales(id,(x,z,w,h,a)=>{assert.ok([x,z,w,h,a].every(Number.isFinite),'choque sin medida '+id);muros.push({x,z,w,h,a})})
 for(const n of [0,1,2]){let c=0
  const punto=p=>{assert.ok(p.every(Number.isFinite)&&p[1]>-4&&p[1]<24,`${id} nivel ${n}: ${p}`);dibujado[n+'_'+Math.round(p[0]/8)+'_'+Math.round(p[2]/8)]=1;if(hypot(p[0]-857,p[2]-7158)<18)torre[n]=Math.max(torre[n],p[1])}
  const b={face(m,p){assert.ok(['solid','glass','ladrilloFoto','concretoFoto','pavers'].includes(m),m);p.forEach(punto);c+=p.length-2},rod(m,k,p,q){punto(p);punto(q);c+=12},box(){c+=12}}
  for(const _ of M.dibujar(b,{id},n,d,altura,T));(peso[id]??=[])[n]=c}
}
const cerca=(n,x,z)=>[-1,0,1].some(i=>[-1,0,1].some(j=>dibujado[n+'_'+(Math.round(x/8)+i)+'_'+(Math.round(z/8)+j)]))
for(const [nombre,x,z] of [['portada',929,7029],['capilla',857,7158],['galería norte',780,7030],['galería oriental',980,7225],['columbario',690,6972],['monolito',594,6941],['jinete',535,6822],['tarima',397,6984],['elipse',822,7110]])for(const n of [0,1,2])assert.ok(cerca(n,x,z),`${nombre} no se dibuja en el nivel ${n}`)
assert.ok(torre.every(y=>y>10),'la capilla no asoma sobre las galerías '+torre)
const aVia=(x,z)=>vias.reduce((m,[a,b,w,s])=>{const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1))),h=hypot(x-a[0]-u*t,z-a[1]-v*t)-w;return h<m[0]?[h,s]:m},[1e9])
const malos=new Set();for(const m of muros)for(const t of [-.5,-.25,0,.25,.5])for(const s of [-.5,.5]){const x=m.x+cos(m.a)*m.w*t-sin(m.a)*m.h*s,z=m.z+sin(m.a)*m.w*t+cos(m.a)*m.h*s,[h,n]=aVia(x,z);if(h<.2)malos.add([n,x.toFixed(0),z.toFixed(0),h.toFixed(1)].join(' '))}
assert.deepEqual([...malos],[],'invade la calzada')
const tapa=(x,z,r=.35)=>muros.find(m=>{const c=cos(m.a),e=sin(m.a),s=(x-m.x)*c+(z-m.z)*e,o=(z-m.z)*c-(x-m.x)*e;return abs(s)<m.w/2+r&&abs(o)<m.h/2+r})
for(const [x,z,,t] of arboles)assert.ok(!tapa(x,z,.1),'árbol dentro de algo '+[x,z,t])
// Recorridos: de la 26 por la portada a la capilla, y por las calles anchas de los mausoleos.
const rutas=[[[934,7018],[929,7029.5],[918,7052],[902,7079],[890,7100],[868,7139]],D.senderos[0].slice(0,-1),D.senderos[1].slice(0,-1),D.senderos[3].slice(0,-2),[[746,7092.5],[785,7114.5]],[[601,6890],[570,6930],[560,6946]]]
for(const l of rutas)for(let i=1;i<l.length;i++)for(let t=0;t<=1;t+=.02){const x=l[i-1][0]+(l[i][0]-l[i-1][0])*t,z=l[i-1][1]+(l[i][1]-l[i-1][1])*t,m=tapa(x,z);assert.ok(!m,'paso tapado '+[x.toFixed(1),z.toFixed(1)]+' '+JSON.stringify(m))}
if(process.env.VER)console.table(peso)
for(const id in peso)assert.ok(peso[id][2]<66000&&peso[id][0]<2600,id+' pesa '+peso[id])
console.log(`Cementerio Central: ${D.filas.length} filas, ${muros.length} choques, ${arboles.length} árboles en ${M.celdasCementerio.length} celdas`)
