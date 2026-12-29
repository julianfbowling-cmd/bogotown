// Gente y puestos de las calles comerciales y de los parques del occidente de Tunjuelito: escribe dist/tunjuelitoOccidenteGente.js.
//   node source/tunjuelitoOccidente/gente.mjs        después de predios.py y de comercio.mjs
// En la calle van por el andén, fuera de toda casa y de la calzada; en los parques, junto a las bancas, los juegos, los gimnasios y las
// canchas. Son adultos. Tope de 24 por celda; a la vez se ven los que permita vendedores.js.
import {writeFileSync} from 'node:fs'
import {leerCelda,celdaDe,azar} from '../parques/comun.mjs'
import {ejes as ejesComercio} from '../../dist/tunjuelitoOccidenteCalles.js'
import {sitios} from '../../dist/tunjuelitoOccidenteDatos.js'
const {hypot,cos,sin,floor,round,atan2,min,max}=Math,r=azar(7719),TOPE=24,cuenta=new Map(),r1=v=>+v.toFixed(1)
const datos=new Map(),celda=id=>{if(!datos.has(id)){const d=leerCelda(id);datos.set(id,d&&{vias:d[0].filter(v=>!v[6]).map(v=>[v[0]/100,v[3].map(([x,z])=>[x/10,z/10])]),predios:d[1].map(e=>e[3].map(([x,z])=>[x/10,z/10])),arboles:d[3].map(a=>[a[0]/10,a[1]/10])})}return datos.get(id)}
const cerca=(x,z)=>{const [i,j]=celdaDe(x,z).split('_').map(Number),l=[];for(const a of [-1,0,1])for(const b of [-1,0,1]){const d=celda((i+a)+'_'+(j+b));if(d)l.push(d)}return l}
const dentro=(q,x,z)=>{let s=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const [a,b]=q[i],[c,e]=q[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
const dl=(l,x,z,anillo)=>{let m=1e9;for(let i=anillo?0:1;i<l.length;i++){const [a,b]=l[(i||l.length)-1],u=l[i][0]-a,v=l[i][1]-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));m=min(m,hypot(x-a-u*t,z-b-v*t))}return m}
const libre=(x,z,aire=.45)=>cerca(x,z).every(d=>d.vias.every(([w,l])=>dl(l,x,z)>w+.55)&&d.predios.every(p=>!dentro(p,x,z)&&dl(p,x,z,true)>aire)&&d.arboles.every(a=>hypot(a[0]-x,a[1]-z)>.7))
const cupo=(x,z)=>{const c=celdaDe(x,z),n=cuenta.get(c)??0;if(n>=TOPE)return false;cuenta.set(c,n+1);return true}
const caminan=[],quietos=[],puestos=[]
// Los parques van primero, para que la calle no les quite el cupo.
const PARQUES=['parqueVenecia','muzu','sierra','parqueCandelaria','parqueMadelena','parqueEnsueno'],anillo=r=>[...r,r[0]]
for(const s of sitios.filter(s=>PARQUES.includes(s.id))){
 const torres=s.extras.filter(e=>e.t==='torreLuz').map(e=>e.p[0]),setos=s.extras.filter(e=>e.t==='seto').map(e=>e.linea),cosas=s.extras.filter(e=>e.t==='muebles').flatMap(e=>e.lista)
 const dentroDe=(x,z)=>dentro(s.lindero,x,z)&&dl(s.lindero,x,z,true)>.7
 const mallas=s.canchas.filter(([t])=>t==='sintetica').map(q=>q[1])
 // Lejos de todo lo que choca. enMalla: quien juega adentro de una cancha cercada no cruza su reja.
 const firme=(x,z,enMalla)=>dentroDe(x,z)&&s.edificios.every(e=>!dentro(e.p,x,z)&&dl(e.p,x,z,true)>.7)&&torres.every(t=>hypot(t[0]-x,t[1]-z)>.8)&&setos.every(l=>dl(l,x,z)>1)&&cosas.every(m=>hypot(m[1]-x,m[2]-z)>(m[0]==='juego'?1.9:.95))&&cerca(x,z).every(d=>d.vias.every(([w,l])=>dl(l,x,z)>w+1.2)&&d.arboles.every(a=>hypot(a[0]-x,a[1]-z)>1))&&mallas.every(q=>{const a=dentro(q,x,z);return enMalla?a||dl(q,x,z,true)>2.4:!a&&dl(q,x,z,true)>2.4})
 const par=(x,z,a,m)=>{const q=[x+cos(a)*.95,z+sin(a)*.95];if(firme(x,z,m)&&firme(...q,m)&&cupo(x,z)&&cupo(...q)){quietos.push([r1(x),r1(z),r1(q[0]),r1(q[1])],[r1(q[0]),r1(q[1]),r1(x),r1(z)]);return true}}
 const solo=(x,z,X,Z,m)=>{if(firme(x,z,m)&&cupo(x,z))quietos.push([r1(x),r1(z),r1(X),r1(Z)])}
 for(const [i,[t,x,z,a]] of cosas.entries()){
  if(t==='banca'){const p=[x-sin(a)*1.3,z+cos(a)*1.3];if(!par(...p,a))par(x+sin(a)*1.3,z-cos(a)*1.3,a)}
  else if(t==='juego')for(const g of [0,2.1])solo(x+cos(a+g)*2.6,z+sin(a+g)*2.6,x,z)
  else if(t==='gym')solo(x+cos(a+1.57)*1.1,z+sin(a+1.57)*1.1,x,z)
  else if(t==='mesa')par(x+cos(a)*1.9,z+sin(a)*1.9,a+1.57)
 }
 // Quien juega: dos o tres por cancha; quien mira, a un lado.
 for(const [i,[t,q]] of s.canchas.entries()){
  const c=[0,1].map(k=>q.reduce((s,p)=>s+p[k],0)/4),en=(u,v)=>[0,1].map(k=>c[k]+(q[1][k]-q[0][k])*u+(q[2][k]-q[1][k])*v),m=t==='sintetica'
  for(const [A,B] of [[[-.3,.2],[.26,-.12]],[[.3,.24],[-.08,-.2]]].slice(0,m||i%2?2:1)){const a=en(...A),b=en(...B);if(firme(...a,m)&&firme(...b,m)&&cupo(...a))caminan.push([...a,...b].map(r1))}
  solo(...en(.12,.3),...c,m)
  if(!m){const p=en(0,.5),l=hypot(p[0]-c[0],p[1]-c[1])||1;par(p[0]+(p[0]-c[0])/l*1.6,p[1]+(p[1]-c[1])/l*1.6,atan2(q[1][1]-q[0][1],q[1][0]-q[0][0]))}
 }
 // Paseantes por los senderos: a lo largo de cada patio de adoquín.
 for(const [m,q] of s.pisos){
  if(m!=='paving')continue
  let mejor=[0];for(let i=0;i<q.length;i++)for(let j=i+1;j<q.length;j++){const l=hypot(q[i][0]-q[j][0],q[i][1]-q[j][1]);if(l>mejor[0])mejor=[l,q[i],q[j]]}
  if(mejor[0]<14)continue
  const [l,A,B]=mejor,c=[0,1].map(k=>q.reduce((s,p)=>s+p[k],0)/q.length),P=t=>[0,1].map(k=>c[k]+(B[k]-A[k])/l*t),f=min(9,l*.32)
  if([-1,-.5,0,.5,1].every(t=>firme(...P(f*t))&&dentro(q,...P(f*t)))&&cupo(...P(-f)))caminan.push([...P(-f),...P(f)].map(r1))
 }
}
const enParque=[caminan.length,quietos.length]
for(const k in ejesComercio)for(const l of ejesComercio[k]){
 let s=0,vuelta=0
 for(let i=1;i<l.length;i++){
  const [a,b]=l[i-1],[c,e]=l[i],L=hypot(c-a,e-b),u=(c-a)/L,v=(e-b)/L
  for(let d=6;d<L-6;d+=13,vuelta++){
   const lado=vuelta%2?1:-1,en=(d,o)=>[a+u*d-v*o*lado,b+v*d+u*o*lado]
   let o=null;for(const t of [5.1,4.8,4.5,5.5])if(libre(...en(d,t))){o=t;break}
   if(o===null)continue
   const [x,z]=en(d,o)
   if(vuelta%5===3){puestos.push([r1(x),r1(z)]);continue}
   if(vuelta%3===0){const q=en(d+.95,o);if(libre(...q)&&cupo(x,z)&&cupo(...q)){quietos.push([r1(x),r1(z),r1(q[0]),r1(q[1])],[r1(q[0]),r1(q[1]),r1(x),r1(z)])}continue}
   const f=min(L-3,d+20),g=en(f,o);if(f-d>8&&[.25,.5,.75,1].every(t=>libre(...en(d+(f-d)*t,o)))&&cupo(x,z))caminan.push([r1(x),r1(z),r1(g[0]),r1(g[1])])
  }
 }
}
const js=(n,l)=>`const ${n}=${JSON.stringify(l)}\n`
writeFileSync(new URL('../../dist/tunjuelitoOccidenteGente.js',import.meta.url),`// Generado por source/tunjuelitoOccidente/gente.mjs. No editar a mano. Gente de las calles comerciales y los
// parques del occidente de Tunjuelito: unos caminan y otros conversan, juegan o compran. Los mueve vendedores.js, con su tope de personas a la vez. Adultos.
const modelos=['mujer05','hombre17','oficina06','mujer14','hombre07','mujer07','oficinaf04','hombre20']
${js('caminan',caminan)}// Quieto en (x,z) mirando hacia (X,Z).
${js('quietos',quietos)}export const genteOccidente=[...caminan.map((r,i)=>({x:r[0],z:r[1],a:0,modelo:modelos[i%8],ruta:r})),...quietos.map(([x,z,X,Z],i)=>({x,z,a:Math.atan2(X-x,Z-z),modelo:modelos[(i*3+1)%8]}))]
/** Puestos de tinto, fruta y dulces: vendedores.js los acomoda en el andén más cercano. */
export const puestosOccidente=${JSON.stringify(puestos)}.map(([x,z])=>({x,z,cat:'comercial'}))
`)
console.log('parques',enParque.join('/'),'· calle',caminan.length-enParque[0],quietos.length-enParque[1],puestos.length,'· celda más llena',max(...cuenta.values()),'·',cuenta.size,'celdas')
