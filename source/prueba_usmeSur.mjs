// node source/prueba_usmeSur.mjs   (CELDAS=1 sólo escribe las celdas del módulo; OTRO=carpeta/ prueba otra copia de dist)
// Sur de Usme: cada sitio se dibuja en los tres niveles, sobre el suelo y sin caras rotas; choca donde se ve; ni edificios, ni pisos,
// ni puestos, ni buses invaden la calzada; las correcciones de Catastro llegan a sus predios; y el peso queda acotado.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
const D=process.env.OTRO?new URL(process.env.OTRO,import.meta.url):new URL('../dist/',import.meta.url),leer=f=>readFile(new URL(f,D))
globalThis.fetch=async p=>new Response(await leer(String(p).split('?')[0].replace(/^\.\//,'')))
const {altura}=await import(new URL('relieve.js',D)),M=await import(new URL('usmeSur.js',D)),A=await import(new URL('usmeSurDatos.js',D)),C=await import(new URL('usmeSurCalleDatos.js',D))
const {dentro,celdaDe}=await import(new URL('almacenesMarcas.js',D)),{medidas}=await import(new URL('usmeSurGente.js',D)),{celdasZona}=await import(new URL('usmeSurCeldas.js',D)),{centro}=await import(new URL('nacional.js',D))
if(process.env.CELDAS){console.log(M.celdasUsmeSur.join(' '));process.exit(0)}
const sedes=String(await leer('sedes.js')),lista=/enCeldas\('([^']+)'\),\(\)=>import\('\.\/usmeSur\.js'\)/.exec(sedes)?.[1].split(' ')
assert.deepEqual([...M.celdasUsmeSur].sort(),[...lista??[]].sort(),'las celdas de sedes.js no son las del módulo (CELDAS=1 las escribe)')
const zona=new Set(celdasZona);for(const id of lista)assert(zona.has(id),id+' es de otra zona')
const celdas={},abrir=async q=>{
 if(q in celdas)return
 let d=null;try{d=JSON.parse(gunzipSync(await leer(`ciudad/urbana/${q}.bin`)))}catch{celdas[q]=null;return}
 for(const r of [...d[0].map(v=>v[3]),...d[1].map(e=>e[3]),...d[2].map(z=>z[1])])for(const p of r){p[0]/=10;p[1]/=10}
 for(const p of d[3]){p[0]/=10;p[1]/=10}
 celdas[q]=d
}
for(const id of lista){await M.prepararCelda(id);const [i,j]=id.split('_').map(Number);for(const a of [-1,0,1])for(const b of [-1,0,1])await abrir((i+a)+'_'+(j+b))}
const vias=Object.values(celdas).flatMap(d=>d?.[0]??[]).filter(v=>!v[6]).map(v=>{const X=v[3].map(p=>p[0]),Z=v[3].map(p=>p[1]),w=v[0]/100;return {w,n:v[2],r:v[3],x0:Math.min(...X)-w-1,x1:Math.max(...X)+w+1,z0:Math.min(...Z)-w-1,z1:Math.max(...Z)+w+1}})
const aCalzada=(x,z)=>{let m=1,n='';for(const v of vias){if(x<v.x0||x>v.x1||z<v.z0||z>v.z1)continue;for(let i=1;i<v.r.length;i++){const [a,b]=v.r[i-1],u=v.r[i][0]-a,q=v.r[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*q)/(u*u+q*q||1))),h=Math.hypot(x-a-t*u,z-b-t*q)-v.w;if(h<m){m=h;n=v.n}}}return Object.assign([m,n],{m})}
const contorno=r=>r.flatMap((a,i)=>{const b=r[(i+1)%r.length],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/2)||1;return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
const fallas=[],libre=(r,que,m)=>{for(const p of r){const [h,n]=aCalzada(...p);if(h<=m){fallas.push(`${que} a ${h.toFixed(2)} m de ${n} en ${p.map(v=>v.toFixed(1))}`);return}}}
for(const [i,p] of Object.entries(A.predios))if(p)libre(contorno(p),'predio '+i,.25)
for(const [i,[p]] of A.losas.entries())libre(contorno(p),'losa '+i,.3)
for(const [i,p] of M.vueltas.entries())libre(contorno(p),'vuelta '+i,.1)
for(const l of M.parqueaderos){for(const p of l.pisos)libre(contorno(p),l.id,.3);for(const c of l.cajones)assert(l.pisos.some(p=>dentro(p,c.x,c.z)),l.id+': cupo fuera del asfalto')}
// Correcciones: cada número existe y el resultado no cambia si se aplica dos veces.
const ids=new Map(Object.entries(celdas).flatMap(([c,d])=>(d?.[1]??[]).map(e=>[e[0],c])))
for(const i of [...Object.keys(A.predios).map(Number).filter(i=>i<2999e6||i>=3e9),...A.vivienda,...A.pisosMal.keys(),...Object.values(A.conHuella).flatMap(o=>Object.keys(o).map(Number)),...Object.values(A.hileras).flat()]){assert(ids.has(i),'no existe el predio '+i);assert(lista.includes(ids.get(i)),`${i} vive en ${ids.get(i)} y nadie lo corrige`)}
for(const [c,o] of Object.entries(A.conHuella))for(const i in o)assert.equal(ids.get(+i),c,'celda de '+i)
const nuevas={},solidos=[];for(const id of lista){const d=structuredClone(celdas[id]);M.arboladoOnce(id,d);const s=JSON.stringify(d);M.arboladoOnce(id,d);assert.equal(JSON.stringify(d),s,'idempotente '+id);nuevas[id]=d
 for(const e of d[1]){solidos.push(e);if(A.vivienda.has(e[0]))assert.equal(e[2],1);if(A.pisosMal.has(e[0]))assert.equal(e[1],A.pisosMal.get(e[0]));assert(A.predios[e[0]]!==null,'sigue '+e[0])}}
for(const c in celdas)if(celdas[c]&&!nuevas[c])solidos.push(...celdas[c][1])
// Ningún edificio nuevo entra en otro: cada vértice se prueba 40 cm hacia adentro.
for(const [i,r] of Object.entries(A.predios))if(r)for(const e of solidos)if(e[0]!=i){const c=centro(e[3]);if(Math.hypot(c[0]-r[0][0],c[1]-r[0][1])>200)continue;for(const q of e[3]){const l=Math.hypot(c[0]-q[0],c[1]-q[1])||1;if(dentro(r,q[0]+(c[0]-q[0])*.5/l,q[1]+(c[1]-q[1])*.5/l)){fallas.push(`${e[0]} entra en ${i}`);break}}}
const muros=[];for(const id of lista)M.murosInstitucionales(id,(...r)=>{assert(r.slice(0,5).every(Number.isFinite));muros.push(r)})
for(const [x,z,w,l,g] of muros)for(const i of [-1,0,1])for(const j of [-1,0,1]){const X=x+i*w/2*Math.cos(g)-j*l/2*Math.sin(g),Z=z+i*w/2*Math.sin(g)+j*l/2*Math.cos(g),[h,n]=aCalzada(X,Z);if(h<.2)fallas.push(`choque a ${h.toFixed(2)} de ${n} en ${X.toFixed(1)},${Z.toFixed(1)}`)}
// Cada bus y cada puesto que se ve también choca.
for(const [x,z] of [...M.quietos,...C.ventas])assert(muros.some(r=>Math.hypot(r[0]-x,r[1]-z)<.3),`sin choque en ${x},${z}`)
// Los puestos no estorban una puerta: ninguno dentro de un edificio.
for(const [x,z,,q] of C.ventas){assert(medidas[q]);for(const e of solidos)if(Math.abs(e[3][0][0]-x)<60&&Math.abs(e[3][0][1]-z)<60&&dentro(e[3],x,z))fallas.push(`venta dentro de ${e[0]}`)}
for(const [x,z,a] of M.quietos){const p=t=>[x+Math.sin(a)*t,z-Math.cos(a)*t];for(const t of [-6,0,6]){libre([p(t)],'bus',.5);for(const e of solidos)if(Math.abs(e[3][0][0]-x)<200&&Math.abs(e[3][0][1]-z)<200&&dentro(e[3],...p(t)))fallas.push(`bus dentro de ${e[0]} en ${p(t).map(v=>v.toFixed(0))}`)}}
const {genteUsme}=await import(new URL('usmeSurGente.js',D));assert(genteUsme.length>100,'gente: '+genteUsme.length)
for(const q of genteUsme)for(const [x,z] of q.ruta?[[q.x,q.z],[q.ruta[2],q.ruta[3]]]:[[q.x,q.z]]){libre([[x,z]],'persona',.25);for(const e of solidos)if(Math.abs(e[3][0][0]-x)<60&&Math.abs(e[3][0][1]-z)<60&&dentro(e[3],x,z))fallas.push(`persona dentro de ${e[0]}`)}
if(fallas.length){console.log([...new Set(fallas)].slice(0,40).join('\n'));assert.fail(fallas.length+' estorbos')}
const enSolido=(x,z,m)=>solidosCerca(x,z).some(r=>r.some((a,i)=>{const b=r[(i+1)%r.length],u=b[0]-a[0],w=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*w)/(u*u+w*w||1)));return Math.hypot(x-a[0]-u*t,z-a[1]-w*t)<m})||dentro(r,x,z)),indice=new Map()
for(const e of solidos)for(const r of M.huellasCentro(e[0])??[])e[3]=r
for(const e of solidos){const [x,z]=centro(e[3]),k=Math.floor(x/64)+','+Math.floor(z/64);if(!indice.has(k))indice.set(k,[]);indice.get(k).push(e[3])}
const solidosCerca=(x,z)=>{const i=Math.floor(x/64),j=Math.floor(z/64),s=[];for(const a of [-2,-1,0,1,2])for(const b of [-2,-1,0,1,2])s.push(...indice.get((i+a)+','+(j+b))??[]);return s}
const enMuro=(X,Z,m)=>muros.some(([x,z,w,l,g])=>{if(Math.abs(X-x)>16||Math.abs(Z-z)>16)return false;const c=Math.cos(g),s=Math.sin(g),a=X-x,b=Z-z;return Math.abs(a*c+b*s)<w/2+m&&Math.abs(b*c-a*s)<l/2+m})
// Un colegio del Catastro ya venía rozando la calle: ahí manda su huella.
const conservadas=solidos.filter(e=>M.sustituye(e[0])).map(e=>e[3]),deCatastro=(x,z)=>conservadas.some(r=>Math.abs(r[0][0]-x)<160&&Math.abs(r[0][1]-z)<160&&(dentro(r,x,z)||r.some((a,i)=>{const b=r[(i+1)%r.length],u=b[0]-a[0],w=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*w)/(u*u+w*w||1)));return Math.hypot(x-a[0]-u*t,z-a[1]-w*t)<1.2})))
// Cada edificio propio debe dejar algo dibujado en alto sobre su huella, en los tres niveles.
const visto=new Map(solidos.filter(e=>M.sustituye(e[0])).map(e=>[e[0],{r:e[3],c:centro(e[3]),n:new Set()}])),listaVisto=[...visto.values()]
const cuenta={},libres=new Set(['solid','glass','road','paving','cement','ladrilloFoto','concretoFoto','urbano','follaje','cerca','steel','pavers','warm','grass']);let sueltos=0,peor
for(const id of lista)for(const n of [0,1,2]){
 let tri=0,antes=0,turno=0
 const v=(m,[x,y,z])=>{if(y>1.8)for(const o of listaVisto)if(!o.n.has(n)&&Math.abs(o.c[0]-x)<90&&Math.abs(o.c[1]-z)<90&&(dentro(o.r,x,z)||o.r.some(q=>Math.hypot(q[0]-x,q[1]-z)<.6)))o.n.add(n)
  assert([x,y,z].every(Number.isFinite),m);assert(y>-24&&y<45,`${m} a ${y.toFixed(1)} m en ${x.toFixed(0)},${z.toFixed(0)}`)
  if(y<4.4&&y>-.3){const [h,nom]=aCalzada(x,z);assert(h>-.05||deCatastro(x,z),`${m} sobre ${nom} en ${x.toFixed(1)},${z.toFixed(1)}`)}}
 const b={
  face(m,p,c,uv){
   tri+=p.length-2;assert(libres.has(m),'material '+m);assert(p.length===3||p.length===4,'cara de '+p.length);for(const q of p)v(m,q);if(uv)assert.equal(uv.length,p.length*2)
   const [X,Y,Z]=p.map(q=>new T.Vector3(...q)),N=Y.clone().sub(X).cross(Z.clone().sub(X)),L=N.length();assert(L>1e-7,`cara sin área ${m} ${id} ${JSON.stringify(p)}`)
   if(['pavers','paving','grass','cement','road'].includes(m)&&Math.abs(N.y)>.7*L)assert(N.y>0,m+' boca abajo en '+p[0])
   if(n===2&&L>3&&Math.abs(N.y)<.1*L){const y=p.map(q=>q[1]);if(Math.min(...y)<.7&&Math.max(...y)>1.6){const x=p.reduce((s,q)=>s+q[0],0)/p.length,z=p.reduce((s,q)=>s+q[2],0)/p.length;if(!enSolido(x,z,.8)&&!enMuro(x,z,.7)){sueltos++;peor??=[id,m,c,x.toFixed(1),z.toFixed(1)]}}}
  },
  box(m,c,x,y,z,w,h,l){assert(w>0&&h>0&&l>0);tri+=12;v(m,[x,y,z])},rod(m,c,p,q,r,s=r,N=7){tri+=2*N;v(m,p);v(m,q)}
 }
 for(const _ of M.dibujar(b,{id},n,nuevas[id],altura,T,{urbano:{}})){turno=Math.max(turno,tri-antes);antes=tri}
 ;(cuenta[id]??=[])[n]=tri;assert(turno<5000,`turno de ${turno} en ${id} nivel ${n}`);assert(tri<[3500,9000,26000][n],`${id} nivel ${n}: ${tri} triángulos`)
 if(n)assert(tri>=cuenta[id][n-1],`menos detalle de cerca en ${id}: ${cuenta[id]}`)
}
for(const [i,o] of visto)assert.equal(o.n.size,3,`el predio ${i} no se ve en todos los niveles: ${[...o.n]}`)
const conSitio=new Set([...Object.values(A.predios).filter(Boolean).map(p=>celdaDe(centro(p)).replace('19_74','19_75')),...Object.keys(A.conHuella)])
for(const id of conSitio)assert(cuenta[id].every(q=>q>10),id+' no se dibuja en todos los niveles: '+cuenta[id])
assert.equal(sueltos,0,`${sueltos} muros se ven y no chocan, el primero ${peor}`)
console.log('Sur de Usme:',Object.values(A.predios).filter(Boolean).length,'edificios nuevos ·',Object.values(A.conHuella).flatMap(o=>Object.keys(o)).length,'con acabado ·',Object.values(A.hileras).flat().length,'hileras ·',C.ventas.length,'ventas ·',M.quietos.length,'buses ·',muros.length,'choques · más pesadas',Object.entries(cuenta).sort((a,b)=>b[1][2]-a[1][2]).slice(0,8).map(([k,v])=>k+' '+v.join('/')).join(', '))
process.exit(0)
