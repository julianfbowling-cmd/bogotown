// node source/prueba_calleViva.mjs
// Huecos, bolsas y obras de la calle sobre cuadras de verdad: topes de dibujo y memoria, nada en la calzada de
// TransMilenio, en ciclorrutas ni frente a puertas, a ras del piso sin pelear con él, y siempre en el mismo sitio.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {barrio,cargar,pisoEn,D} from './calle/mundo.mjs'
const {hypot,abs}=Math
// La lámina: 512 x 512, liviana y con los mismos recuadros que pinta el guion.
const lamina=readFileSync(new URL('calle_viva.webp',D))
assert.equal(lamina.toString('latin1',12,16),'VP8X')
assert.deepEqual([lamina.readUIntLE(24,3)+1,lamina.readUIntLE(27,3)+1],[512,512])
assert.ok(lamina.length<120e3,'la lámina pesa '+lamina.length)
const {calleViva,sitios,RECUADROS,topes}=await cargar('calleViva'),{mats}=await cargar('render'),E=await cargar('espacio'),{invasionTM}=await cargar('carrilTM'),{frenteAcceso,cercaDePuesto}=await cargar('vendedores'),{puestosCalle}=await cargar('puestosCalle')
const pintados=[...readFileSync(new URL('./calle/lamina.py',import.meta.url),'utf8').matchAll(/^poner\((\d+), (\d+),/gm)].map(m=>[+m[1],+m[2]])
for(const [k,[x,y]] of Object.entries(RECUADROS))assert.ok(pintados.some(([a,b])=>x-a>=0&&x-a<=16&&y-b>=0&&y-b<=16),'el recuadro '+k+' no está en lamina.py')

let reloj=0
const correr=(c,p,ds,n=4000)=>{for(let i=0;i<n;i++){reloj+=16.7;c.actualizar(p,ds,reloj);if(i>70&&!c.estado().pendientes)return}assert.fail('no terminó de acomodar')}
const clave=q=>q.slice(0,3).join(' ')
const LUGARES=[['barrio popular, Kennedy',-7027,10951,60],['centro, estación Las Nieves',1466,8090,40],['troncal, estación Hospital',850,9778,8],['zona rica, Chicó',500,300,0]]
const huecos={}
for(const [nombre,x,z,minimo] of LUGARES){
 const m=await barrio(x,z,136,2),ds=m.celdas.map(q=>q.d),c=calleViva({altura:m.altura}),p={x,z}
 correr(c,p,ds)
 const e=c.estado(),g=c.malla.geometry,P=g.attributes.position.array,N=g.attributes.normal.array,I=g.index.array
 huecos[nombre]=(e.cuenta.hueco??0)+(e.cuenta.bolsas??0)
 // Topes: una malla, un material que ya está en mats, y lo que ocupa.
 assert.ok(c.malla.isMesh&&!c.malla.isBatchedMesh&&!Array.isArray(c.malla.material))
 assert.equal(c.malla.material,mats.calleViva)
 assert.ok(mats.calleViva.forceSinglePass&&!c.malla.castShadow&&mats.calleViva.userData.sinSombra&&mats.calleViva.userData.sinReflejo)
 assert.ok(topes.total+3*3072<20000,'tope de triángulos, con tres puestos de fruta a la vista')
 assert.ok(e.triangulos<=topes.total&&e.bytes<600e3,nombre+' '+e.triangulos+' triángulos')
 assert.ok(e.lista.length>=minimo,nombre+': sólo '+e.lista.length)
 for(const v of P)assert.ok(Number.isFinite(v))
 // Por vértices, no por centros: nada pisa la calzada de TransMilenio ni el frente de una puerta o garaje.
 let calcas=0,mal=0
 for(let i=0;i<I.length;i+=3){
  if(I[i]===I[i+1])continue
  const a=3*I[i],X=P[a],Y=P[a+1],Z=P[a+2],alto=Y-m.altura(X,Z),d=E.calleCercana(X,Z)[0]
  assert.ok(!invasionTM(X,Z,.1),nombre+': en calzada de TransMilenio '+X+','+Z)
  if(d>.12)assert.ok(!frenteAcceso(X,Z),nombre+': frente a un acceso '+X+','+Z)
  // Las calcas van de 4 a 40 mm sobre lo dibujado. En el sardinel la punta de una zanja queda por debajo.
  if(N[4*I[i]+1]===127&&alto<.32&&i%9===0&&abs(d)>.25){
   const f=alto-pisoEn(m,X,Z,.45)[0];calcas++;if(f<.004||f>.04)mal++
  }
 }
 assert.ok(mal<=calcas*.01,nombre+': '+mal+' de '+calcas+' calcas flotan o se hunden')
 // Los huecos y las bolsas no chocan; el cerco de la obra sí, y se quita al irse.
 for(const [que,X,Z] of e.lista)assert.equal(E.bloqueo(X,Z,.2),que==='obra'?1:0,que+' en '+X+','+Z)
 for(const [que,X,Z] of e.lista)if(que==='obra')assert.ok(!cercaDePuesto(ds,X,Z,10),'obra encima de un puesto')
 // Las bolsas quedan enteras sobre el andén, dejan por dónde pasar y quien camina las ve al trazar su ruta.
 const montones=ds.flatMap(sitios).filter(q=>q.que==='bolsas'&&q.estado===1&&hypot(q.x-x,q.z-z)<100)
 for(let i=0;i<I.length;i+=3){
  const a=3*I[i],X=P[a],Z=P[a+2]
  if(I[i]===I[i+1]||P[a+1]-m.altura(X,Z)<.32||!montones.some(q=>hypot(q.x-X,q.z-Z)<1.7))continue
  assert.ok(E.calleCercana(X,Z)[0]>.02,nombre+': bolsa sobre la calzada en '+X+','+Z)
 }
 for(const q of montones){
  const f=q.angosto?.60:.93
  assert.equal(E.bloqueo(q.x+q.nx*f,q.z+q.nz*f,.3),0,'sin paso junto al montón '+q.x+','+q.z)
  assert.ok(m.scene.userData.bultos(q.x,q.z,.2)&&!m.scene.userData.bultos(q.x+q.nx*1.1,q.z+q.nz*1.1,.2))
 }
 // Llegar por otro lado, en otra partida, deja lo mismo en el mismo sitio.
 const irse=q=>{correr(q,{x:x+4000,z},ds);assert.equal(q.estado().bloques,0);m.scene.remove(q.malla)}
 // Cuadras recién abiertas: otra lista de datos no recuerda nada de la primera, y los cercos de la primera siguen puestos.
 const otros=ds.map(d=>Object.assign([...d])),b=calleViva({altura:m.altura})
 for(const [a,o] of [[70,-60]])correr(b,{x:x+a,z:z+o},otros)
 correr(b,p,otros.reverse())
 const cerca=q=>hypot(q[1]-x,q[2]-z)<100
 assert.deepEqual(b.estado().lista.filter(cerca).map(clave).sort(),e.lista.filter(cerca).map(clave).sort(),nombre+': cambió de sitio')
 irse(b);assert.equal(b.estado().triangulos,0)
 irse(c)
 for(const [que,X,Z] of e.lista)assert.equal(E.bloqueo(X,Z,.2),0,'quedó un choque suelto de '+que)
 console.log(nombre,JSON.stringify(e.cuenta),e.triangulos,'triángulos',e.bloques,'bloques',calcas,'calcas revisadas')
 m.soltar()
}
assert.ok(huecos[LUGARES[0][0]]>4*huecos[LUGARES[3][0]],'la diferencia entre zonas')
// Una muestra de los puestos: sobre piso duro, a la altura que dicen los datos y nunca en el pasto de un parque.
for(let i=0;i<puestosCalle.length;i+=200){
 const [x,z,,cm]=puestosCalle[i],m=await barrio(x,z,30,2),[alto,cual]=pisoEn(m,x,z)
 assert.ok(cual!==mats.grass&&abs(alto-cm*.01)<.05,'puesto '+x+','+z+' a '+cm+' cm sobre '+alto.toFixed(2));m.soltar()
}
// Puestos de comida: repartidos, separados y fuera de la troncal.
assert.ok(puestosCalle.length>300)
for(const a of puestosCalle)assert.ok(puestosCalle.filter(b=>hypot(a[0]-b[0],a[1]-b[1])<110).length<4,'demasiados puestos juntos')
for(const [i,[x,z,k,cm]] of puestosCalle.entries()){
 assert.ok(k>=0&&k<3&&cm>0&&cm<40&&!invasionTM(x,z,.9),'puesto '+x+','+z)
 for(let j=0;j<i;j++)assert.ok(hypot(x-puestosCalle[j][0],z-puestosCalle[j][1])>=26)
}
process.exit(0)
