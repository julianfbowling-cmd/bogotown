// node source/prueba_bacata.mjs
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
import {dibujar,sustituye,mundo,cajas,gradas,huellasCentro,murosInstitucionales,puertaSur,puertaNorte,PREDIO,ALTO_SUR,ALTO_NORTE} from '../dist/bacata.js'
import {genteBacata,puestosBacata} from '../dist/bacataGente.js'
import {torres} from '../dist/torresAltasDatos.js'
import {altura,cargarPagina} from '../dist/relieve.js'

const archivo=p=>readFile(new URL('../dist/'+p,import.meta.url))
globalThis.fetch=async p=>new Response(await archivo(String(p).split('?')[0]))
const id='7_32',{hypot,abs,max,min,round}=Math
const celda=async p=>JSON.parse(gunzipSync(await archivo('ciudad/'+p+'.bin')))
const datos=await celda('urbana/'+id)
assert.deepEqual(datos[1].map(p=>p[0]).filter(p=>sustituye(p,id)),[PREDIO])
assert.equal(sustituye(PREDIO,'7_33'),false)
assert.equal([...dibujar(null,{id:'7_33'},2,null,null)].length,0)
for(let x=1840;x<=2000;x+=40)for(let z=7900;z<=8060;z+=40)await cargarPagina(x,z)

const ox=1884.45,oz=7949.1,g=.068
const local=(x,z)=>[((x-ox)+g*(z-oz))/(1+g*g),((z-oz)-g*(x-ox))/(1+g*g)]
const base=altura(...mundo(34,66))
// Calzadas alrededor: distancia al borde, negativa adentro.
const vias=[...datos[0],...(await celda('urbana/7_31'))[0],...(await celda('norte/8_31'))[0],...(await celda('norte/8_32'))[0]]
const tramo=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return hypot(x-a[0]-t*u,z-a[1]-t*v)}
const calzada=(x,z)=>{let m=99;for(const [cm,,,p] of vias)for(let i=1;i<p.length;i++)m=min(m,tramo(x,z,p[i-1].map(v=>v/10),p[i].map(v=>v/10))-cm*.01);return m}
const dentro=(r,x,z)=>{let d=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>z)!==(r[j][1]>z)&&x<(r[j][0]-r[i][0])*(z-r[i][1])/(r[j][1]-r[i][1])+r[i][0])d=!d;return d}
const alBorde=(r,x,z)=>r.reduce((m,p,i)=>min(m,tramo(x,z,p,r[(i+1)%r.length])),99)

