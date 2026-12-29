// Dónde se paran los puestos de comida de estaciones, universidades y avenidas de comercio: deja dist/puestosCalle.js.
//   node source/calle/puestos.mjs parte de salida.json     busca un pedazo de la ciudad (unos 60 s por cada 100 sitios)
//   node source/calle/puestos.mjs --unir a.json b.json ... escribe el módulo
// Cada sitio se prueba con la misma regla del juego (ubicar en vendedores.js) y con el mundo armado: andén ancho, lejos de
// cebras y ciclorrutas, sin puertas al frente ni al lado y con más de un metro libre por detrás.
import {readFileSync,writeFileSync} from 'node:fs'
import {barrio,cargar,pisoEn} from './mundo.mjs'
const {hypot,round,sin,cos,min,max}=Math,arg=process.argv.slice(2)
if(arg[0]==='--unir'){
 const todos=arg.slice(1).flatMap(f=>JSON.parse(readFileSync(f))),quedan=[]
 for(const q of todos){
  // Ni pegados ni más de tres a la vista: cada puesto de fruta son 3.072 triángulos.
  const cerca=quedan.filter(o=>hypot(o[0]-q[0],o[1]-q[1])<110)
  if(cerca.length<3&&!cerca.some(o=>hypot(o[0]-q[0],o[1]-q[1])<26||quedan.filter(b=>hypot(b[0]-o[0],b[1]-o[1])<110).length>2))quedan.push(q)
 }
 writeFileSync(new URL('../../dist/puestosCalle.js',import.meta.url),'// Generado por source/calle/puestos.mjs. No editar a mano.\n// [x, z, clase, centímetros del piso sobre el terreno]: 0 estación de TransMilenio, 1 universidad, 2 avenida de comercio.\nexport const puestosCalle='+JSON.stringify(quedan)+'\n')
 console.log(quedan.length,'puestos',[0,1,2].map(k=>quedan.filter(q=>q[2]===k).length).join(' '))
 process.exit(0)
}
const {estacionesDistritales}=await cargar('estacionesTM'),{celdasCasas}=await cargar('casasIndice'),{universidades}=await cargar('universidadesNorteDatos'),{occidente}=await cargar('universidadesOccidenteDatos')
const geo=(lat,lon)=>{const n=(lat-4.6771797)*110585,e=(lon+74.0526848)*110954;return [-.4579*n+.889*e,-.889*n-.4579*e]}
const centro=r=>[r.reduce((s,p)=>s+p[0],0)/r.length,r.reduce((s,p)=>s+p[1],0)/r.length]
const metas=[]
for(const e of estacionesDistritales)metas.push({x:e[2],z:e[3],k:0,n:2,r0:9,r1:85})
for(const q of [...universidades,...occidente])metas.push({x:centro(q.lindero)[0],z:centro(q.lindero)[1],k:1,n:2,r0:20,r1:330,borde:q.lindero})
// Javeriana, Andes, Nacional por la 45 y por la 30, Tadeo, Central, Externado, Pedagógica, Distrital, Santo Tomás, Gran Colombia, Konrad Lorenz.
for(const [a,o] of [[4.6285,-74.0648],[4.6019,-74.0668],[4.6349,-74.0815],[4.6383,-74.0862],[4.6066,-74.0690],[4.6052,-74.0711],[4.5955,-74.0688],[4.6584,-74.0617],[4.6282,-74.0654],[4.6373,-74.0628],[4.5987,-74.0752],[4.6496,-74.0616]]){const [x,z]=geo(a,o);metas.push({x,z,k:1,n:2,r0:0,r1:150})}
const azar=(i,j)=>{let h=Math.imul(i^0x9e3779b1,0x85ebca6b)^Math.imul(j+77,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x27d4eb2f);return (h^h>>>13)>>>0}
for(const [id,q] of celdasCasas){
 if(!Array.isArray(q))continue
 const [i,j]=id.split('_').map(Number),cada=/^(planaMercado|an_centro|an_cruces|an_santos)/.test(q[1])?2:/^(bosa|porvenir|plana|ob|conjuntosPopular)/.test(q[1])?11:/^ladera/.test(q[1])?26:0
 if(cada&&azar(i,j)%cada===0)metas.push({x:i*256,z:j*256-115,k:2,n:1,r0:0,r1:170,avenida:true})
}
const parte=+arg[0],de=+arg[1],E=await cargar('espacio'),V=await cargar('vendedores'),{invasionTM}=await cargar('carrilTM'),{bloqueoTM}=await cargar('pisoTM'),{excavado}=await cargar('desniveles'),{hueco94}=await cargar('hundido'),{offsetPuente}=await cargar('viaductos')
const {mats}=await cargar('render'),hallados=[]
for(const [n,m] of metas.entries()){
 if(n%de!==parte)continue
 // Primero sólo los datos: hallar bordillos candidatos sin armar las cuadras.
 const M=await barrio(m.x,m.z,m.r1,null),todos=M.celdas.map(q=>q.d),cand=[]
 for(const {d} of M.celdas)for(const r of d[4])for(let i=1;i<r.length;i++){
  const [x,z]=r[i-1],dx=r[i][0]-x,dz=r[i][1]-z,l=hypot(dx,dz)
  for(let s=4;s<l-3;s+=6){
   const X=x+dx/l*s,Z=z+dz/l*s;let e=hypot(X-m.x,Z-m.z)
   if(e<m.r0||e>m.r1)continue
   if(m.borde)e=min(...m.borde.map(([a,b])=>hypot(a-X,b-Z)))
   if(m.borde&&e>30)continue
   if(m.avenida){let clase=0,cerca=99;for(const v of d[0])for(const p of v[3]){const q=hypot(p[0]-X,p[1]-Z);if(q<cerca+(v[1]?20:0)&&v[1]===1){cerca=q;clase=1}}if(!clase||cerca>60)continue}
   cand.push([e,X,Z])
  }
 }
 cand.sort((a,b)=>a[0]-b[0])
 const buenos=[]
 for(const [,x,z] of cand){
  if(buenos.length>=m.n*8)break
  if(buenos.some(b=>hypot(b.x-x,b.z-z)<34)||V.cercaDePuesto(todos,x,z,30))continue
  const q=V.ubicar({x,z,desplazar:[0]},todos.map(V.derivar))
  if(!q)continue
  let ok=true
  for(const t of [-1.7,-.8,0,.8,1.7]){
   for(const f of [-1.4,-.6,0,.6,1.4,2.1])if(E.bloqueo(q.x+q.ux*t+q.nx*f,q.z+q.uz*t+q.nz*f,.3,null,false)||invasionTM(q.x+q.ux*t+q.nx*f,q.z+q.uz*t+q.nz*f,.8)||bloqueoTM(q.x+q.ux*t+q.nx*f,q.z+q.uz*t+q.nz*f,.8)||excavado(q.x,q.z,2.5)||hueco94(q.x,q.z)||offsetPuente(q.x,q.z,0,NaN)>.13)ok=false
   // Nada de separadores: por detrás no puede venir otra calzada.
   if(E.calleCercana(q.x+q.nx*2.4,q.z+q.nz*2.4)[0]<3.4)ok=false
  }
  if(ok)buenos.push(q)
 }
 M.soltar()
 // Ahora con las cuadras armadas: puertas y garajes.
 let puestos=0
 for(const q of buenos){
  if(puestos>=m.n)break
  const A=await barrio(q.x,q.z,30,2),datosA=A.celdas.map(c=>V.derivar(c.d)),r=V.ubicar({x:q.x-q.nx*3.4,z:q.z-q.nz*3.4,desplazar:[0]},datosA)
  if(r&&hypot(r.x-q.x,r.z-q.z)<.6){
   // Detrás de la franja de losas el piso baja unos veinte centímetros. El mueble va parejo: nada de escalones debajo.
   const bajo=[[-.7,0],[0,0],[.7,0],[0,-.35],[0,.35],[-1.2,-1],[1.2,-1],[0,.7]].map(([t,f])=>pisoEn(A,r.x+r.ux*t+r.nx*f,r.z+r.uz*t+r.nz*f)),pisos=bajo.slice(0,5).map(q=>q[0])
   // En el pasto de un parque o de un separador nadie pone el puesto: tiene que haber piso duro hasta el paso.
   if(bajo.some(q=>q[1]===mats.grass||q[1]===mats.road)){A.soltar();continue}
   if(min(...pisos)>0&&max(...pisos)<.35&&max(...pisos)-min(...pisos)<.07){hallados.push([round(r.x*10)/10,round(r.z*10)/10,m.k,round(max(...pisos)*100)]);puestos++}
  }
  A.soltar()
 }
}
writeFileSync(arg[2],JSON.stringify(hallados));console.log(parte,metas.length,'metas',hallados.length,'puestos')
process.exit(0)
