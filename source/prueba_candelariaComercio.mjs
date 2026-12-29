// node source/prueba_candelariaComercio.mjs
// Comercio de La Candelaria y sus barrios: cada negocio cae en el frente de su casa y se dibuja, dos vecinos no repiten oficio ni
// aviso más de lo tolerable, nada vuela sobre la calzada, de lejos no pesa y la gente es la que toca.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const dist=new URL('../dist/',import.meta.url),{hypot,max,min}=Math
globalThis.fetch=async p=>new Response(await readFile(new URL(p,dist)))
const {altura,cargarPagina}=await import('../dist/relieve.js'),{casasCelda,dibujarCasaPrueba,celdasTejido}=await import('../dist/candelariaTejido.js')
const {oficios,vitrinas,letras,localesDe,entrada,vitrina,aviso,suelto,taller}=await import('../dist/candelariaComercio.js'),{negocios,nombres,placas}=await import('../dist/candelariaComercioDatos.js')
const {ejesBarrio,callesBarrio,sitioBarrio,conBarrio}=await import('../dist/candelariaBarrio.js'),{genteCandelaria}=await import('../dist/candelariaGente.js'),T=await import('../dist/three.module.min.js')
// Todo oficio que se anuncia tiene palabras que se pueden trazar y su propia vitrina (los que abren local).
for(const [k,o] of Object.entries(oficios)){
 assert.ok(o.palabras.length>1,k);if(!o.puerta)assert.ok(vitrinas[k],'Sin vitrina '+k)
 for(const p of o.palabras){const l=letras(p);assert.ok(l.w>.5&&l.q.length>=p.replace(/ /g,'').length&&l.q.flat(2).every(Number.isFinite),p)}
}
for(const c of Object.values(callesBarrio))for(const o of c.oficios.split(' '))assert.ok(oficios[o]&&vitrinas[o],o)
// La vitrina no se sale de su hueco.
for(const k in vitrinas)for(const w of [.9,1.7,3])for(let s=0;s<6;s++){const g=taller(p=>{for(const [u,y,v] of p)assert.ok(u>-.16&&u<w+.16&&y>-.12&&y<1.66&&v>-.001&&v<.06,k+' '+[u,y,v,w])});vitrinas[k](g,0,w,0,1.55,s)}
// Vecinos: en menos de 12 m, casi nunca el mismo oficio y nunca la misma palabra.
let pares=0,mismos=0
for(const [i,a] of negocios.entries())for(const b of negocios.slice(0,i)){const d=hypot(a[1]-b[1],a[2]-b[2]);if(d<12){pares++;if(a[3]===b[3])mismos++}if(d<20&&a[3]===b[3]&&oficios[nombres[a[3]]].palabras.length>3)assert.notEqual(a[4],b[4],'Palabra repetida '+a+' '+b)}
assert.ok(mismos/pares<.22,'Oficios vecinos repetidos '+mismos+'/'+pares)
// Cada negocio está en un frente y se dibuja; lo que vuela no pasa del andén.
let casas=0,vistos=0;const caras=[0,0,0],hallados=new Set()
for(const id of celdasTejido){
 let d;for(const k of ['urbana/','norte/',''])try{d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/'+k+id+'.bin',dist))));break}catch{}
 const [i,j]=id.split('_').map(Number);for(const a of [-140,140])for(const b of [-140,140])await cargarPagina(i*256+a,j*256-115+b).catch(()=>{})
 for(const p of d[1])p[3]=p[3].map(q=>[q[0]/10,q[1]/10])
 const calzadas=d[0].filter(v=>/^(Calle|Carrera)/.test(v[2])).map(v=>v[3].map(q=>[q[0]/10,q[1]/10])),mios=new Set(negocios.map(q=>q[0]))
 for(const c of casasCelda(d,id,altura)){
  if(!mios.has(c.id))continue
  casas++
  c.p.forEach((a,q)=>{const b=c.p[(q+1)%c.p.length],l=hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)return;const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;for(const e of localesDe(c.id,{a,ux,uz,nx:uz,nz:-ux,l})??[])if(a[2]){vistos++;hallados.add(e.oficio)}})
  const lados=c.p.map((a,q)=>[a,c.p[(q+1)%c.p.length]])
  for(const n of [0,1,2]){let k=0;for(const _ of dibujarCasaPrueba({face(m,p){k++;assert.ok(p.flat().every(Number.isFinite))
   if(m!=='solid'||n<2)return
   for(const [x,y,z] of p)if(y<2.2){let e=1e9;for(const [a,b] of lados){const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));e=min(e,hypot(x-a[0]-u*t,z-a[1]-v*t))}assert.ok(e<1.1,'Invade el andén '+c.id+' '+e.toFixed(2))}}},c,n,altura,T));caras[n]+=k}
 }
}
assert.ok(vistos>=negocios.length*.98,'Negocios sin frente '+vistos+'/'+negocios.length)
assert.ok(hallados.size>=18,[...hallados].join())
assert.ok(caras[0]<caras[1]*.6&&caras[1]<caras[2]*.7,caras.join())
// Las placas de esquina dicen el nombre de una vía.
assert.ok(placas.length>60&&placas.every(p=>/^(CALLE|CARRERA) /.test(p[3])))
// Barrio: el envoltorio sólo cambia las casas que dan a estas calles.
const B=conBarrio({}),q={bajo:['panete','#fff']},w={bajo:['panete','#fff']}
B.vestir(q,{predio:[7,2,0,[[1660,10076],[1668,10076.6],[1667,10090],[1659,10090]]]});B.vestir(w,{predio:[7,2,0,[[500,500],[508,500],[508,510],[500,510]]]})
assert.ok(q.barrio?.calle==='calle2'&&!w.barrio);for(const k in ejesBarrio)assert.ok(sitioBarrio(...ejesBarrio[k][0][0],3)?.[0]===k,k)
// Gente: modelos de adulto, parada sobre un andén y sin pisarse.
for(const [m,x,z,a,y] of genteCandelaria)assert.ok(/^(mujer|hombre|oficina|oficinaf|obrero)\d\d$/.test(m)&&y>=.1&&y<.75&&Number.isFinite(a),m)
genteCandelaria.forEach((a,i)=>genteCandelaria.slice(0,i).forEach(b=>assert.ok(hypot(a[1]-b[1],a[2]-b[2])>.7,'Encimados '+a+' '+b)))
console.log({negocios:negocios.length,oficios:hallados.size,vecinosIguales:(mismos/pares*100).toFixed(0)+' %',casas,caras:caras.join(),placas:placas.length,gente:genteCandelaria.length})