// Ritmo medido sobre fotos: ocho pisos de vidrio y uno hundido, 28,7 m de caja a caja, y cada una más angosta que la de abajo.
for(const [i,y] of [16.5,45.2,73.9,102.6,131.3,160.2,187.2].entries()){
 assert.ok(abs(cajas[i][0]-y)<.6,'caja corrida: '+cajas[i][0])
 if(i)assert.ok(cajas[i][0]-cajas[i-1][1]>2&&cajas[i][0]-cajas[i-1][1]<4.2&&cajas[i][2]-cajas[i-1][2]>4.5,'piso hundido o retiro '+i)
}
// --- Dibujo en los tres niveles ---------------------------------------------------------------------------------------
const mats={env:new T.CubeTexture()},conteo=[],clases=new Set()
const lote=datos[1].find(p=>p[0]===PREDIO)[3].map(p=>[p[0]/10,p[1]/10])
let material
for(const n of [0,1,2]){
 let tris=0,altoSur=0,altoNorte=0,mastil=0,logos=0
 const concretoSur=new Set(),bandas=new Set(),losas=new Set(),techosSur=new Set(),techosNorte=new Set()
 const b={face(m,pts,c,uv=[]){
  tris+=pts.length-2
  assert.ok(pts.flat().every(Number.isFinite)&&uv.every(Number.isFinite))
  if(typeof c==='string')assert.match(c,/^#[0-9a-f]{6}$/)
  else logos++
  const P=pts.map(([x,y,z])=>new T.Vector3(x,y+altura(x,z),z)),N=P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0]))
  assert.ok(N.lengthSq()>1e-12,'cara sin área: '+m+' '+c+' '+P.map(p=>[...local(p.x,p.z),p.y-base].map(v=>v.toFixed(2))).join(' | '))
  const Y=P.map(p=>p.y-base),y0=min(...Y),y1=max(...Y),q=P.map(p=>local(p.x,p.z)),[u,v]=q[0]
  if(y1>ALTO_SUR+.1)mastil=max(mastil,y1);else if(v>43)altoSur=max(altoSur,y1);else altoNorte=max(altoNorte,y1)
  // Nada del edificio ni del mobiliario pisa la calzada, y todo queda en su lote o en el andén inmediato.
  if(y0<9)for(const [i,p] of P.entries()){
   assert.ok(calzada(p.x,p.z)>.35,'sobre la calzada: '+q[i].map(x=>x.toFixed(1)))
   if(y0>3)assert.ok(dentro(lote,p.x,p.z)||alBorde(lote,p.x,p.z)<3.4,'se sale del lote: '+q[i].map(x=>x.toFixed(1)))
  }
  for(const p of pts)assert.ok(p[1]>-3,'hundida')
  if(m==='concretoFoto'&&y1>ALTO_SUR-.1&&y0<15&&v>43)concretoSur.add(round(u)+','+round(v))
  if(m==='cristalBacata'){
   // Cada paño cae entero en una clase del sombreador, y es vertical o casi.
   const k=[...uv].filter((_,i)=>i%2===0).map(x=>Math.floor((x+1e-6)/512)),X=[...uv].filter((_,i)=>i%2===0)
   assert.equal(new Set(X.map(x=>Math.floor((x-1e-3)/512))).size===1||new Set(k).size===1,true,'paño entre dos clases')
   clases.add(k[0]);assert.ok(k[0]>=0&&k[0]<9)
   assert.ok(abs(N.clone().normalize().y)<.12)
   if(y0>16&&k[0]===0&&abs(v-61)<.02)bandas.add(round(y0*10)/10)
  }
  if(m==='solid'&&N.y>0&&abs(y0-y1)<1e-6)for(const [i,c] of cajas.entries())if(abs(y0-c[1])<.01&&v>43)techosSur.add(i)
  if(m==='solid'&&N.y>0&&abs(y0-y1)<1e-6)for(const [i,c] of gradas.entries())if(abs(y0-c[1])<.01&&v<20)techosNorte.add(i)
  if(m==='solid'&&abs(N.clone().normalize().z)>.9&&y1-y0<.4&&y0>90&&v<-3)losas.add(round(y0))
 }}
 const etapas=[...dibujar(b,{id},n,datos,altura,T,mats)]
 material??=mats.cristalBacata
 assert.ok(material.isMeshPhongMaterial);assert.equal(material,mats.cristalBacata,'un solo material en los tres niveles')
 assert.ok(etapas.length>=25,'pasos cortos')
 assert.ok(abs(altoSur-ALTO_SUR)<.2&&ALTO_SUR===216,'torre sur '+altoSur);assert.ok(abs(mastil-230)<.5)
 assert.ok(abs(altoNorte-ALTO_NORTE)<4&&ALTO_NORTE===167,'torre norte '+altoNorte)
 assert.ok(concretoSur.size>=3,'las dos cuchillas suben de la base al cielo')
 for(const [y] of cajas)assert.ok(bandas.has(y),'falta la caja de vidrio que arranca en '+y)
 assert.equal(techosSur.size,7);assert.equal(techosNorte.size,4)
 if(n)assert.ok(losas.size>=20,'balcones de la Calle 20')
 assert.ok(n?logos>40:logos===0,'letreros en vector')
 conteo.push(tris)
}
assert.ok(conteo[0]<1100&&conteo[1]<4800&&conteo[2]<11000,conteo.join())
assert.ok(conteo[0]*3<conteo[1]&&conteo[1]*2<conteo[2])
assert.deepEqual([...clases].sort(),[0,1,2,3,4,5,6,7,8])
const shader={uniforms:{},vertexShader:'#include <uv_vertex>',fragmentShader:'#include <opaque_fragment>'}
material.onBeforeCompile(shader)
assert.match(shader.vertexShader,/panoBD=uv/);assert.match(shader.fragmentShader,/fwidth\(panoBD\)/)
// Smart Fit con gimnasio detrás, y ninguna estantería de relleno en los demás locales.
for(const f of ['gimnasioBD','restauranteBD','vacioBD'])assert.equal(shader.fragmentShader.split(f+'(').length,3,f)
assert.equal(shader.fragmentShader.split('(').length,shader.fragmentShader.split(')').length)
assert.equal(shader.fragmentShader.split('{').length,shader.fragmentShader.split('}').length)

