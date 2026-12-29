// node source/kennedyOccidente/datos.mjs   (unos segundos; escribe dist/kennedyOccidenteDatos.js)
// Tres listas para kennedyOccidenteParques.js:
// - arbolesFuera: árboles del mapa que caen dentro de un edificio de la cuadra vecina y salían por el techo. ciudad.js
//   sólo mira los edificios de la misma celda.
// - ventas: los parasoles de la plaza Las Flores, en el andén de la Avenida Carrera 80G donde caben: fuera de la calzada,
//   sin tapar un poste, una puerta ni el paso.
// - sinArcos: canchas del mapa donde los arcos quedarían en la calle o contra un muro.
import {readFile,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const salida=new URL('../../dist/kennedyOccidenteDatos.js',import.meta.url)
// Se parte sin nada de lo propio: si no, los arcos se estorbarían solos.
const {canchas}=await import('../../dist/canchasDatos.js')
await writeFile(salida,`export const arbolesFuera={},ventas=[],sinArcos=${JSON.stringify(Object.values(canchas).flat().map(c=>c.slice(0,2)))}\n`)
const {cargarCelda,espacio}=await import('../peatones/comun.mjs'),{zona,todas}=await import('../../dist/kennedyOccidenteParques.js')
const {hypot,round,floor,min,max,atan2,cos,sin}=Math,r1=v=>round(v*10)/10
const mias=new Set(zona.flatMap(([i,a,b])=>Array.from({length:b-a+1},(_,k)=>i+'_'+(a+k))))
const leer=async id=>{try{return JSON.parse(gunzipSync(await readFile(new URL('../../dist/ciudad/urbana/'+id+'.bin',import.meta.url))))}catch{return null}}
const dentro=(r,x,z)=>{let d=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)d=!d}return d}
const datos=new Map();for(const id of mias){const [i,j]=id.split('_').map(Number);for(const a of [-1,0,1])for(const b of [-1,0,1]){const q=(i+a)+'_'+(j+b);if(!datos.has(q))datos.set(q,await leer(q))}}
const arbolesFuera={};let n=0
for(const id of [...mias].sort()){
 const [i,j]=id.split('_').map(Number),cerca=[-1,0,1].flatMap(a=>[-1,0,1].flatMap(b=>a||b?datos.get((i+a)+'_'+(j+b))?.[1]??[]:[]))
 const malos=datos.get(id)[3].filter(([x,z])=>cerca.some(e=>dentro(e[3],x,z))).map(([x,z])=>[x/10,z/10])
 if(malos.length){arbolesFuera[id]=malos;n+=malos.length}
}
for(const id of mias)await cargarCelda(...id.split('_').map(Number))
// Canchas del mapa donde un arco caería en la calle, contra un muro o en otra cancha encimada.
const sinArcos=todas.filter(c=>c.L>=17&&[-1,1].some(s=>[-1.5,0,1.5].some(v=>[-.45,.4].some(e=>{const [x,z]=c.m.p(s*(c.L/2+e),v);return !espacio.fueraCalzada(x,z,.6)||espacio.bloqueo(x,z,.3,null,false)})))).map(c=>[c.x,c.z])
const ventas=[],vias=['-31_36','-31_37','-31_38','-32_37','-30_38','-30_37'].flatMap(id=>datos.get(id)[0].filter(v=>v[2]==='Avenida Carrera 80G'&&!v[6]))
for(const [ancho,,,r] of vias)for(let k=1;k<r.length;k++){
 const [a,b]=r[k-1].map(v=>v/10),[c,d]=r[k].map(v=>v/10),L=hypot(c-a,d-b),u=(c-a)/L,v=(d-b)/L
 for(let s=1.3;s<L;s+=2.75)for(const l of [-1,1]){
  const o=ancho/100+1.75,x=a+u*s-v*l*o,z=b+v*s+u*l*o,p=q=>[x-v*l*q,z+u*l*q]
  if(z<9425||z>9590||ventas.some(w=>hypot(w[0]-x,w[1]-z)<2.7)||ventas.length>=46)continue
  // La mesa mira hacia adentro del andén; por ahí queda el paso. Nunca en el separador.
  if(!espacio.fueraCalzada(x,z,1.15)||espacio.bloqueo(x,z,1.05,null,false)||espacio.bloqueo(...p(1.75),.55,null,false)||[1.75,3.5,5.5].some(q=>!espacio.fueraCalzada(...p(q),.6)))continue
  ventas.push([r1(x),r1(z),round(atan2(-v*l,-u*l)*100)/100+0,floor((sin(x*12.9898+z*78.233)*43758.5453%1+1)%1*3)])
 }
}
await writeFile(salida,`// Generado por source/kennedyOccidente/datos.mjs. No editar a mano.\n// Por cuadra, los árboles que caían dentro de un edificio de la vecina.\nexport const arbolesFuera=${JSON.stringify(arbolesFuera)}\n// Parasoles de la plaza Las Flores: x, z, rumbo de la mesa y qué vende (0 fruta, 1 verdura, 2 pescado).\nexport const ventas=${JSON.stringify(ventas)}\n// Canchas sin lugar para sus arcos: x, z.\nexport const sinArcos=${JSON.stringify(sinArcos)}\n`)
console.log(n,'árboles fuera en',Object.keys(arbolesFuera).length,'cuadras ·',ventas.length,'ventas');process.exit(0)
