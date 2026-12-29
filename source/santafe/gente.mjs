// Gente y puestos de las calles y parques de Santa Fe: los pone en el andén, a un metro del bordillo y fuera de los edificios.
// Escribe dist/santafeGente.js.   node source/santafe/gente.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const raiz=new URL('../../dist/',import.meta.url),{ejesSantafe}=await import(new URL('casasSantafe.js',raiz)),{hypot,floor,min,max,round}=Math
const {enSitio}=await import(new URL('santafeCementerio.js',raiz)),medio=g=>g.reduce(([a,b],[x,z])=>[a+x/g.length,b+z/g.length],[0,0])
const abrir=id=>{for(const c of ['urbana/','','norte/'])try{return JSON.parse(gunzipSync(readFileSync(new URL('ciudad/'+c+id+'.bin',raiz))))}catch{}}
const celdas=new Map(),celda=id=>{if(!celdas.has(id)){const d=abrir(id);celdas.set(id,d&&{v:d[0].map(([w,c,n,r])=>[w/100,r.map(p=>[p[0]/10,p[1]/10])]),e:d[1].map(p=>p[3].map(q=>[q[0]/10,q[1]/10])).filter(g=>!enSitio(...medio(g)))})}return celdas.get(id)}
const cerca=(x,z)=>{const l=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const c=celda(floor((x+128)/256)+i+'_'+(floor((z+243)/256)+j));if(c)l.push(c)}return l}
const dentro=(g,x,z)=>{let s=false;for(let i=0,j=g.length-1;i<g.length;j=i++){const [a,c]=g[i],[e,h]=g[j];if((c>z)!==(h>z)&&x<(e-a)*(z-c)/(h-c)+a)s=!s}return s}
const aSeg=(x,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return hypot(x-a[0]-u*t,z-a[1]-v*t)}
/** Metros libres hasta la calzada más cercana; negativo si está encima o dentro de un edificio. */
export function libre(x,z){let m=1e9;for(const c of cerca(x,z)){for(const g of c.e){if(dentro(g,x,z))return -9;for(let i=0;i<g.length;i++)if(aSeg(x,z,g[i],g[(i+1)%g.length])<.45)return -9}for(const [w,r] of c.v)for(let i=1;i<r.length;i++)m=min(m,aSeg(x,z,r[i-1],r[i])-w)}return m}
const r1=v=>round(v*10)/10,rutas=[],pares=[],puestos=[]
const PASO={mac:26,s30:24,per:38,nie:34,k13:44,park:48}
for(const k in ejesSantafe){let n=0
 for(const l of ejesSantafe[k])for(let i=1;i<l.length;i++){
  const [a,b]=[l[i-1],l[i]],L=hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/L,v=(b[1]-a[1])/L
  for(let s=7;s<L-7;s+=PASO[k]){const lado=n%2?1:-1;n++
   // El andén: desde el eje hacia afuera, el primer punto a más de 90 cm de la calzada y libre.
   let o=0;for(let q=2;q<14;q+=.3)if(libre(a[0]+u*s-v*q*lado,a[1]+v*s+u*q*lado)>.9){o=q;break}
   if(!o)continue
   const P=t=>[r1(a[0]+u*(s+t)-v*o*lado),r1(a[1]+v*(s+t)+u*o*lado)],p=P(0)
   if(n%5===0&&libre(...p)<2.4)puestos.push(p)
   else if(n%3===0){const q=P(.9);if(libre(...q)>.7)pares.push([...p,...q])}
   else{let t=0;while(t<22&&s+t<L&&libre(...P(t+1))>.55)t++;if(t>7)rutas.push([...p,...P(t)])}
  }}}