// --- Choques ----------------------------------------------------------------------------------------------------------
const huellas=huellasCentro(PREDIO);assert.equal(huellasCentro(1),undefined)
for(const r of huellas)for(const p of r)assert.ok(dentro(lote,...p)||alBorde(lote,...p)<1.9,'huella fuera del lote '+local(...p).map(x=>x.toFixed(1)))
const estorbos=[];murosInstitucionales(id,(x,z,w,l)=>estorbos.push([x,z,max(w,l)/2]));assert.ok(estorbos.length>10)
for(const [x,z] of estorbos)assert.ok(calzada(x,z)>.5,'mobiliario en la calzada')
const vecinos=datos[1].filter(p=>p[0]!==PREDIO).map(p=>p[3].map(q=>[q[0]/10,q[1]/10])).filter(r=>r.some(p=>hypot(p[0]-1918,p[1]-7985)<90))
const libre=(x,z,r=.42)=>![...huellas,...vecinos].some(h=>dentro(h,x,z)||alBorde(h,x,z)<r)&&!estorbos.some(([a,b,s])=>max(abs(x-a),abs(z-b))<s+r)
// De la 19 a la 20 por el pasaje y la plazoleta, y ningún rincón de donde no se salga.
const paso=.5,clave=(i,j)=>i+'_'+j,visto=new Set(),cola=[[round(33.75/paso),round(68/paso)]]
while(cola.length){const [i,j]=cola.pop(),k=clave(i,j);if(visto.has(k)||i<-16||i>146||j<-22||j>144||!libre(...mundo(i*paso,j*paso)))continue;visto.add(k);cola.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])}
const llega=(u,v)=>visto.has(clave(round(u/paso),round(v/paso)))
for(const [u,v,q] of [[(puertaSur[0]+puertaSur[1])/2,55,'pasaje de la 19'],[22,30,'plazoleta'],[(puertaNorte[0]+puertaNorte[1])/2,8,'pasaje de la 20'],[24,-8,'Calle 20'],[69,30,'Quinta'],[0,-3,'parqueadero']])assert.ok(llega(u,v),'no se llega a '+q)
for(let i=8;i<150;i++)for(let j=-8;j<126;j++){const [u,v]=[i*paso,j*paso];if(u>2.6+(v-18.3)*.21+.8&&u<68&&libre(...mundo(u,v)))assert.ok(llega(u,v),'encerrado en '+[u,v])}
// Las vitrinas chocan donde se ven.
for(const [u,v] of [[20,63.4],[50,63.4],[9,-4.5],[40,-4.5],[59,23]])assert.ok(huellas.some(h=>alBorde(h,...mundo(u,v))<.35),'fachada sin choque')

// --- Gente ------------------------------------------------------------------------------------------------------------
for(const q of [...genteBacata,...puestosBacata]){
 const pts=q.ruta?Array.from({length:21},(_,i)=>[q.ruta[0]+(q.ruta[2]-q.ruta[0])*i/20,q.ruta[1]+(q.ruta[3]-q.ruta[1])*i/20]):[[q.x,q.z]]
 for(const p of pts){assert.ok(libre(...p,.3),'gente contra algo en '+local(...p).map(x=>x.toFixed(1)));assert.ok(calzada(...p)>.6,'gente en la calzada en '+local(...p).map(x=>x.toFixed(1)))}
}
const {default:_,...modelos}={default:0};const fuente=(await archivo('modelosPersonas.js')).toString()
for(const q of genteBacata)assert.ok(fuente.includes(q.modelo),'modelo '+q.modelo)

// --- De lejos: el bloque de torres y la silueta salen de este mismo modelo (source/bacata_lejos.mjs) --------------------
const z=gunzipSync(await archivo('ciudad/torres/0_3.bin')),largo=z.readUInt32LE(0);let lejos=0,cima=0,suma=0,sumaHoy=0
for(const [,N,,p,,,,x,tramos] of JSON.parse(z.subarray(4,4+largo)))for(const [quien,desde,cuantos] of tramos){
 if(quien!==PREDIO)continue
 lejos+=cuantos/3;for(let k=desde;k<desde+cuantos;k++){const y=z.readFloatLE(4+largo+p+12*z.readUInt32LE(4+largo+x+4*k)+4);cima=max(cima,y);suma+=y}
}
let ahora=0;for(const _ of dibujar({face(m,p){if(max(...p.map(q=>q[1]))>=7){const Y=p.map(q=>q[1]+altura(q[0],q[2]));for(let i=1;i<p.length-1;i++)sumaHoy+=Y[0]+Y[i]+Y[i+1];ahora+=p.length-2}}},{id},1,datos,altura,T,mats));
assert.ok(lejos===ahora&&abs(suma-sumaHoy)<20,'la versión lejana está vieja: correr source/bacata_lejos.mjs');assert.ok(abs(cima-base-230)<1)
assert.deepEqual(torres.filter(t=>t[0]===PREDIO).map(t=>t[7][0][0]).sort(),[ALTO_NORTE,ALTO_SUR],'silueta')
console.log('BD Bacatá · '+conteo.join(' / ')+' triángulos · lejos '+lejos)
