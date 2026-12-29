// node source/prueba_martiresSitios.mjs
// Hitos y parques de Los Mártires: predios que existen y nadie más reclama, tres niveles de detalle, siluetas a su altura, nada sobre la
// calzada, árboles fuera de los edificios, torres de vivienda sin uso de oficina, porterías y canchas en su sitio.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
import {altura,cargarPagina} from '../dist/relieve.js'
import * as Sitios from '../dist/martiresSitios.js'
import * as Parques from '../dist/martiresParques.js'
import * as Patio from '../dist/martiresPatio.js'
import {riel} from '../dist/calle19Datos.js'
import {ejeAnden,carrilesAnden,rielesPatio} from '../dist/patrimonioCentroDatos.js'
import {sustituye as de19} from '../dist/calle19.js'
import {pasean,charlan,enMesas} from '../dist/martiresGente.js'
const dist=new URL('../dist/',import.meta.url),{hypot,max,min,cos,sin,abs}=Math
globalThis.fetch=async p=>new Response(await readFile(new URL(p,dist)))
const sedes=await readFile(new URL('sedes.js',dist),'utf8')
const M=[['martiresSitios',Sitios,[...new Set([...Sitios.celdasSitios,...Sitios.celdasVivienda])]],['martiresParques',Parques,Parques.celdasParques],['martiresPatio',Patio,Patio.celdasPatio]]
for(const [archivo,,celdas] of M){
 const e=sedes.match(new RegExp("enCeldas\\('([^']*)'\\),\\(\\)=>import\\('\\./"+archivo))
 assert.deepEqual(e[1].split(' ').sort(),[...celdas].sort(),'celdas de '+archivo)
}
const datos=new Map()
async function abrir(id){
 if(datos.has(id))return datos.get(id)
 const [i,j]=id.split('_').map(Number);for(const a of [-140,140])for(const c of [-260,40])await cargarPagina(i*256+a,j*256+c)
 let d;for(const c of ['urbana/','norte/',''])try{d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/'+c+id+'.bin',dist))));break}catch(e){if(e.code!=='ENOENT')throw e}
 assert.ok(d,'falta la celda '+id)
 for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10])
 for(const p of d[2])p[1]=p[1].map(q=>[q[0]/10,q[1]/10])
 for(const p of d[3]){p[0]/=10;p[1]/=10}
 datos.set(id,d);return d
}
const aSeg=(x,z,[a,b],[c,e])=>{const u=c-a,v=e-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));return hypot(x-a-t*u,z-b-t*v)}
const vias=[]
for(const c of new Set(M.flatMap(m=>m[2])))for(const v of (await abrir(c))[0])if(!/servicio/.test(v[2]))for(let k=1;k<v[3].length;k++)vias.push([v[3][k-1],v[3][k],v[0]/100,v[2]])
// Metros que faltan hasta la calzada: negativo es estar encima.
const holgura=(x,z)=>vias.reduce((m,[a,b,w,n])=>{const d=aSeg(x,z,a,b)-w;return d<m[0]?[d,n]:m},[1e9,''])
// [celda, x, z, radio, altura mínima y máxima sobre el terreno, nombre]
const señales=[['-3_29',-659,7401,19,34,42,'torre alta de la Carrera 32'],['-3_30',-687,7438,19,31,38,'torre sur de la Carrera 32'],
 ['0_29',-30.6,7239,4,9,13,'cumbrera de Samper Mendoza'],['-3_35',-710.9,8837,8,25,32,'torre del Ricaurte'],['2_32',540.3,7968.2,3,28,36,'torre de Sanfaçon'],['2_32',475,7966,4,18,24,'nave de Sanfaçon'],['-2_29',-407.4,7191.3,4,32,40,'torre Colseguros'],['-1_29',-356,7146.8,4,32,40,'segunda torre Colseguros'],
 ['-4_33',-905.4,8328.2,3,8,12,'kiosco'],['0_24',.8,6116.1,4,22,28,'torre de San Alfonso'],['-5_38',-1378,9522.5,3,11,14,'cubierta de Santa María Soledad'],['1_34',354,8671.2,5,9,13,'claustro del colegio']]
