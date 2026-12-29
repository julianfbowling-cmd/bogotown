// node source/candelaria/comercio.mjs: reparte los negocios de La Candelaria entre sus casas y escribe dist/candelariaComercioDatos.js.
// Los sitios y los oficios salen de OpenStreetMap (negocios_osm.json, sólo clase y coordenada); los avisos dicen el oficio, no
// el nombre del negocio. En Egipto, Belén y la Calle 9, donde el mapa casi no trae nada, va tienda de barrio cada tantas casas.
import {readFile,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const dist=new URL('../../dist/',import.meta.url),{hypot,max,min,round,floor}=Math
globalThis.fetch=async p=>new Response(await readFile(new URL(p,dist)))
const {altura,cargarPagina}=await import('../../dist/relieve.js'),{casasCelda,celdasTejido}=await import('../../dist/candelariaTejido.js'),{oficios}=await import('../../dist/candelariaComercio.js')
const negocios=JSON.parse(await readFile(new URL('negocios_osm.json',import.meta.url),'utf8')),nombres=Object.keys(oficios)
const frentes=[],calles=[],placas=[]
for(const id of celdasTejido){
 let d;for(const k of ['urbana/','norte/',''])try{d=JSON.parse(gunzipSync(await readFile(new URL('ciudad/'+k+id+'.bin',dist))));break}catch{}
 const [i,j]=id.split('_').map(Number);for(const a of [-140,140])for(const b of [-140,140])await cargarPagina(i*256+a,j*256-115+b).catch(()=>{})
 for(const p of d[1])p[3]=p[3].map(q=>[q[0]/10,q[1]/10])
 for(const v of d[0])if(/^(Calle|Carrera)/.test(v[2])){const p=v[3].map(q=>[q[0]/10,q[1]/10]);for(let q=1;q<p.length;q++)calles.push([v[2],p[q-1],p[q]])}
 for(const c of casasCelda(d,id,altura))c.p.forEach((a,q)=>{const b=c.p[(q+1)%c.p.length],l=hypot(b[0]-a[0],b[1]-a[1]);if((a[2]===1||a[2]===2)&&l>2)frentes.push({id:c.id,casa:c,q,a,b,l})})
}
const enFrente=(f,x,z)=>{const u=(f.b[0]-f.a[0])/f.l,v=(f.b[1]-f.a[1])/f.l,m=min(1.1,f.l/2),t=max(m,min(f.l-m,(x-f.a[0])*u+(z-f.a[1])*v)),X=f.a[0]+u*t,Z=f.a[1]+v*t;return [hypot(X-x,Z-z),X,Z]}
const puestos=[]
const cabe=(X,Z)=>puestos.every(p=>hypot(p.x-X,p.z-Z)>3.4)
for(const [oficio,x,z] of negocios){
 const l=frentes.map(f=>[...enFrente(f,x,z),f]).filter(q=>q[0]<13).sort((a,b)=>a[0]-b[0])
 for(const [,X,Z,f] of l.slice(0,5)){if(!cabe(X,Z)||puestos.some(p=>p.oficio===oficio&&(hypot(p.x-X,p.z-Z)<8||p.id===f.id&&/ho/.test(oficio))))continue;puestos.push({id:f.id,x:X,z:Z,oficio});break}
}
const reales=puestos.length
// Barrio: calles sin datos, con un oficio cada dos o tres casas.
const ralas=[[[2560.5,9229],[2562.8,9364.7],[2559,9410]],[[2574,9072],[2604,9067],[2626,9069],[2656,9083],[2688,9072]],[[2626,9069],[2637,9096],[2649,9146],[2645,9219],[2670,9247],[2688,9288]],[[2577,9149],[2649,9146]],[[2087,9453],[2199,9454],[2390,9448],[2564,9434]],[[2204,9364],[2353,9383]],[[2095,9284],[2087,9453]],[[2094,9165],[2432,9216]],[[2199,9174],[2182,9301]],[[2442,9160],[2433,9229]],[[2564,9090],[2432,9085]],[[2331,9078],[2323,9188]]]
// En el resto del centro, los huecos largos llevan lo que se ve allá entre un café y otro.
const llenas=calles.filter(([n,a,b])=>{const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;return x>1860&&x<2470&&z>8480&&z<9180&&!/Avenida/.test(n)}).map(([,a,b])=>[a,b])
// La Calle 10 es peatonal y no está entre las vías con carros.
llenas.push([[2012,9045],[2095,9053.5],[2120,9056],[2180,9061.5],[2240,9067],[2300,9074]])
const centro='artesanias cafe libros restaurante galeria tienda papeleria hostal pan artesanias barberia joyas rapida libros'.split(' ')
const barrio='tienda pan rapida barberia frutas papeleria restaurante lavanderia drogueria cafe tienda artesanias'.split(' ')
let turno=0
for(const [ejes,lista,salto,aire] of [[ralas,barrio,13,11],[llenas,centro,7,11.5]])for(const eje of ejes)for(let i=1;i<eje.length;i++){const [a,b]=[eje[i-1],eje[i]],l=hypot(b[0]-a[0],b[1]-a[1])
 for(let t=salto/2;t<l;t+=salto)for(const lado of [-1,1]){
  const x=a[0]+(b[0]-a[0])*t/l-(b[1]-a[1])/l*lado*6,z=a[1]+(b[1]-a[1])*t/l+(b[0]-a[0])/l*lado*6;turno++;if(aire<12&&(turno*7+lado)%5===0)continue
  if(puestos.some(p=>hypot(p.x-x,p.z-z)<aire))continue
  const q=frentes.map(f=>[...enFrente(f,x,z),f]).filter(q=>q[0]<8.5).sort((a,b)=>a[0]-b[0])[0];if(!q||!cabe(q[1],q[2]))continue
  puestos.push({id:q[3].id,x:q[1],z:q[2],oficio:lista[turno%lista.length]})
 }}
// Aviso, color y palabra: que ningún vecino los repita.
const hash=(x,z,k)=>{let h=Math.imul(round(x*10)^k*0x9e3779b1,0x85ebca6b)^Math.imul(round(z*10),0xc2b2ae35);h^=h>>>13;h=Math.imul(h,0x27d4eb2f);return ((h^h>>>15)>>>0)/4294967296}
for(const [i,p] of puestos.entries()){
 const antes=puestos.slice(0,i),cerca=antes.filter(q=>hypot(q.x-p.x,q.z-p.z)<24),pegado=antes.filter(q=>hypot(q.x-p.x,q.z-p.z)<13),pal=oficios[p.oficio].palabras
 const libre=(n,k,ocupado)=>{let v=floor(hash(p.x,p.z,k)*n);for(let q=0;q<n&&ocupado(v);q++)v=(v+1)%n;return v}
 p.palabra=libre(pal.length,1,v=>cerca.some(q=>q.oficio===p.oficio&&q.palabra===v))
 p.aviso=libre(5,2,v=>pegado.some(q=>q.aviso===v));p.color=libre(6,3,v=>pegado.some(q=>q.color===v))
}
// Placas con el nombre de la calle en las esquinas: dos frentes seguidos de la misma casa que miran a calles distintas.
const viejos={'Calle 12':'CALLE DEL SOL'}
const mirada=f=>{let m=null;const mx=(f.a[0]+f.b[0])/2,mz=(f.a[1]+f.b[1])/2,ux=(f.b[0]-f.a[0])/f.l,uz=(f.b[1]-f.a[1])/f.l;for(const [n,a,b] of calles){const l=hypot(b[0]-a[0],b[1]-a[1]);if(l<1||Math.abs(((b[0]-a[0])*ux+(b[1]-a[1])*uz)/l)<.85)continue;const t=max(0,min(1,((mx-a[0])*(b[0]-a[0])+(mz-a[1])*(b[1]-a[1]))/l/l)),e=hypot(a[0]+(b[0]-a[0])*t-mx,a[1]+(b[1]-a[1])*t-mz);if(e<9&&(!m||e<m[1]))m=[n,e]}return m?.[0]}
for(const f of frentes){
 if(f.l<2.6)continue
 for(const s of [1,2]){const g=frentes.find(g=>g.casa===f.casa&&g.q===(f.q+s)%f.casa.p.length);if(!g||g.l<2.6)continue
  const n=mirada(f),m=mirada(g);if(!n||!m||n===m)break
  // f termina en la esquina y g arranca en ella.
  for(const [h,u,nombre] of [[f,f.l-.85,n],[g,.85,m]]){
   const x=h.a[0]+(h.b[0]-h.a[0])*u/h.l,z=h.a[1]+(h.b[1]-h.a[1])*u/h.l,viejo=nombre==='Carrera 2'&&z>8600&&z<8715?'CALLEJÓN DEL EMBUDO':viejos[nombre]
   if(!placas.some(p=>p[3]===nombre.toUpperCase()&&hypot(p[1]-x,p[2]-z)<14))placas.push([h.id,+x.toFixed(1),+z.toFixed(1),nombre.toUpperCase(),...viejo?[viejo]:[]])}
  break}
}
puestos.sort((a,b)=>a.id-b.id||a.x-b.x);placas.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
await writeFile(new URL('candelariaComercioDatos.js',dist),`// Generado por source/candelaria/comercio.mjs. No editar a mano. Sitios y oficios: © colaboradores de OpenStreetMap (ODbL).
// [predio, x, z, oficio, palabra, aviso, color]
export const nombres=${JSON.stringify(nombres)}
export const negocios=[
${puestos.map(p=>JSON.stringify([p.id,+p.x.toFixed(1),+p.z.toFixed(1),nombres.indexOf(p.oficio),p.palabra,p.aviso,p.color])).join(',\n')}
]
// Placas de esquina: [predio, x, z, nombre, nombre viejo].
export const placas=${JSON.stringify(placas)}
`)
const cuenta={};for(const p of puestos)cuenta[p.oficio]=(cuenta[p.oficio]||0)+1
console.log({reales,total:puestos.length,placas:placas.length,cuenta})
process.exit(0)
