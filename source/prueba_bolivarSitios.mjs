// Sitios y suelo de Ciudad Bolívar: cada cuerpo se dibuja en los tres niveles, choca, se apoya en el suelo y no pisa la calzada; los
// predios viejos ya no están; las ventas y los buses no invaden la vía; las canteras van en tierra y el agua, a nivel y sin árboles; nadie
// queda con los pies bajo el piso dibujado.
//   node source/prueba_bolivarSitios.mjs        VER=1 muestra el peso por celda
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
const dist=new URL('../dist/',import.meta.url);globalThis.fetch=async r=>new Response(await readFile(new URL(String(r).split('?')[0],dist)))
const {altura}=await import('../dist/relieve.js'),S=await import(process.env.SITIOS??'../dist/bolivarSitios.js'),G=await import('../dist/bolivarCampo.js'),texto=await readFile(new URL('sedes.js',dist),'utf8')
const lista=m=>texto.match(new RegExp("enCeldas\\('([^']+)'\\),\\(\\)=>import\\('\\./"+m+"\\.js'\\)"))[1].split(' ').sort()
assert.deepEqual(lista('bolivarSitios'),S.celdasSitios,'celdas de bolivarSitios en sedes.js');assert.deepEqual(lista('bolivarCampo'),[...G.celdasCampo].sort(),'celdas de bolivarCampo en sedes.js')
const datos={},abrir=async id=>{if(id in datos)return datos[id];const f=await readFile(new URL('ciudad/urbana/'+id+'.bin',dist)).catch(()=>null);if(!f)return datos[id]=null;const d=JSON.parse(gunzipSync(f));for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);for(const z of d[2])z[1]=z[1].map(q=>[q[0]/10,q[1]/10]);for(const a of d[3]){a[0]/=10;a[1]/=10}return datos[id]=d}
const de=(x,z)=>Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256),fallas=[],mal=m=>{if(!fallas.includes(m))fallas.push(m)}
const vecinas=async id=>{const [i,j]=id.split('_').map(Number),r=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const d=await abrir((i+a)+'_'+(j+b));if(d)r.push(d)}return r}
const aVia=(ds,x,z)=>{let m=99;for(const d of ds)for(const v of d[0]){if(v[6]||v[2]==='Vía de servicio')continue;for(let k=1;k<v[3].length;k++){const [p,q]=[v[3][k-1],v[3][k]],u=q[0]-p[0],w=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*u+(z-p[1])*w)/(u*u+w*w||1)));m=Math.min(m,Math.hypot(x-p[0]-u*t,z-p[1]-w*t)-v[0]/100)}}return m}
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
const peso={};let caras=0
for(const id of S.celdasSitios){
 const ds=await vecinas(id),d=structuredClone(await abrir(id));await S.prepararCelda(id);S.arboladoOnce(id,d);S.arboladoOnce(id,d)
 for(const p of d[1])assert.ok(!S.sustituye(p[0]),'queda el predio viejo '+p[0])
 const muros=[];S.murosInstitucionales(id,(...r)=>{assert.ok(r.slice(0,5).every(Number.isFinite),'choque roto en '+id);muros.push(r)})
 const choca=(x0,z0,m=.6)=>muros.some(([x,z,l,w,a])=>{const c=Math.cos(a),s=Math.sin(a),u=x0-x,v=z0-z;return Math.abs(u*c+v*s)<l/2+m&&Math.abs(v*c-u*s)<w/2+m})
 const suyos=S.cuerpos.filter(c=>c.celda===id)
 for(const c of suyos){
  c.p.forEach((a,i)=>{const b=c.p[(i+1)%c.p.length],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(!choca(...m))mal(`${c.sitio.id}: un muro no choca en ${m.map(Math.round)}`);if(aVia(ds,...m)<.05)mal(`${c.sitio.id}: pisa la calzada en ${m.map(Math.round)}`)})
  for(const [x,z] of d[3])if(dentro(c.p,x,z))mal(c.sitio.id+': árbol adentro')
  for(const e of d[1])if(dentro(c.p,...[0,1].map(k=>e[3].reduce((s,q)=>s+q[k],0)/e[3].length)))mal(`${c.sitio.id}: tiene adentro el predio ${e[0]}`)
 }
 for(const [k,m] of [['ventas',.5],['buses',.8]])for(const q of k==='ventas'?S.ventas.filter(v=>de(v[0],v[1])===id):S.sitios.flatMap(s=>s.buses??[]).filter(v=>de(v[0],v[1])===id)){if(aVia(ds,q[0],q[1])<m)mal(`${k} en la calzada ${q.slice(0,2)}`);if(!choca(q[0],q[1],0))mal(k+' sin choque')}
 for(const n of [2,1,0]){
  let tri=0,turno=0,mayor=0;const alto=new Map(suyos.map(c=>[c,[1e9,-1e9]]))
  const v=(m,[x,y,z])=>{if(![x,y,z].every(Number.isFinite))return mal('punto roto en '+m+' '+id);if(y<-16||y>34)mal(`${id}: ${m} a ${y.toFixed(1)} m en ${x.toFixed(0)},${z.toFixed(0)}`)
   for(const [c,r] of alto)if(dentro(c.p,x,z)||c.p.some(q=>Math.hypot(q[0]-x,q[1]-z)<.6)){r[0]=Math.min(r[0],y);r[1]=Math.max(r[1],y)}}
  const b={face(m,p,c,uv){caras++;tri+=p.length-2;turno++;for(const q of p)v(m,q);if(uv)assert.ok(uv.length>=p.length*2,m)},box(m,c,x,y,z){tri+=12;turno++;v(m,[x,y,z])},rod(m,c,p,q,r,s,N=7){tri+=2*N;turno++;v(m,p);v(m,q)}}
  for(const _ of S.dibujar(b,{id},n,d,altura,T,{urbano:true})){mayor=Math.max(mayor,turno);turno=0}
  if(Math.max(mayor,turno)>900)mal(`${id}: turno de ${Math.max(mayor,turno)} piezas en el nivel ${n}`)
  for(const [c,[a,e]] of alto){if(e-a<3)mal(`${c.sitio.id} no se dibuja en el nivel ${n}`);if(a>.3)mal(`${c.sitio.id} flota ${a.toFixed(2)} m`)}
  ;(peso[id]??=[])[2-n]=tri
 }
}
for(const [id,p] of Object.entries(peso))if(p[0]>32000||p[2]>5200)mal(`${id} pesa ${p}`)
// Suelo: arena en las canteras, monte en el cerro del borde, concreto entre las casas; ni una calle queda en pasto.
const piso=async(x,z)=>{const id=de(x,z),[i,j]=id.split('_').map(Number);if(G.celdasCampo.includes(id)){await G.prepararCelda(id);const d=structuredClone(await abrir(id));G.arboladoOnce(id,d);return G.pisoLotes(i,j).suelo(x,z,false)?.[3]??'concreto'}return 'ajena'}
assert.match(await piso(-4400,16950),/^(recebo|tierra)/);assert.match(await piso(-1550,16800),/^(recebo|tierra)/);assert.match(await piso(-4900,16560),/^(monte|seco)/,'el cerro de -19_65 sigue gris');assert.match(await piso(-4700,16560),/^(monte|seco)/,'el cerro de -18_65 sigue gris');assert.match(await piso(-4650,17400),/^(monte|seco)/)
// La plazoleta de cada estación del cable va entera en concreto hasta sus andenes, sin retazos de monte entre el pavimento.
for(const [x,z] of [[-4011,17855],[-4019,17833],[-4015,17846],[-4062,17875],[-4000,17900]])assert.equal(await piso(x,z),'concreto','retazo de monte en la plaza del Mirador, '+[x,z])
// En barrio cerrado, frente a las puertas (a 1,5 m del muro) manda el concreto.
{let pasto=0,n=0;for(const id of ['-10_67','-9_66','-12_67','-16_71','-17_71']){const [i,j]=id.split('_').map(Number);await G.prepararCelda(id);const d=structuredClone(await abrir(id));G.arboladoOnce(id,d);const s=G.pisoLotes(i,j);for(const e of d[1])for(let k=0;k<e[3].length;k++){const [a,b]=e[3][k],[c,f]=e[3][(k+1)%e[3].length],l=Math.hypot(c-a,f-b);if(l<2)continue;const x=(a+c)/2+(f-b)/l*1.5,z=(b+f)/2-(c-a)/l*1.5;if(de(x,z)!==id||d[1].some(q=>dentro(q[3],x,z)))continue;n++;if(s.suelo(x,z,false))pasto++}}assert.ok(n>500&&pasto<n*.12,'frentes en pasto: '+pasto+' de '+n);if(process.env.VER)console.log('frentes en pasto',pasto,'de',n)}
let agua=0
for(const id of G.celdasCampo){
 await G.prepararCelda(id);const d=structuredClone(await abrir(id));G.arboladoOnce(id,d);const niveles=new Set()
 for(const _ of G.dibujar({face(m,p){if(m==='estanque'){agua++;for(const [x,y,z] of p)niveles.add((y+altura(x,z)).toFixed(3))}},rod(){},box(){}},{id},2,d,altura,T,{estanque:true}));
 for(const y of niveles)assert.ok(G.lagunas.some(l=>Math.abs(l.y-y)<.01),'agua inclinada en '+id)
 for(const l of G.lagunas)for(const [x,z] of d[3])if(x>l.caja[0]&&x<l.caja[1]&&z>l.caja[2]&&z<l.caja[3]&&altura(x,z)<l.y)mal('árbol dentro del agua en '+id)
}
assert.ok(agua>400,'casi no hay agua')
// Nadie enterrado: los pies de la gente puesta a mano, y de quien pasa por el andén, quedan a menos de 10 cm bajo el piso dibujado.
{
 globalThis.createImageBitmap??=async()=>({width:2048,height:2048,close(){}});globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
 const {preparar}=await import('./prueba_carga.mjs'),carga=await preparar(false),{cargar}=carga,{sobreLosPies,pasos}=await import('./ciudadBolivar/pisoDibujado.mjs'),R=await cargar('relieve'),C=await cargar('bolivarCalles'),cable=await cargar('cableBolivar'),{pieEnCapa,pisosCerro}=await cargar('pisosCerro')
 cable.preparar(R.altura,t=>t);pisosCerro.push(...cable.capas)
 // El andén, sólo donde hay pisos levantados: parques, plazas y estaciones.
 const celdas=new Set([...S.parques.flatMap(q=>q.pisos[0][0].map(p=>de(...p))),...(await cargar('bolivarDatos')).plazas.flat().map(p=>de(...p)),...cable.estaciones.flatMap(e=>[-26,26].flatMap(a=>[-26,26].map(b=>de(e.centro[0]+a,e.centro[1]+b))))])
 // De las cuadras sin pisos levantados basta una muestra: comercio.mjs las revisa todas al escribir la gente.
 const calles=[...C.celdasCalle].filter(id=>!celdas.has(id))
 const terreno=alza=>(x,z)=>R.altura(x,z)+alza,enCapa=(x,z)=>pieEnCapa(x,z,R.altura(x,z)),puntos=C.genteBolivar.flatMap(q=>pasos(q).map(([x,z])=>[x,z,q.capa?enCapa:terreno(.2)])).filter(([x,z])=>{const id=de(x,z);return celdas.has(id)||calles.indexOf(id)%9===0}),n=puntos.length
 for(const id of celdas)for(const r of (await abrir(id))?.[4]??[])for(let k=1;k<r.length;k++){const [x,z]=r[k-1].map(v=>v/10),[X,Z]=r[k].map(v=>v/10),l=Math.hypot(X-x,Z-z),u=(X-x)/l,v=(Z-z)/l;if(l>=14)for(const o of [.57,1.3,2.11])for(let t=1.64;t<l-1.64;t+=2)puntos.push([x-v*o+u*t,z+u*o+v*t,terreno(.289),true])}
 const r=await sobreLosPies(carga,puntos),mal=r.map((q,i)=>[...q,puntos[i]]).filter(q=>q[0]>.1).sort((p,q)=>q[0]-p[0])
 assert.ok(!mal.length,mal.length+' pies enterrados: '+mal.slice(0,6).map(([h,m,p])=>`${h.toFixed(2)} m bajo ${m} en ${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' · '))
 // Y nadie puesto a mano flotando: hay piso justo debajo.
 const aire=r.slice(0,n).filter(([h])=>h<-.25).length;assert.ok(!aire,aire+' pies en el aire')
 console.log(`Pies sobre el piso: ${n} de la gente y ${puntos.length-n} del andén en ${celdas.size} celdas`);await carga.limpiar?.()
}
if(process.env.VER)console.log(peso)
assert.ok(!fallas.length,'\n'+fallas.slice(0,40).join('\n'))
console.log(`Sitios de Ciudad Bolívar: ${S.sitios.length} sitios con ${S.cuerpos.length} cuerpos, ${S.parques.length} parques, ${S.ventas.length} ventas; ${caras} caras en ${S.celdasSitios.length} celdas; ${agua} paños de agua`)
