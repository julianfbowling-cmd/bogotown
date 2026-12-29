// Calles comerciales de San Cristóbal: ejes, gente y puestos. Los ejes salen de las celdas (OpenStreetMap, ODbL); la gente y los
// puestos se reparten por el andén, fuera de la calzada y de los predios. Escribe dist/sanCristobalCalles.js.
//   node source/sanCristobal/comercio.mjs
import {writeFileSync} from 'node:fs'
import {leerCelda} from '../parques/comun.mjs'
const {hypot,round,min,max,floor,ceil,abs}=Math,r1=v=>round(v*10)/10
// clave: [[nombre de la vía, x0, x1, z0, z1], ...]
const calles={
 cr4:[['Carrera 4 Este',2430,2590,14093,14640],['Calle 39A Sur',2380,2620,14340,14400]],
 cr4n:[['Carrera 4 Este',2240,2440,13069,14215]],
 mayo:[['Calle 22A Sur',988,1700,12180,12360],['Avenida Calle 22 Sur',896,1700,12050,12320]],
 cr6:[['Carrera 6',1310,1370,12590,12750],['Carrera 5A',1330,1392,12640,12760],['Calle 24 Sur',1200,1440,12380,12560]],
 cl27:[['Calle 27 Sur',640,1360,12580,12760]],
 cr10:[['Avenida Carrera 10',720,1030,12100,13110]],
 cr9:[['Carrera 9 Este',3030,3150,13560,14070]],
 cl42:[['Calle 42A Sur',2900,3640,14480,14700]],
 cl48:[['Calle 48L Sur',270,740,14860,14905],['Carrera 5L',268,284,14750,15050]]}
const cuadras=new Map(),leer=id=>{if(!cuadras.has(id)){const d=leerCelda(id);if(d)for(const p of [...d[0],...d[1]])p[3]=p[3].map(q=>[q[0]/10,q[1]/10]);cuadras.set(id,d)}return cuadras.get(id)}
const ejes={},anchos={},vias=[]
for(const [k,l] of Object.entries(calles)){
 ejes[k]=[]
 for(const [n,x0,x1,z0,z1] of l)for(let i=floor((x0+128)/256);i<=floor((x1+128)/256);i++)for(let j=floor((z0+243)/256);j<=floor((z1+243)/256);j++)for(const v of leer(i+'_'+j)?.[0]??[]){
  if(v[2]!==n)continue
  const p=v[3].filter(([x,z])=>x>=x0&&x<=x1&&z>=z0&&z<=z1);if(p.length<2)continue
  // Se pega al tramo que termina donde éste empieza.
  const a=ejes[k].find(q=>hypot(q.p.at(-1)[0]-p[0][0],q.p.at(-1)[1]-p[0][1])<.2);if(a)a.p.push(...p.slice(1));else ejes[k].push({p:[...p],w:v[0]/100})
 }
}
const cerca=(x,z)=>[-1,0,1].flatMap(a=>[-1,0,1].map(b=>leer((floor((x+128)/256)+a)+'_'+(floor((z+243)/256)+b)))).filter(Boolean)
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)s=!s}return s}
const seg=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return hypot(x-a[0]-u*t,z-a[1]-v*t)}
const enAnden=(x,z,m=.75)=>{for(const d of cerca(x,z)){for(const v of d[0])for(let i=1;i<v[3].length;i++)if(seg(x,z,v[3][i-1],v[3][i])<v[0]/100+m)return false;for(const p of d[1])if(dentro(p[3],x,z)||p[3].some((a,i)=>seg(x,z,a,p[3][(i+1)%p[3].length])<.45))return false;for(const [a,b] of d[3])if(hypot(a/10-x,b/10-z)<1)return false}return true}
const az=(()=>{let s=91;return()=>{s=(s*16807)%2147483647;return s/2147483647}})()
const caminan=[],ventas=[],quietos=[],puestos=[],lejos=(l,x,z,m)=>l.every(q=>hypot(q[0]-x,q[1]-z)>m)
for(const [k,ls] of Object.entries(ejes))for(const {p,w} of ls){
 let s=0
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],L=hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/L,v=(b[1]-a[1])/L
  for(let t=4;t<L-1;t+=6.5,s++){
   const g=s%2?1:-1,P=(d,o)=>[r1(a[0]+u*(t+d)-v*g*o),r1(a[1]+v*(t+d)+u*g*o)],o=w+1.15+az()*.5
   if(s%7===2){const q=P(0,o),m=P(min(22,L-t-1),o);if(hypot(q[0]-m[0],q[1]-m[1])>9&&enAnden(...q)&&enAnden(...m)&&enAnden((q[0]+m[0])/2,(q[1]+m[1])/2)&&lejos(caminan,...q,38))caminan.push([...q,...m])}
   else if(s%7===5){const q=P(0,o),m=P(.95,o+.15);if(enAnden(...q)&&enAnden(...m)&&lejos(quietos,...q,k==='cr6'?11:40)&&lejos(puestos,...q,3))quietos.push([...q,...m],[...m,...q])}
   else if(s%7===0||k==='cr6'&&s%2){const q=P(0,w+1.3);if(enAnden(...q,1)&&lejos(puestos,...q,k==='cr6'?9:44)&&lejos(quietos,...q,3))puestos.push(q)}
  }
 }
}
// En los parques y las plazoletas del cable también hay gente: junto a las bancas y al pie de cada estación.
const {bancas,sitios}=await import('../../dist/sanCristobalDatos.js'),{estaciones}=await import('../../dist/cableSanCristobal.js')
const ocupado=(x,z)=>sitios.some(q=>q.edificios.some(e=>dentro(e.p,x,z))||q.canchas.some(c=>dentro(c[1],x,z)))
for(const [i,[x,z]] of bancas.entries()){const q=[r1(x+1.5),r1(z+1.1)],m=[r1(x+2.3),r1(z+1.7)];if(!ocupado(...q)&&!ocupado(...m)&&i%2===0)quietos.push([...q,...m],[...m,...q])}
for(const e of estaciones)for(const [u,w] of [[-4,0],[3,2.5]]){const q=e.m.p(u,w).map(r1),m=e.m.p(u+.9,w+.2).map(r1);quietos.push([...q,...m],[...m,...q])}
// Ventas de la Carrera 6 y la Calle 24 Sur, seguidas contra el bordillo como en la calle, dejando paso junto a la fachada.
for(const {p,w} of ejes.cr6)for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],L=hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/L,v=(b[1]-a[1])/L
 for(let t=3;t<L-2;t+=3.1)for(const g of [-1,1]){if(az()<.22)continue;const P=o=>[a[0]+u*t-v*g*o,a[1]+v*t+u*g*o],q=P(w+1);if([[.85,0],[-.85,0],[0,.9]].every(([m,k])=>enAnden(...(()=>{const c=P(w+1+k);return [c[0]+u*m,c[1]+v*m]})(),.3))&&enAnden(...P(w+2.1),.3)&&lejos(ventas,...q,2.6)&&lejos(quietos,...q,1.9)&&lejos(puestos,...q,3))ventas.push([r1(q[0]),r1(q[1]),+Math.atan2(v,u).toFixed(3),g])}}