// Parques: caminan por los senderos; en la portada del cementerio se compran flores.
const paseos=[[1762,7318,1790,7302],[1742,7290,1748,7262],[1822,7268,1840,7252],[1662,7350,1684,7368],[1712,7356,1732,7346],[1448,7331,1466,7341],[1468,7348,1444,7360],[1484,5822,1470,5842],[1508,5846,1516,5826],[1540,5862,1556,5846],[1660,5960,1684,5992],[1706,5812,1726,5806],[1790,5834,1806,5836],[1762,5838,1768,5860],[930,7024,914,7056],[906,7076,890,7098],[746,7093,772,7107],[727,7118,744,7128],[432,6980,410,6992],[520,6906,494,6920],[1864,6503,1888,6499]]
const conversan=[[1743,6661],[1751.5,6661.9],[1747.2,6656.4],[1756,6660.8],[1751.8,6667],[1444,7328],[1690,7362],[1500,5852],[1500,5862],[1786,5844],[1812,5874],[1870,6502],[1844,6508],[1752,6672],[884,7098],[424,6978]]
// Nadie contra un muro ni dentro de una fuente: lo que choque se avisa y no se escribe.
const muros=[];for(const m of ['santafeLugares','santafeCementerio']){const q=await import(new URL(m+'.js',raiz));for(const id of q.celdasLugares??q.celdasCementerio)q.murosInstitucionales(id,(...r)=>muros.push(r))}
const choca=(x,z)=>muros.some(([X,Z,w,h,a])=>{const u=Math.cos(a),v=Math.sin(a),s=(x-X)*u+(z-Z)*v,t=(z-Z)*u-(x-X)*v;return Math.abs(s)<w/2+.4&&Math.abs(t)<h/2+.4}),deck=(x,z)=>x>1655&&x<1800&&z>7325&&z<7405
const sirve=l=>{const [x,z,X=x+.8,Z=z+.4]=l;for(let t=0;t<=1;t+=.04){const a=x+(X-x)*t,c=z+(Z-z)*t;if(choca(a,c)||!deck(a,c)&&libre(a,c)<.35){console.log('fuera',l+'','en',round(a),round(c),choca(a,c)?'choque':libre(a,c).toFixed(1));return false}}return true}
const flores=[[913.5,7004.2,913.0,7005.1],[908.8,7001.7,908.3,7002.6],[955.2,7026.0,954.7,7026.9],[960.0,7028.5,959.5,7029.4]]
const salida=`// Lo escribe source/santafe/gente.mjs. Gente adulta de las calles comerciales, los parques y la portada del Cementerio Central.
// La mueve vendedores.js, con su tope de personas a la vez. En metros del juego.
const modelos=['mujer14','hombre07','oficina06','mujer05','hombre17','oficinaf04','hombre20','mujer07']
const caminan=${JSON.stringify([...rutas,...paseos.filter(sirve)])}
const pares=${JSON.stringify([...pares.filter(sirve),...conversan.filter(sirve).map(([x,z])=>[x,z,r1(x+.8),r1(z+.4)])])}
const flores=${JSON.stringify(flores)}
const mira=(x,z,X,Z)=>Math.atan2(X-x,Z-z)
export const genteSantafe=[...caminan.map((r,i)=>({x:r[0],z:r[1],a:mira(...r),modelo:modelos[i*3%8],ruta:r})),
 ...pares.flatMap(([x,z,X,Z],i)=>[{x,z,a:mira(x,z,X,Z),modelo:modelos[(i*5+1)%8]},{x:X,z:Z,a:mira(X,Z,x,z),modelo:modelos[(i*3+4)%8]}]),
 ...flores.map(([x,z,X,Z],i)=>({x,z,a:mira(x,z,X,Z),modelo:modelos[i*2+1],gesto:i%2?'ofrece':'arma',ramo:true}))]
/** Puestos de tinto, fruta y dulces: vendedores.js los acomoda en el andén más cercano. */
export const puestosSantafe=${JSON.stringify([...puestos,[1530,5786],[1546,5792],[1420,7346],[1652,7341],[1756,6688],[1880,6503]])}.map(([x,z])=>({x,z,cat:'comercial'}))
`
if(process.argv[1]===new URL(import.meta.url).pathname){writeFileSync(new URL('santafeGente.js',raiz),salida);console.log(rutas.length,'rutas',pares.length,'pares',puestos.length,'puestos')}
