// Gente y puestos de las calles comerciales de Tunjuelito y del parque El Tunal: escribe dist/tunjuelitoGente.js.
//   node source/parqueTunal/gente.mjs
// En la calle van por el andén, fuera de toda casa y de la calzada; en el parque, por el paseo, los kioscos, las canchas y
// el Centro de Felicidad. Son adultos. Tope de 26 por celda; a la vez se ven los que permita vendedores.js.
import {writeFileSync} from 'node:fs'
import {leerCelda,celdaDe,azar} from '../parques/comun.mjs'
import {ejesComercio,calleEn} from '../../dist/tunjuelitoComercio.js'
import {caminos,canchas} from '../../dist/parqueTunalDatos.js'
import {sitios,estorbos} from '../../dist/parqueTunal.js'
const {hypot,cos,sin,floor,round,atan2,min,max}=Math,r=azar(5311),TOPE=26,cuenta=new Map(),r1=v=>+v.toFixed(1)
const datos=new Map(),celda=id=>{if(!datos.has(id)){const d=leerCelda(id);datos.set(id,d&&{vias:d[0].filter(v=>!v[6]).map(v=>[v[0]/100,v[3].map(([x,z])=>[x/10,z/10])]),predios:d[1].map(e=>e[3].map(([x,z])=>[x/10,z/10])),arboles:d[3].map(a=>[a[0]/10,a[1]/10])})}return datos.get(id)}
const cerca=(x,z)=>{const [i,j]=celdaDe(x,z).split('_').map(Number),l=[];for(const a of [-1,0,1])for(const b of [-1,0,1]){const d=celda((i+a)+'_'+(j+b));if(d)l.push(d)}return l}
const dentro=(q,x,z)=>{let s=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const [a,b]=q[i],[c,e]=q[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
const dl=(l,x,z,anillo)=>{let m=1e9;for(let i=anillo?0:1;i<l.length;i++){const [a,b]=l[(i||l.length)-1],u=l[i][0]-a,v=l[i][1]-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));m=min(m,hypot(x-a-u*t,z-b-v*t))}return m}
const libre=(x,z,aire=.45)=>cerca(x,z).every(d=>d.vias.every(([w,l])=>dl(l,x,z)>w+.55)&&d.predios.every(p=>!dentro(p,x,z)&&dl(p,x,z,true)>aire)&&d.arboles.every(a=>hypot(a[0]-x,a[1]-z)>.7))
const cupo=(x,z)=>{const c=celdaDe(x,z),n=cuenta.get(c)??0;if(n>=TOPE)return false;cuenta.set(c,n+1);return true}
const caminan=[],quietos=[],puestos=[]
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
const calle=[caminan.length,quietos.length,puestos.length]
// ---------- Parque ----------
const firme=(x,z)=>!sitios.some(s=>{const q=s.m.local([x,z]);return Object.values(s.cuerpos).some(([a,b,c,d])=>q[0]>a-.6&&q[0]<b+.6&&q[1]>c-.6&&q[1]<d+.6)})&&!estorbos.some(([a,b,w,d])=>hypot(a-x,b-z)<max(w,d)/2+.6)&&cerca(x,z).every(d=>d.arboles.every(a=>hypot(a[0]-x,a[1]-z)>1))
const par=(x,z,a)=>{const q=[x+cos(a),z+sin(a)];if(firme(x,z)&&firme(...q)&&cupo(x,z)&&cupo(...q))quietos.push([r1(x),r1(z),r1(q[0]),r1(q[1])],[r1(q[0]),r1(q[1]),r1(x),r1(z)])}
const solo=(x,z,X,Z)=>{if(firme(x,z)&&cupo(x,z))quietos.push([r1(x),r1(z),r1(X),r1(Z)])}
for(const [t,w,l] of caminos){
 if(w<4.4||t===3)continue
 let falta=8+r()*10
 for(let i=1;i<l.length;i++){
  const [a,b]=l[i-1],[c,e]=l[i],L=hypot(c-a,e-b),u=(c-a)/L,v=(e-b)/L
  for(;falta<L;falta+=24+r()*10){
   const o=(r()<.5?-1:1)*(w/2-1.1)*(.4+r()*.6),x=a+u*falta-v*o,z=b+v*falta+u*o,D=min(18,L-falta),X=x+u*D,Z=z+v*D
   if(D>9&&firme(x,z)&&firme(X,Z)&&firme((x+X)/2,(z+Z)/2)){if(cupo(x,z))caminan.push([r1(x),r1(z),r1(X),r1(Z)])}else if(r()<.6)par(x,z,atan2(v,u)+1.2)
  }
  falta-=L
 }
}
for(const s of sitios){
 if(/^Kiosco/.test(s.nombre)&&r()<.6){const p=s.m.p(.4,3.4),q=s.m.p(.4,2);solo(...p,...q)}
 if(s.paso)for(const v of [5,-5]){const p=s.m.p(s.paso[0]+1.4,v);par(...p,r()*6)}
 if(/Felicidad/.test(s.nombre))for(let u=14;u<236;u+=15)for(const v of [-5.5,-57])if(r()<.75){const p=s.m.p(u,v);if(r()<.45){const q=s.m.p(u+13,v);if(firme(...p)&&firme(...q)&&cupo(...p))caminan.push([...p,...q].map(r1))}else par(...p,r()*6)}
 if(/^Tarima/.test(s.nombre))for(const [u,v] of [[-6,14],[3,16],[7,13],[-2,19],[9,20]])par(...s.m.p(u,v),r()*6)
}
// Jugadores y quienes miran, en una de cada dos canchas duras.
for(const [i,[tipo,x,z,a,L,W]] of canchas.entries()){if(i%2||tipo==='sintetica')continue;const p=(u,v)=>[x+u*cos(a)-v*sin(a),z+u*sin(a)+v*cos(a)];if(cupo(x,z))caminan.push([...p(-L*.3,W*.15),...p(L*.28,-W*.1)].map(r1));solo(...p(L*.15,W*.2),x,z);if(i%4===0)par(...p(0,W/2+1.9),a)}
const js=(n,l)=>`const ${n}=${JSON.stringify(l)}\n`
writeFileSync(new URL('../../dist/tunjuelitoGente.js',import.meta.url),`// Generado por source/parqueTunal/gente.mjs. No editar a mano. Gente de las calles comerciales de Tunjuelito y del parque El
// Tunal: unos caminan y otros conversan, juegan o compran. Los mueve vendedores.js, con su tope de personas a la vez. Adultos.
const modelos=['mujer05','hombre17','oficina06','mujer14','hombre07','mujer07','oficinaf04','hombre20']
${js('caminan',caminan)}// Quieto en (x,z) mirando hacia (X,Z).
${js('quietos',quietos)}export const genteTunjuelito=[...caminan.map((r,i)=>({x:r[0],z:r[1],a:0,modelo:modelos[i%8],ruta:r})),...quietos.map(([x,z,X,Z],i)=>({x,z,a:Math.atan2(X-x,Z-z),modelo:modelos[(i*3+1)%8]}))]
/** Puestos de tinto, fruta y dulces: vendedores.js los acomoda en el andén más cercano. */
export const puestosTunjuelito=${JSON.stringify(puestos)}.map(([x,z])=>({x,z,cat:'comercial'}))
`)
console.log('calle',calle.join('/'),'· parque',caminan.length-calle[0],quietos.length-calle[1],'· celda más llena',max(...cuenta.values()),'·',cuenta.size,'celdas')