writeFileSync(new URL('../../dist/sanCristobalCalles.js',import.meta.url),`// Generado por source/sanCristobal/comercio.mjs. Ejes: © colaboradores de OpenStreetMap (ODbL).
export const ejes=${JSON.stringify(Object.fromEntries(Object.entries(ejes).map(([k,l])=>[k,l.map(q=>q.p)])))}
const caminan=${JSON.stringify(caminan)}
const quietos=${JSON.stringify(quietos)}
// Vecinos adultos: unos recorren el andén y otros conversan de a dos. Los mueve vendedores.js, con su tope de personas a la vez.
const modelos=['mujer05','hombre17','oficina06','mujer14','hombre07','mujer07','oficinaf04','hombre20']
export const genteSanCristobal=[...caminan.map((r,i)=>({x:r[0],z:r[1],a:0,modelo:modelos[i%8],ruta:r})),...quietos.map(([x,z,X,Z],i)=>({x,z,a:Math.atan2(X-x,Z-z),modelo:modelos[(i*3+1)%8]}))]
/** Ventas de fruta y ropa de la Carrera 6: [x, z, rumbo de la calle, lado]. Las dibuja sanCristobal.js. */
export const ventas=${JSON.stringify(ventas)}
/** Puestos de tinto, fruta y dulces: vendedores.js los acomoda en el andén más cercano. */
export const puestosSanCristobal=${JSON.stringify(puestos)}.map(([x,z])=>({x,z,cat:'comercial'}))
`)
for(const k in ejes)console.log(k,ejes[k].length+' tramos',round(ejes[k].reduce((s,{p})=>s+p.slice(1).reduce((t,q,i)=>t+hypot(q[0]-p[i][0],q[1]-p[i][1]),0),0))+' m')
console.log(caminan.length+' caminan',quietos.length+' quietos',puestos.length+' puestos',ventas.length+' ventas')
