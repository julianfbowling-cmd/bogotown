// Engativá occidental: colegios, parques, hospital, patio de buses y conjuntos se dibujan en los tres niveles, quedan sobre el suelo,
// chocan, no invaden la calzada, y ninguna torre de apartamentos vuelve a salir vestida de oficina ni ninguna portería alta.
//   node source/prueba_engativaSitios.mjs        VER=1 muestra además el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(r,dist)))
const T=await import('../dist/three.module.min.js'),{altura}=await import('../dist/relieve.js'),S=await import('../dist/engativaSitios.js'),B=await import('../dist/engativaBarrios.js'),D=await import('../dist/engativaBarriosDatos.js')
const sedes=await readFile(new URL('sedes.js',dist),'utf8')
for(const [m,l] of [['engativaSitios',S.celdasSitios],['engativaBarrios',B.celdasBarrios]])assert.deepEqual((sedes.match(new RegExp("enCeldas\\('([^']+)'\\),\\(\\)=>import\\('\\./"+m+"\\.js'\\)"))?.[1].split(' ')??[]).sort(),[...l].sort(),'celdas de '+m+' en sedes.js')
const leer=async id=>{const d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/urbana/'+id+'.bin',dist))));for(const p of [...d[0],...d[1],...d[2]]){const r=p[3]?.map?p[3]:p[1];if(r)r.forEach((q,i)=>r[i]=[q[0]/10,q[1]/10])}for(const a of d[3]){a[0]/=10;a[1]/=10}return d}
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s},area=r=>Math.abs(r.reduce((s,[a,b],i)=>{const [c,d]=r[(i+1)%r.length];return s+a*d-c*b},0)/2)
const aVia=(x,z,vias)=>vias.reduce((m,[a,c,w])=>{const u=c[0]-a[0],v=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return Math.min(m,Math.hypot(x-a[0]-u*t,z-a[1]-v*t)-w)},99)
const materiales=new Set('solid grass paving old road glass ladrilloFoto brick hilo steel cement concretoFoto'.split(' ')),caras={},malos=new Set(),fachadas=new Map(),choques=[]
let torres=0,casetas=0
for(const id of new Set([...S.celdasSitios,...B.celdasBarrios])){
 let d;try{d=await leer(id)}catch{continue}
 const vias=d[0].filter(v=>!v[6]&&v[2]!=='Vía de servicio').flatMap(v=>v[3].slice(1).map((b,i)=>[v[3][i],b,v[0]/100]))
 for(const M of [B,S]){await M.prepararCelda(id);M.arboladoOnce(id,d);const n0=JSON.stringify(d);M.arboladoOnce(id,d);assert.equal(JSON.stringify(d),n0,'idempotente '+id);M.murosInstitucionales(id,(x,z,w,h)=>{assert.ok([x,z,w,h].every(Number.isFinite));choques.push([x,z]);assert.ok(aVia(x,z,vias)>-.1,'choque en la calzada '+id+' '+[x,z])})}
 for(const p of d[1]){
  assert.ok(!(p[2]===2&&p[1]>=5),`torre de oficina en ${id}: ${p[0]}`)
  if(D.casetas[id]?.includes(p[0])){casetas++;assert.equal(p[1],1,'portería alta '+p[0])}
  if(D.torres[id]?.includes(p[0]))torres++
  if(area(p[3])<60)assert.ok(p[1]<14,`aguja en ${id}: ${p[0]}, ${p[1]} pisos`)
 }
 for(const e of S.edificios)if(d[1].some(p=>p[0]===e.id)){assert.ok(S.sustituye(e.id));for(const [x,z] of e.p)if(aVia(x,z,vias)<0)malos.add(e.colegio+' '+[x,z]);for(const p of d[1])if(p[0]!==e.id&&!S.edificios.some(o=>o.id===p[0]))assert.ok(!e.p.some(([x,z],i)=>{const a=e.p[(i+1)%e.p.length];return dentro(p[3],(x+a[0])/2,(z+a[1])/2)&&dentro(p[3],x,z)&&area(p[3])>90}),`${e.colegio} se mete en el predio ${p[0]}`)}
 for(const n of [0,1,2]){
  let c=0;const punto=p=>assert.ok(p.every(Number.isFinite)&&p[1]>-9&&p[1]<22,`${id} nivel ${n}: ${p}`)
  const b={face(m,p){assert.ok(typeof m!=='string'||materiales.has(m)||/^cancha|piso/.test(m),m);assert.ok(p.length===3||p.length===4);p.forEach(punto);c+=p.length-2},rod(m,k,p,q){punto(p);punto(q);c+=8},box(m,k,x,y,z){punto([x,y,z]);c+=12}}
  for(const M of [B,S])for(const _ of M.dibujar(b,{id},n,d,altura,T,{}));(caras[id]??=[])[n]=c
 }
 for(const e of S.edificios)if(d[1].some(p=>p[0]===e.id))fachadas.set(e.id,e.colegio)
 const f=B.pisoLotes(...id.split('_').map(Number));if(f)for(const q of f.preparar());
}
assert.deepEqual([...malos],[],'edificio sobre la calzada')
assert.equal(fachadas.size,S.edificios.length,'algún edificio no quedó en su celda')
assert.ok(torres>=55&&casetas>=30,`${torres} torres, ${casetas} porterías`)
for(const c of ['abel','mirador','emaus','santander','patioBuses','lucila','pista','tomas'])assert.ok(S.sitios.find(s=>s.id===c),c)
// El patio de un conjunto es de ladrillo y la calle de al lado no.
const p=B.pisoLotes(-39,-1);assert.equal(p.suelo(-9980,-330)?.[0],'pavers');{const v=(await leer('-39_-1'))[0].filter(v=>v[1]<2&&v[2]!=='Vía de servicio').flatMap(v=>v[3].slice(1).map((b,i)=>[(v[3][i][0]+b[0])/2,(v[3][i][1]+b[1])/2])),m=v.filter(q=>p.suelo(...q)).length;assert.ok(v.length>10&&m<v.length*.12,m+' de '+v.length+' tramos de calle caen en un patio')}
const cupos=[...new Set(B.celdasBarrios)].flatMap(B.cuposEn),llenos=cupos.filter(q=>q.ocupado).length;assert.ok(cupos.length>3500&&llenos>400,cupos.length+' cupos, '+llenos+' con carro')
for(const id in caras){assert.ok(caras[id][2]<26000,`${id} pesa ${caras[id][2]} triángulos de cerca`);assert.ok(caras[id][0]<3500,`${id} pesa ${caras[id][0]} de lejos`)}
if(process.env.VER)console.table(caras)
console.log(`Engativá: ${S.sitios.length} sitios con ${S.edificios.length} edificios, ${torres} torres y ${casetas} porterías corregidas, ${cupos.length} cupos (${llenos} con carro), ${choques.length} choques propios`)
