// Ejes de las calles comerciales de Venecia, Fátima, Isla del Sol, La Coruña, Candelaria La Nueva, Arborizadora Alta y Jerusalén:
// salen de las vías de las celdas (OpenStreetMap, ODbL). Se escogieron por la parte de predios con comercio en Catastro.
//   node source/tunjuelitoOccidente/comercio.mjs        escribe dist/tunjuelitoOccidenteCalles.js
import {writeFileSync} from 'node:fs'
import {leerCelda} from '../parques/comun.mjs'
const {hypot,round,floor,min,max}=Math,r1=v=>round(v*10)/10
// clave: [[nombre de la vía, x0, x1, z0, z1], ...]
const calles={
 dg47:[['Diagonal 47A Sur',-4720,-3900,12400,12860],['Diagonal 47 Sur',-4600,-3900,12400,12860],['Diagonal 46A Sur',-4500,-3900,12400,12860]],
 cr54:[['Carrera 54',-4585,-4390,12440,13270]],
 cr33f:[['Avenida Carrera 33',-3990,-3458,13200,14155],['Calle 51 Sur',-4050,-3700,12980,13240]],
 cl67b:[['Calle 67B Sur',-5552,-5360,13590,13972]],
 cl59c:[['Calle 59C Sur',-5165,-4745,14765,15120],['Carrera 48G',-5050,-4795,14605,14865]],
 cl64:[['Calle 64 Sur',-4440,-3600,15518,15640]],
 cr42:[['Carrera 42',-5360,-5195,16170,16292]],
 cl76:[['Calle 76A Sur',-6790,-6030,16135,16360],['Transversal 49C',-6052,-5940,16015,16295],['Calle 75D Sur',-6790,-6580,15995,16075]]}
const celda=new Map(),leer=id=>{if(!celda.has(id))celda.set(id,leerCelda(id));return celda.get(id)}
const ejes={}
for(const [k,l] of Object.entries(calles)){
 const e=ejes[k]=[]
 for(const [n,x0,x1,z0,z1] of l){
  let T=[]
  for(let i=floor((x0+128)/256);i<=floor((x1+128)/256);i++)for(let j=floor((z0+243)/256);j<=floor((z1+243)/256);j++)for(const v of leer(i+'_'+j)?.[0]??[]){
   if(v[2]!==n)continue
   const p=v[3].map(q=>[q[0]/10,q[1]/10]).filter(([x,z])=>x>=x0&&x<=x1&&z>=z0&&z<=z1);if(p.length>1)T.push(p)
  }
  // Los tramos que se tocan se vuelven uno, para que los metros de calle sigan de corrido.
  for(let hay=true;hay;){hay=false
   for(let a=0;a<T.length&&!hay;a++)for(let b=0;b<T.length&&!hay;b++){if(a===b)continue
    for(const q of [T[b],[...T[b]].reverse()])if(hypot(T[a].at(-1)[0]-q[0][0],T[a].at(-1)[1]-q[0][1])<.3){T[a]=[...T[a],...q.slice(1)];T.splice(b,1);hay=true;break}}}
  e.push(...T.map(p=>p.map(q=>q.map(r1))))
 }
}
writeFileSync(new URL('../../dist/tunjuelitoOccidenteCalles.js',import.meta.url),'// Generado por source/tunjuelitoOccidente/comercio.mjs. No editar a mano. © colaboradores de OpenStreetMap (ODbL).\nexport const ejes='+JSON.stringify(ejes)+'\n')
for(const k in ejes)console.log(k,ejes[k].length,'tramos',round(ejes[k].reduce((s,p)=>s+p.slice(1).reduce((t,q,i)=>t+hypot(q[0]-p[i][0],q[1]-p[i][1]),0),0)),'m')
