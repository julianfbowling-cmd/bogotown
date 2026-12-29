// Reparte la gente y los puestos de Cedritos sobre el andén de sus calles comerciales y en las plazoletas -> dist/cedritosGente.js
//   node source/cedritos/gente.mjs
// Todo punto queda fuera de la calzada, de los predios y de los árboles; si no hay sitio, no se pone.
import {readFile,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
const dist=new URL('../../dist/',import.meta.url),{ejes}=await import('../../dist/cedritosComercioDatos.js'),{min,max,hypot,floor,atan2}=Math
const celda=(x,z)=>floor((x+128)/256)+'_'+floor((z+243)/256),datos={}
const leer=async id=>datos[id]??=await (async()=>{for(const c of ['urbana/','','norte/']){const b=await readFile(new URL('ciudad/'+c+id+'.bin',dist)).catch(()=>null);if(b)return JSON.parse(gunzipSync(b))}return [[],[],[],[]]})()
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,e]=r[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s}return s}
const seg=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return hypot(x-a[0]-u*t,z-a[1]-v*t)}
async function libre(x,z,m=.6){
 for(const id of new Set([celda(x,z),celda(x-14,z),celda(x+14,z),celda(x,z-14),celda(x,z+14)])){const d=await leer(id),X=x*10,Z=z*10
  if(d[0].some(v=>v[3].some((q,i)=>i&&seg(X,Z,v[3][i-1],q)/10-v[0]/100<m)))return false
  if(d[1].some(p=>dentro(p[3],X,Z)||p[3].some((q,i)=>seg(X,Z,q,p[3][(i+1)%p[3].length])<4)))return false
  if(d[3].some(a=>hypot(a[0]-X,a[1]-Z)<9))return false}
 return true
}
const r1=v=>Math.round(v*10)/10,caminan=[],quietos=[],puestos=[],ancho={cl140:5.2,cl147:5.2,cr11:5.2,cr12:5.2}
for(const k in ejes){let metros=0,n=0
 for(const [a,b] of ejes[k]){const L=hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/L,v=(b[1]-a[1])/L
  for(let s=(17-metros%17)%17;s<L;s+=17,n++){const lado=n%2?1:-1,o=ancho[k]*lado,P=(d,w=0)=>[a[0]+u*(s+d)-v*(o+w*lado),a[1]+v*(s+d)+u*(o+w*lado)]
   if(n%4<2){const p=P(0),q=P(15);if(await libre(...p)&&await libre(...q)&&await libre(...P(7.5))&&await libre(...P(3.7))&&await libre(...P(11.2)))caminan.push([...p,...q].map(r1))}
   else if(n%4===2){const p=P(4,.3),q=P(4.9,.3);if(await libre(...p)&&await libre(...q))quietos.push([...p,...q].map(r1),[...q,...p].map(r1))}
   if(n%5===3){const p=P(10,.2);if(await libre(...p))puestos.push(p.map(r1))}}
  metros+=L}}
// Plazoletas y parques: [x, z, X, Z] caminan; [x, z, hacia] conversan.
for(const q of [[-895,-4927,-872,-4929],[-893,-4896,-872,-4898],[-871,-4905,-871.5,-4920],[-569,-4978.4,-541,-4980.4],[-428,-5561,-416,-5580],[-411,-5569,-419,-5586],[-436,-5602,-430,-5606],[158,-5838.4,186,-5840.2],[218,-5841.4,192,-5839.6],[-131,-4552,-149,-4549],[62,-4851,96,-4857]])if(await libre(q[0],q[1],.4)&&await libre(q[2],q[3],.4))caminan.push(q);else console.log('sin sitio',q)
for(const [x,z] of [[-895.4,-4909],[-893.6,-4919],[-869.6,-4912],[-565,-4977],[-548,-4978.6],[-431.4,-5598.4],[-422,-5571],[-413.4,-5575],[172,-5838],[204,-5839.6],[-138,-4557],[80,-4858.6],[88,-4848.6]])if(await libre(x,z,.4)&&await libre(x+.8,z+.4,.4))quietos.push([x,z,r1(x+.8),r1(z+.4)],[r1(x+.8),r1(z+.4),x,z]);else console.log('sin sitio',x,z)
await writeFile(new URL('cedritosGente.js',dist),`// Gente de las calles comerciales, las plazoletas y los parques de Cedritos. Lo escribe source/cedritos/gente.mjs y la mueve vendedores.js,
// con su tope de personas a la vez. Son adultos. En metros del juego.
const modelos=['oficinaf04','hombre17','mujer05','oficina06','mujer14','hombre07','mujer07','hombre20']
export const caminan=${JSON.stringify(caminan)}
// Quieto en (x,z) mirando hacia (X,Z): parejas que conversan.
export const quietos=${JSON.stringify(quietos)}
export const genteCedritos=[...caminan.map((r,i)=>({x:r[0],z:r[1],a:0,modelo:modelos[i%8],ruta:r})),...quietos.map(([x,z,X,Z],i)=>({x,z,a:Math.atan2(X-x,Z-z),modelo:modelos[(i*3+1)%8]}))]
/** Puestos de tinto, fruta y dulces: vendedores.js los acomoda en el andén más cercano. */
export const puestosCedritos=${JSON.stringify(puestos)}.map(([x,z])=>({x,z,cat:'comercial'}))
`);console.log(caminan.length,'caminan,',quietos.length,'quietos,',puestos.length,'puestos')
