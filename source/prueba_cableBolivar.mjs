// node source/prueba_cableBolivar.mjs
// TransMiCable a pie, con el control y los pisos del juego: se entra desde la calle en cada estación, se sube al andén, se aborda una
// cabina en marcha, se viaja hasta la otra punta sin caerse y se baja caminando a la calle. Y nadie cae al foso ni atraviesa un muro.
import assert from 'node:assert/strict'
import {copyFile,mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const base=process.env.DIST?pathToFileURL(process.env.DIST+'/'):new URL('../dist/',import.meta.url),tmp=await mkdtemp(join(tmpdir(),'cable-')),importar=n=>import(pathToFileURL(join(tmp,n+'.js')))
const {abs,atan2,hypot,max,min}=Math
const render=`import * as T from './three.module.min.js'
export {T}
export const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,-9,9),renderer={shadowMap:{}},mobile=true
export class Batch{constructor(g){this.g=g} face(){} box(){} rod(){} finish(){if(!this.g.children.length)this.g.add(new T.Mesh(new T.BufferGeometry()));return this.g}}
export const mats={follaje:{}},PI=Math.PI,clamp=T.MathUtils.clamp,hour=0,V=(...p)=>new T.Vector3(...p),col=c=>new T.Color(c),tone=(c,v)=>col(c).multiplyScalar(v),rnd=Math.random,rand=(a,b)=>a+(b-a)*rnd(),pick=a=>a[0],addMat=()=>{},semillaArbolado=()=>{}`
try{
 await Promise.all((await readdir(base)).filter(n=>n.endsWith('.js')&&n!=='render.js').map(n=>copyFile(new URL(n,base),join(tmp,n))))
 await Promise.all([writeFile(join(tmp,'package.json'),'{"type":"module"}'),writeFile(join(tmp,'render.js'),render)])
 globalThis.fetch=async p=>new Response(await readFile(new URL(String(p).split('?')[0],base)))
 const [gfx,control,relieve,pasos]=await Promise.all(['render','control','relieve','pisos'].map(importar))
 await relieve.cargarRelieve()
 const p=control.actor,piso=pasos.infraestructura(gfx.T,gfx.scene,p,true),{altura}=relieve,C=await importar('cableBolivar'),D=await importar('cableBolivarEstaciones'),tunal=await importar('tunal')
 await piso.preparar(-4000,17000) // las cabinas llegan con el jugador cerca de la línea
 const espacio=await importar('espacio'),{descomprimir}=await importar('chico')
 for(const e of C.estaciones){
  for(let a=-150;a<=150;a+=150)for(let b=-150;b<=150;b+=150)await relieve.cargarPagina(e.centro[0]+a,e.centro[1]+b)
  const I=Math.round(e.centro[0]/256),J=Math.round((e.centro[1]+115)/256)
  for(let i=I-1;i<=I+1;i++)for(let j=J-1;j<=J+1;j++){
   const id=i+'_'+j,[vias,predios,zonas,arboles]=await descomprimir(await readFile(new URL('ciudad/urbana/'+id+'.bin',base)))
   for(const q of [...vias.map(v=>v[3]),...predios.map(v=>v[3]),...zonas.map(v=>v[1]),arboles].flat()){q[0]/=10;q[1]/=10}
   const d=[vias,predios.filter(e=>!tunal.sustituye(e[0],id)),zonas,arboles];tunal.arboladoOnce(id,d);espacio.registrar(id,d)
  }
 }
 const cota=()=>altura(p.x,p.z)+piso.offset+(piso.enCerro?0:piso.apoyo()),llegar=(x,z)=>{Object.assign(p,{x,z,a:0,seat:null,v:0});piso.instalar()}
 function andar(x,z,dt){p.a=atan2(x-p.x,p.z-z);return control.step(dt,1,0,false,false,piso)}
 function ir(x,z,que,cerca=.15,tope=60){
  let y=cota();for(let t=0;t<tope;t+=.02){
   const d=hypot(x-p.x,z-p.z);if(d<cerca)return
   const hit=andar(x,z,min(.02,d/2));assert.ok(!hit,`${que}: choca en (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) a ${cota().toFixed(2)}`)
   assert.ok(abs(cota()-y)<.47,`${que}: escalón de ${(cota()-y).toFixed(2)} m en (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);y=cota()
  }
  assert.fail(`${que}: no llega a (${x.toFixed(1)}, ${z.toFixed(1)}), queda en (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`)
 }
 const en=(e,t,d)=>e.L.xz(e.s(t),d)
 // De la calle al andén del lado m y de vuelta. En las terminales el andén va a ras de la puerta; en las otras dos hay una grada por lado.
 const calle={tunal:[-9,0],juan:[-7,0],manitas:[-5,-8]},g=(e,m)=>(C.GRADA(e,m)[0]+C.GRADA(e,m)[1])/2
 const puerta=(e,m)=>(e.puertas.find(([d])=>d*m>0)??e.puertas[0])[0],paso=(e,m)=>{const q=e.pasos.find(q=>puerta(e,m)>q.d0&&puerta(e,m)<q.d1);return q.d0+(q.n>>1)*C.PASILLO+C.PASILLO/2}
 const arriba=(e,m)=>e.sube?e.va+C.LARGOGRADA(e,m)+.8:e.eje+2,lado=(e,m)=>m*(e.sube?g(e,m):C.BORDE+1.6)
 function entrar(e,m){
  if(e.id==='paraiso'){llegar(-4068.5,17891);ir(-4048,17893,e.id+', escalinata')}else llegar(...en(e,...calle[e.id]))
  ir(...en(e,-1.6,puerta(e,m)),e.id+', plaza');ir(...en(e,1,paso(e,m)),e.id+', puerta');ir(...en(e,e.filtro+.9,paso(e,m)),e.id+', torniquete')
  if(e.sube){if(puerta(e,m)*m<0)ir(...en(e,e.va-1,lado(e,m)),e.id+', vestíbulo')}else ir(...en(e,e.eje-1,lado(e,m)),e.id+', rodea la media vuelta')
  ir(...en(e,arriba(e,m),lado(e,m)),e.id+', andén')
  assert.ok(abs(cota()-e.anden)<.05,`${e.id}: el andén queda a ${cota().toFixed(2)} y no a ${e.anden}`)
 }
 function salir(e,m){
  ir(...en(e,arriba(e,m)+.1,lado(e,m)),e.id+', a la salida',.3)
  if(e.sube){ir(...en(e,e.va-1,lado(e,m)),e.id+', bajando')}else ir(...en(e,e.eje-1,lado(e,m)),e.id+', rodea la media vuelta');ir(...en(e,e.filtro+.9,paso(e,m)),e.id+', vestíbulo');ir(...en(e,-1.7,puerta(e,m)),e.id+', salida')
  if(e.id==='paraiso'){ir(-4048,17893,'rellano');ir(-4068.5,17891,'escalinata abajo')}else ir(...en(e,...calle[e.id]),e.id+', plaza de salida')
  assert.ok(!piso.enCerro,e.id+': vuelve a pisar la calle')
 }
 const cuadro=dt=>{piso.actualizar(dt);control.step(dt,0,0,false,false,piso)}
 const largos=[]
 function viajar(e,f,m){
  const que=e.id+' a '+f.id
  // Aguarda en la orilla y sube cuando pasa una cabina, como en la vida real.
  ir(...en(e,arriba(e,m)+4.5,m*(C.CARRIL+1.7)),que+', orilla')
  let c=null;for(let t=0;t<30&&!c;t+=.04){cuadro(.04);c=C.cabinas.find(c=>c.puerta>.95&&c.e===e.k&&hypot(c.x-p.x,c.z-p.z)<2&&hypot(c.x+c.u*.9-p.x,c.z+c.v*.9-p.z)<1.95)??null}
  assert.ok(c,que+': no pasa ninguna cabina')
  for(let t=0;t<4&&C.aBordo()!==c;t+=.03){piso.actualizar(.03);p.a=atan2(c.x-p.x,p.z-c.z);control.step(.03,1,0,false,false,piso)}
  assert.equal(C.aBordo(),c,que+': no queda a bordo')
  let dura=0,previa=cota(),salto=0;for(;dura<500;dura+=.05){
   cuadro(.05);assert.equal(C.aBordo(),c,`${que}: se cae de la cabina a los ${dura.toFixed(0)} s`);salto=max(salto,abs(cota()-previa));previa=cota()
   // En las terminales el andén está a ras de tierra; afuera del Tunal la cabina va baja sólo dentro del cercado.
   const baja=c.e>=0||C.estaciones.some(e=>{if(!e.cerca)return false;const [s,d]=e.L.sd(p.x,p.z);return e.t(s)>e.cerca[0]-1&&e.t(s)<e.cerca[1]&&abs(d)<e.cerca[2]-1.2})
   assert.ok(cota()-altura(p.x,p.z)>(baja?.15:2.4),que+`: la cabina roza el suelo en (${p.x.toFixed(0)}, ${p.z.toFixed(0)}), ${(cota()-altura(p.x,p.z)).toFixed(1)} m`)
   // Empujar contra las paredes en plena marcha.
   if(dura>30&&dura<33)for(let i=0;i<4;i++){p.a=i*1.57+dura;control.step(.05,1,0,false,true,piso)}
   if(c.e===f.k&&c.puerta>.99){const [s]=f.L.sd(p.x,p.z);if(f.t(s)>arriba(f,m)+2.2&&f.t(s)<f.fondo-5)break}
  }
  assert.ok(dura<500,que+': no llega');assert.ok(salto<.4,que+': salta '+salto.toFixed(2));assert.match(C.viaje.letrero(p),/TransMiCable/);largos.push(que+' '+dura.toFixed(0)+' s')
  // Bajar caminando hacia afuera mientras la cabina avanza.
  for(let t=0;t<5&&C.aBordo();t+=.03){piso.actualizar(.03);const x=p.x-c.v*2,z=p.z+c.u*2;p.a=atan2(x-p.x,p.z-z);control.step(.03,1,0,false,false,piso)}
  assert.ok(!C.aBordo()&&abs(cota()-f.anden)<.05,que+': no pudo bajarse')
  const l=Math.sign(f.L.sd(p.x,p.z)[1]);for(let i=0;i<20;i++){const [s]=f.L.sd(p.x,p.z);andar(...f.L.xz(s,l*(C.CARRIL+2.4)),.03)}
  return l
 }
 const [T,J,M,F]=C.estaciones
 // Subiendo se va por la derecha; bajando, por la izquierda.
 for(const [a,b,m] of [[T,J,1],[J,M,1],[M,F,1],[F,M,-1],[M,J,-1],[J,T,-1],[T,F,1]]){entrar(a,m);const l=viajar(a,b,m);salir(b,l)}
 // Nadie cae al foso ni atraviesa los muros empujando.
 for(const e of C.estaciones)for(const m of [-1,1]){
  entrar(e,m)
  for(let t=arriba(e,m)+1.2;t<e.fondo-2;t+=2.3)for(const d of [0,m*(e.W+4)]){
   const [x,z]=en(e,t,m*(C.CARRIL+2.2));for(let i=0;i<600&&C.aBordo();i++)cuadro(.05)
   Object.assign(p,{x,z});cuadro(.01);if(C.aBordo())continue
   assert.ok(piso.enCerro&&abs(cota()-e.anden)<.05,'Sin piso en el andén de '+e.id)
   for(let i=0;i<45&&!C.aBordo();i++)andar(...en(e,t,d),.03)
   if(!C.aBordo())assert.ok(abs(cota()-e.anden)<.05,`${e.id}: se cae del andén en t=${t.toFixed(1)}`)
   else{// Se subió de paso: se baja por la misma puerta antes de seguir.
    const c=C.aBordo();for(let i=0;i<60&&C.aBordo();i++){piso.actualizar(.03);const x=p.x-c.v*2,z=p.z+c.u*2;p.a=atan2(x-p.x,p.z-z);control.step(.03,1,0,false,false,piso)}
    assert.ok(!C.aBordo(),e.id+': no se pudo bajar en el andén')
   }
  }
 }
 // Como lo juega cualquiera, no sólo por la mitad: en diagonal, rozando el muro y la baranda, andando y corriendo, a 20 y 60 cuadros por
 // segundo, con los subpasos de juego.js. De la puerta al andén y de vuelta a la plaza.
 function jugar(e,t,d,corre,dt,que,cerca=.4){
  const [x,z]=en(e,t,d);for(let s=0;s<24;s+=dt){if(hypot(x-p.x,z-p.z)<cerca)return;const it=Math.ceil(dt/.016);p.a=atan2(x-p.x,p.z-z);for(let i=0;i<it;i++)control.step(dt/it,1,0,corre,corre,piso);piso.actualizar(dt)}
  const [s,w]=e.L.sd(p.x,p.z);assert.fail(`${que}: se queda pegado en t=${e.t(s).toFixed(2)}, d=${w.toFixed(2)}, a ${(cota()-e.piso).toFixed(2)} m del vestíbulo`)
 }
 let subidas=0
 for(const e of C.estaciones)for(const m of [-1,1])for(const [corre,dt] of [[false,1/60],[true,1/60],[true,.05]])for(const [a,b,f] of [[-.85,.95,.02],[.1,-.45,.98],[.8,.3,.3],[.8,-.95,.02]]){
  const c=puerta(e,m),q=e.pasos.find(q=>c>q.d0&&c<q.d1),w=e.W-C.PARED,[g0,g1]=C.GRADA(e,m),v=e.puertas[0][1]-.35,x=(q.d0+q.d1)/2+b*(q.d1-q.d0)/2,fila=m*(e.sube?g0+.05+f*(g1-g0-.1):4.5+f*(w-4.7-(m<0?2.5:0)))
  const que=`${e.id}, ${corre?'corriendo':'andando'} a ${(1/dt).toFixed(0)} cuadros (${a}, ${b}, ${f}, ${m})`
  llegar(...en(e,-1.6,c+a*v));jugar(e,e.filtro+1.1,x,corre,dt,que+', torniquete');if(e.sube){if(c*m<0)jugar(e,e.va-.9,m*(g0+.6),corre,dt,que+', cruza')}else jugar(e,e.eje-1,m*5.7,corre,dt,que+', rodea')
  jugar(e,arriba(e,m)+.7,fila,corre,dt,que+', sube');assert.ok(abs(cota()-e.anden)<.1,que+': no queda en el andén')
  if(e.sube){jugar(e,e.va-.8,fila,corre,dt,que+', baja');assert.ok(abs(cota()-e.piso)<.1,que+': no baja al vestíbulo');if(c*m<0)jugar(e,e.filtro+.9,c,corre,dt,que+', cruza de vuelta')}else jugar(e,e.eje-1,m*5.7,corre,dt,que+', rodea de vuelta')
  jugar(e,e.filtro+.9,x,corre,dt,que+', vestíbulo');jugar(e,-1.6,c+a*v,corre,dt,que+', sale');subidas++
 }
 // Quien cae al foso sale a la calle y desde ahí puede volver a entrar caminando.
 for(const e of C.estaciones){
  llegar(...en(e,arriba(e,1)+1,0));for(let i=0;i<400&&(!i||C.aBordo());i++)cuadro(.05);cuadro(.02);assert.ok(!piso.enCerro&&e.t(e.L.sd(p.x,p.z)[0])<-1,e.id+': quien cae al foso no sale a la calle')
  if(e.id==='paraiso')ir(-4048,17893,'del foso a la escalinata');ir(...en(e,-1.6,e.puerta),e.id+', del foso a la puerta');ir(...en(e,1,e.puerta),e.id+', del foso adentro');assert.ok(abs(cota()-e.piso)<.05,e.id+': no vuelve a entrar')
 }
 // Quien aparece en cualquier punto de adentro queda sobre un piso o sale a la puerta, y de ahí se puede caminar.
 for(const e of C.estaciones)for(let t=1.2;t<e.fondo-1;t+=3.1)for(let d=-e.W+1;d<e.W-.9;d+=2.3){
  llegar(...en(e,t,d));cuadro(.02);if(C.aBordo())continue
  const x=p.x,z=p.z;let lejos=0
  for(let g=0;g<8&&lejos<.6;g++){Object.assign(p,{x,z});piso.instalar();cuadro(.02);const a=p.x,b=p.z;for(let i=0;i<20;i++){andar(a+4*Math.cos(g*.785),b+4*Math.sin(g*.785),.03);piso.actualizar(.03)}lejos=max(lejos,hypot(p.x-a,p.z-b))}
  assert.ok(lejos>=.6,`${e.id}: se queda atrapado en t=${t.toFixed(1)}, d=${d.toFixed(1)}`)
 }
 // Por dentro tampoco se mete uno en el muro del frente.
 for(const e of C.estaciones)for(const m of [-1,1]){const d=puerta(e,m)+m*3.6;if(abs(d)>e.W-.8||!e.sube||puerta(e,m)*m<0)continue;entrar(e,m);ir(...en(e,arriba(e,m),lado(e,m)),'grada',.4);ir(...en(e,e.filtro+.9,paso(e,m)),'vuelve',.3);ir(...en(e,1,paso(e,m)),'vestíbulo',.3);for(let i=0;i<60;i++){andar(...en(e,-3,d),.03);piso.actualizar(.03)}const t=e.t(e.L.sd(p.x,p.z)[0]);assert.ok(t>.4||t<-.1,`${e.id}: se mete en el muro del frente, t=${t.toFixed(2)}`)}
 // Desde afuera no se atraviesan las paredes.
 for(const e of C.estaciones)for(const [t,d,T,D] of [[e.fondo/2,e.W+3,e.fondo/2,0],[e.fondo/2,-e.W-3,e.fondo/2,0],[e.fondo+7,6,e.fondo/2,6]]){
  llegar(...en(e,t,d));for(let i=0;i<140;i++)andar(...en(e,T,D),.03);const [s,w]=e.L.sd(p.x,p.z);assert.ok(!(e.t(s)>.6&&e.t(s)<e.fondo-.6&&abs(w)<e.W-.6),`${e.id}: se atraviesa el muro desde (${t.toFixed(0)}, ${d})`)
 }
 // Lo de adentro se arma por turnos cortos, sin caras rotas, y la gente pisa el piso de verdad. Las cabinas de lejos siguen livianas.
 const N=await importar('cableBolivarInterior'),K=await importar('cableBolivarCabina')
 const cuenta=()=>{const o={caras:0,turno:0,mayor:0};o.b={face(m,p,c,uv){assert.ok(p.flat().every(Number.isFinite)&&/^#[0-9a-f]{6}$/.test(c)&&(!uv||uv.length===2*p.length),'Cara rota de '+m+' '+c);o.caras+=p.length-2;o.turno++},rod(m,c,a,b,r,s,l=7){assert.ok([...a,...b,r,s].every(Number.isFinite),'Tubo roto');o.caras+=2*l;o.turno++}};return o}
 let adentro=0
 for(const [k,e] of C.estaciones.entries()){
  const o=cuenta();for(const _ of N.interior(o.b,k,'vidrio')){o.mayor=max(o.mayor,o.turno);o.turno=0}
  assert.ok(o.caras>6000&&o.caras<22000&&max(o.mayor,o.turno)<200,`${e.id}: ${o.caras} triángulos por dentro, ${o.mayor} en un turno`);adentro+=o.caras
  for(const g of N.gente(k)){for(let i=0;i<40;i++)N.andar(g,.5);const [s,d]=e.L.sd(g.x,g.z),pisos=[];C.pisosEn(e,e.t(s),d,q=>pisos.push(q));const cuarto=e.sube&&e.t(s)>e.va&&g.y<e.piso+.01||!e.sube;assert.ok(pisos.some(q=>abs(q-g.y)<.12)||cuarto&&abs(g.y-e.piso)<.01,`${e.id}: alguien no pisa el piso en t=${e.t(s).toFixed(1)}, d=${d.toFixed(1)}`)}
 }
 const cerca=cuenta(),lejos=cuenta();K.cabina(cerca.b,2);K.vidrios(cerca.b,'vidrio');K.cabina(lejos.b,0);assert.ok(cerca.caras<1200&&lejos.caras<70,`Cabina de ${cerca.caras} y ${lejos.caras} triángulos`)
 assert.ok(D.pilonas.length===21&&C.CABINAS>150)
 console.log(`TransMiCable · ${C.CABINAS} cabinas, vuelta de ${(C.VUELTA/60).toFixed(1)} min · ${largos.join(' · ')} · ${subidas} subidas y bajadas sin trabarse · ${adentro} triángulos por dentro de las cuatro`)
}finally{await rm(tmp,{recursive:true,force:true})}
process.exit(0)
