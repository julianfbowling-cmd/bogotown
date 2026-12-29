// Occidente de Bosa: celdas que faltaban, colegios, plaza, parques y conjuntos.
//   node source/prueba_bosaOccidente.mjs
// Cada sitio se dibuja en los tres niveles, choca, queda sobre el suelo y fuera de la calzada; ningún conjunto queda sin salida.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
const D=new URL('../dist/',import.meta.url),lee=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'))
globalThis.fetch=async p=>new Response(readFileSync(new URL(String(p).split('?')[0].replace(/^\.\//,''),D)))
const zona=await import('../dist/bosaOccidente.js'),{enMapa}=await import('../dist/cobertura.js'),{altura}=await import('../dist/relieve.js'),{huecos,vacias}=await import('./bosaOccidente/celdasNuevas.mjs')
const {sectorRural}=await import('../dist/urbana.js'),{celdasCasas}=await import('../dist/casasIndice.js'),{campus,parques}=await import('../dist/bosaOccidenteDatos.js')
const abrir=id=>{const f=new URL('ciudad/urbana/'+id+'.bin',D);return existsSync(f)?JSON.parse(gunzipSync(readFileSync(f))):null}
const metros=id=>{const d=abrir(id);if(!d)return null;for(const r of [...d[0].map(v=>v[3]),...d[1].map(e=>e[3]),...d[2].map(z=>z[1]),d[3]])for(const p of r){p[0]/=10;p[1]/=10}return d}
// --- El hueco blanco entre conjuntos no vuelve.
for(const id of huecos){const [i,j]=id.split('_').map(Number);assert(enMapa(i*256,j*256-115)&&sectorRural(i,j)&&abrir(id),'falta la celda '+id)}
for(const id of ['-50_58','-48_59','-47_59'])assert(abrir(id)[1].length>60,id+' sigue sin edificios')
for(const id of [...huecos,...vacias]){const e=abrir(id)[1];if(e.length)assert.match(celdasCasas.get(id)?.[1]??'',/Conjuntos/,'sin receta '+id)}
// --- Colegios, plaza y parques.
const celdas={},caja=(r,g=0)=>[Math.min(...r.map(p=>p[0]))-g,Math.min(...r.map(p=>p[1]))-g,Math.max(...r.map(p=>p[0]))+g,Math.max(...r.map(p=>p[1]))+g]
for(const id of zona.celdasOccidente){
 await zona.prepararCelda(id);const [i,j]=id.split('_').map(Number)
 for(const [a,c] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const q=(i+a)+'_'+(j+c);celdas[q]??=metros(q)??[[],[],[],[],[],[]]}
}
for(const id of zona.celdasOccidente){zona.arboladoOnce(id,celdas[id]);const antes=JSON.stringify(celdas[id]);zona.arboladoOnce(id,celdas[id]);assert.equal(JSON.stringify(celdas[id]),antes,'idempotente '+id)}
const vias=Object.values(celdas).flatMap(d=>d[0]).filter(v=>!v[6])
assert(!celdas['-48_47'][0].some(v=>v[2]==='Vía de servicio'&&v[3].some(p=>Math.hypot(p[0]+12350,p[1]-11938)<12)),'la vía de servicio sigue cruzando la plaza')
const aCalzada=([x,z])=>{let m=1e9;for(const [w,,,r] of vias)for(let i=1;i<r.length;i++){const [a,b]=r[i-1],u=r[i][0]-a,v=r[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));m=Math.min(m,Math.hypot(x-a-t*u,z-b-t*v)-w/100)}return m}
const quitados=new Set(campus.flatMap(c=>c.quita)),deCiudad=Object.values(celdas).flatMap(d=>d[1])
for(const e of zona.edificios){
 assert(e.h>2&&e.h<20&&e.p.length>2,'edificio raro en '+e.colegio)
 for(let i=0;i<e.p.length;i++)for(const t of [0,.5]){const a=e.p[i],b=e.p[(i+1)%e.p.length],p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];assert(aCalzada(p)>.4,`${e.colegio}: edificio sobre la calzada en ${p.map(Math.round)}`)}
 assert(deCiudad.some(q=>q[0]===e.id),'no choca: '+e.colegio);assert(zona.sustituye(e.id))
}
for(const c of campus)for(const [x,z] of c.arboles)assert(!zona.edificios.some(e=>e.colegio===c.id&&(()=>{let d=false;for(let i=0,j=e.p.length-1;i<e.p.length;j=i++){const [a,b]=e.p[i],[u,v]=e.p[j];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)d=!d}return d})()),c.id+': árbol dentro de un edificio en '+[x,z].map(Math.round))
for(const q of deCiudad)assert(!quitados.has(q[0]),'quedó la caja genérica '+q[0])
let muros=0;const cuenta={}
for(const id of zona.celdasOccidente){
 zona.murosInstitucionales(id,(x,z,w,l,g)=>{assert([x,z,w,l,g].every(Number.isFinite));assert(aCalzada([x,z])>.5,'choque sobre la calzada en '+[x,z].map(Math.round));muros++})
 for(const n of [0,1,2]){
  let tri=0,turno=0,antes=0
  const v=(m,[x,y,z])=>{assert([x,y,z].every(Number.isFinite),m+' en '+id);assert(y>-9&&y<30,`${m} a ${y.toFixed(1)} m en ${x.toFixed(0)},${z.toFixed(0)}`);if(y<4&&y>.3)assert(aCalzada([x,z])>-.05,`${m} sobre la calzada en ${x.toFixed(1)},${z.toFixed(1)}`)}
  const b={
   face(m,p,c,uv){tri+=p.length-2;assert(p.length===3||p.length===4,'cara de '+p.length);assert(c!==undefined,'sin color '+m);for(const q of p)v(m,q);if(uv)assert.equal(uv.length,p.length*2)
    const [A,B,C]=p.map(q=>new T.Vector3(...q)),L=B.clone().sub(A).cross(C.clone().sub(A)).length();assert(L>1e-7,`cara sin área ${m} ${JSON.stringify(p)}`)},
   box(m,c,x,y,z){tri+=12;v(m,[x,y,z])},rod(m,c,p,q,r,s,N=7){tri+=2*N;v(m,p);v(m,q)}
  }
  for(const _ of zona.dibujar(b,{id},n,celdas[id],altura,T,{})){turno=Math.max(turno,tri-antes);antes=tri}
  cuenta[id+' n'+n]=tri;assert(turno<6000,'turno de '+turno+' en '+id)
 }
}
const dibujadas=q=>[0,1,2].map(n=>{const s=new Set(q.map(p=>Math.floor((p[0]+128)/256)+'_'+Math.floor((p[1]+243)/256)));return [...s].reduce((t,id)=>t+(cuenta[id+' n'+n]??0),0)})
for(const c of campus)assert(dibujadas(c.edificios.map(e=>e.p[0])).every(t=>t>10),c.id+' no se dibuja en los tres niveles')
for(const q of parques)assert(dibujadas([q.centro]).slice(1).every(t=>t>3),'parque '+q.id+' no se dibuja')
for(const [k,t] of Object.entries(cuenta))assert(t<(k.endsWith('n2')?62000:k.endsWith('n1')?22000:5000),k+' pesa '+t)
assert(muros>8)
// --- Conjuntos: todos tienen por dónde salir y su reja no pisa la calzada.
const lista=lee('./bosaOccidente/conjuntos.json'),{tramos,porterias}=lee('./predios/cerramientos/bosaOccidente.json'),dentro=(r,[x,z])=>{let d=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)d=!d}return d}
const aAnillo=(p,r)=>r.reduce((m,b,i)=>{const a=r[(i+r.length-1)%r.length],u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*v)/(u*u+v*v||1)));return Math.min(m,Math.hypot(p[0]-a[0]-t*u,p[1]-a[1]-t*v))},1e9)
for(const c of lista)assert(porterias.some(g=>g.abierta!==false&&aAnillo([g.x,g.z],c.p)<6),'conjunto sin salida: '+c.nombre)
const {lugar}=await import('../dist/bosaOccidenteRecetas.js');assert.equal(lugar(-12500,11770)?.k??0,lugar(-12500,11772)?.k??0)
// Todo un conjunto sale con el mismo vestido.
{
 const {barrioDe,prepararReceta}=await import('../dist/casasComercio.js');let probados=0
 for(const c of lista){
  const m=[0,1].map(k=>c.p.reduce((s,p)=>s+p[k],0)/c.p.length),id=Math.floor((m[0]+128)/256)+'_'+Math.floor((m[1]+243)/256);await prepararReceta(id);const B=barrioDe(id),d=metros(id);if(!B?.conjunto||!d)continue
  const v=new Set();for(const e of d[1]){const o=[0,1].map(k=>e[3].reduce((s,p)=>s+p[k],0)/e[3].length);if(e[1]<5||!dentro(c.p,o)||aAnillo(o,c.p)<3)continue;const q={};B.vestir(q,{r:()=>.5,pisos:e[1],ficha:[2,2,2,2010,0],lote:500,predio:e});if(q.co)v.add(JSON.stringify([q.alto,q.lona]))}
  if(v.size){probados++;assert.equal(v.size,1,'bloques distintos en '+c.nombre)}
 }
 assert(probados>60,'sólo se probaron '+probados)
}
// --- Patios de los conjuntos: cajones fuera de edificios y vías, carros contados y suelo sin huecos.
const patio=await import('../dist/bosaOccidenteParqueos.js'),{pasillos}=await import('../dist/bosaOccidenteParqueosDatos.js'),{que}=await import('./bosaOccidente/lugar.mjs')
let cajones=0
for(const id of Object.keys(pasillos)){
 assert.match(celdasCasas.get(id)?.[1]??'',/^(porvenir|bosa|patio)Conjuntos/,'patio sin cargar en '+id)
 await patio.prepararCelda(id);const c=patio.cuposEn(id);cajones+=c.length;assert(c.filter(q=>q.ocupado).length<=34)
 for(const q of c){const o=que([q.x,q.z]);assert(!o.has('edificio')&&!o.has('via'),'cajón en '+[...o]+' '+[q.x,q.z].map(Math.round));assert(Math.abs(Math.hypot(q.u,q.v)-1)<1e-6)}
}
assert(cajones>8000)
for(const id of Object.keys(pasillos).filter((_,i)=>i%9===0))for(const n of [0,1,2]){let tri=0;const b={g:null,face(m,p){tri+=p.length-2;for(const q of p)assert(q.every(Number.isFinite))},box(){},rod(){}};for(const _ of patio.dibujar(b,{id},n,null,altura,T,{}))if(n===2&&tri>1e5)break;assert(tri<26000,'patio pesado '+id+' '+tri);assert(n<1||tri>0)}
console.log('Occidente de Bosa bien: '+campus.length+' sitios, '+parques.length+' parques, '+zona.edificios.length+' edificios, '+huecos.length+' celdas nuevas, '+lista.length+' conjuntos con salida, '+cajones+' cajones; peor celda '+Object.entries(cuenta).filter(e=>e[0].endsWith('n2')).sort((a,b)=>b[1]-a[1])[0].join(' '))