const topes=new Map(señales.map(s=>[s,[-1,-1,-1]])),totales={}
for(const [archivo,mod,celdas] of M)for(const id of celdas){
 const d=await abrir(id),ids=new Set(d[1].map(p=>p[0]));let cuantos=0
 for(const p of ids)if(mod.sustituye(p,id)){
  cuantos++;assert.ok(!de19(p,id),'lo dibuja también la Calle 19: '+p)
  for(const [otro,m] of M)if(m!==mod)assert.ok(!m.sustituye(p,id),otro+' también reclama '+p)
 }
 const caps=d[4].length;mod.arboladoOnce?.(id,d);assert.ok(d[4].length>=caps)
 mod.murosInstitucionales?.(id,(x,z,w,l,f=0)=>{
  assert.ok([x,z,w,l,f].every(Number.isFinite)&&w>0&&l>0,'choque roto en '+id)
  for(const a of [-1,0,1])for(const c of [-1,1]){const X=x+a*w/2*cos(f)-c*l/2*sin(f),Z=z+a*w/2*sin(f)+c*l/2*cos(f),[h,n]=holgura(X,Z);assert.ok(h>.1,archivo+': muro sobre '+n+' en '+X.toFixed(1)+','+Z.toFixed(1)+' ('+h.toFixed(2)+')')}
 })
 const t=[0,0,0]
 for(const n of [0,1,2]){
  let paso=0,antes=0
  const punto=(p,m)=>{
   assert.ok(p.every(Number.isFinite)&&p[1]>-18&&p[1]<60,archivo+' '+id+' '+p)
   for(const s of señales)if(s[0]===id&&hypot(p[0]-s[1],p[2]-s[2])<s[3])topes.get(s)[n]=max(topes.get(s)[n],p[1])
   if(p[1]>.45&&p[1]<2.4){const [h,q]=holgura(p[0],p[2]);assert.ok(h>-.05,archivo+' '+id+' '+m+' sobre '+q+' en '+p.map(v=>v.toFixed(1)))}
  }
  const b={face(m,p,c,uv){assert.ok(p.length===3||p.length===4);if(typeof c==='string')assert.match(c,/^#[0-9a-f]{6}$/i,archivo+' color '+c);if(uv)assert.equal(uv.length,p.length*2);p.forEach(q=>punto(q,m));t[n]+=p.length-2},
   box(m,c,x,y,z,w,h,l){assert.ok(w>0&&h>0&&l>0);punto([x,y,z],m);t[n]+=12},rod(m,c,a,q,r,s,N=7){punto(a,m);punto(q,m);t[n]+=2*N}}
  for(const _ of mod.dibujar(b,{id},n,d,altura,T,{})){paso=max(paso,t[n]-antes);antes=t[n]}
  assert.ok(paso<16000,archivo+' '+id+': un solo paso de '+paso+' triángulos')
 }
 if(cuantos){assert.ok(t[0]>0&&t[0]<t[1]&&t[1]<t[2],archivo+' '+id+' niveles '+t);assert.ok(t[0]<1400&&t[2]<42000,archivo+' '+id+' pesa '+t)}
 totales[archivo.slice(8)+' '+id]=t.join('/')
 // Nada de lo sembrado queda dentro de lo que se levantó.
 if(mod===Sitios)for(const p of ids)for(const h of mod.sustituye(p,id)?mod.huellasCentro(p):[])for(const [x,z] of d[3])assert.ok(!dentro(h,x,z),'árbol dentro de '+p)
 for(const p of d[1])if(mod===Sitios&&mod.vivienda.has(p[0]))assert.equal(p[2],1,'torre de oficina '+p[0])
}
const mal=[];for(const [s,t] of topes)for(const [n,y] of t.entries())if(!(y>=s[4]&&y<=s[5]))mal.push(s[6]+' en nivel '+n+' mide '+y.toFixed(1))
assert.ok(!mal.length,mal.join('; '))
// Todo predio propio tiene su forma de choque, y ninguna se sale más de seis metros del lote.
function dentro(r,x,z){let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
for(const id of Sitios.celdasSitios)for(const [,p,lote=(datos.get(id)[1].filter(q=>Sitios.sustituye(q[0],id)))] of (await abrir(id))[1].map((p,i)=>[i,p]))if(Sitios.sustituye(p[0],id)){
 const h=Sitios.huellasCentro(p[0]);assert.ok(h?.length,'sin choque '+p[0])
 for(const q of h.flat()){assert.ok(q.every(Number.isFinite));const m=min(...lote.map(l=>dentro(l[3],...q)?0:l[3].reduce((s,a,i)=>min(s,aSeg(...q,a,l[3][(i+1)%l[3].length])),99)));assert.ok(m<6.5,'choque fuera del lote '+p[0]+' en '+q.map(v=>v.toFixed(1))+' ('+m.toFixed(1)+')');const [v,n]=holgura(...q);assert.ok(v>.6,'choque sobre '+n+' en '+q.map(v=>v.toFixed(1)))}
}
// Quien pasea, conversa o atiende no queda dentro de un edificio ni en la calzada.
for(const [x,z] of [...pasean.flatMap(([a,b,c,e])=>[0,.25,.5,.75,1].map(t=>[a+(c-a)*t,b+(e-b)*t])),...charlan,...enMesas]){
 const id=Math.floor((x+128)/256)+'_'+Math.floor((z+243)/256),d=await abrir(id);assert.ok(holgura(x,z)[0]>.3,'gente en la calzada '+[x,z])
 for(const p of d[1])for(const h of Sitios.sustituye(p[0],id)?Sitios.huellasCentro(p[0]):[p[3]])assert.ok(!dentro(h,x,z),'gente dentro de '+p[0]+' '+[x,z])
}
// La carrilera no acaba en el aire: cada punta de vía toca otra vía, la que baja de la Calle 19, la del andén o la del patio de la estación.
{
 const en=(t,s)=>[ejeAnden.o[0]+ejeAnden.d[0]*t+ejeAnden.n[0]*s,ejeAnden.o[1]+ejeAnden.d[1]*t+ejeAnden.n[1]*s],otras=[riel,...rielesPatio,...carrilesAnden.map(([s,a,b])=>[en(a,s),en(b,s)])]
 for(const [i,l] of Patio.vias.entries())for(const q of [l[0],l.at(-1)]){if(q===l.at(-1)&&Patio.topes.includes(i))continue;const m=min(...[...otras,...Patio.vias.filter((_,j)=>j!==i)].flatMap(o=>o.slice(1).map((p,k)=>aSeg(...q,o[k],p))));assert.ok(m<1.5,'vía '+i+' termina en el aire en '+q+' a '+m.toFixed(1)+' m')}
 for(const l of rielesPatio){const q=l.at(-1),m=min(...Patio.vias.flatMap(o=>o.slice(1).map((p,k)=>aSeg(...q,o[k],p))));assert.ok(m<1.5,'la vía del patio de la estación queda suelta en '+q)}
 for(const [x,z] of Patio.arboles)for(const l of Patio.vias)for(let k=1;k<l.length;k++)assert.ok(aSeg(x,z,l[k-1],l[k])>2.5,'árbol en la vía '+[x,z])
 // Nada estorba en las dos vías que llegan a los andenes ni en las del triángulo (en su tope sí hay algo).
 for(const c of Patio.celdasPatio)Patio.murosInstitucionales(c,(x,z,w,l,f)=>{for(const t of [-.5,0,.5]){const p=[x+cos(f)*w*t,z+sin(f)*w*t];for(const [i,v] of Patio.vias.entries())for(let k=1;k<v.length-(Patio.topes.includes(i)?1:0);k++)if(i<2||i>3)assert.ok(aSeg(...p,v[k-1],v[k])>1.5+(min(w,l)<3?min(w,l)/2:0),'choque sobre la vía en '+p.map(q=>q.toFixed(1)))}})
 for(const c of Patio.celdasPatio)assert.ok(!(await abrir(c))[1].some(p=>Patio.sustituye(p[0],c)),'el predio que sobra sigue en la lista de '+c+' y la vecina no levanta su costado')
 assert.ok(Patio.arboles.length>50,'faltan árboles en el patio');for(const [x,z] of Patio.arboles)assert.ok(holgura(x,z)[0]>1,'árbol en la calzada '+[x,z])
}
console.log('Los Mártires:',señales.length,'siluetas ·',JSON.stringify(totales))
process.exit(0)
