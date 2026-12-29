// Cuatro celdas de campo que faltaban en medio de Usme: la represa seca de Cantarrana (8_82) y la loma de encima del colegio
// (18_74, 18_75 y 19_74). El relieve ya estaba; sin celda se veía el dibujo lejano, borroso y cortado a escuadra, y no se podía entrar.
//   node source/usmeSur/celdasCerros.mjs      idempotente. Después: node source/al_dia.mjs
// Trazado a mano sobre la ortofoto de Catastro; las vías, el río y los senderos empatan con los de las celdas vecinas.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const {hypot,floor,round,min,max}=Math,D=new URL('../../dist/',import.meta.url)
const CELDAS=['8_82','18_74','18_75','19_74']
// [semiancho en cm, clase, nombre, eje]
const vias=[
 [220,0,'Vía de servicio',[[1920,20944.6],[1963.9,20868.8],[2051,20749]]],   // corona de la represa
 [220,0,'Vía de servicio',[[2131.7,20749],[2161.1,20778.2],[2176,20789.7]]],
 [220,0,'Vía de servicio',[[2052.4,20925.6],[2106.9,20924.7],[2142.8,20934.8],[2176,20952.5]]]
]
const lineas=[
 [10,[[2037.4,20951.8],[2062.8,20958.4],[2100.3,20954.5],[2147.5,20960.9],[2176,20978.8]]],   // río Tunjuelo, desde la salida de la represa
 [9,[[2004.6,21005],[2018,20972],[2037.4,20951.8]]],
 [7,[[2086.9,20783.5],[2113.9,20780.5],[2122.8,20789.1],[2123.2,20828.4],[2134,20853.6],[2153.5,20878.7],[2176,20872.8]]],
 [6,[[4407.9,18742.9],[4500.1,18912.9],[4581.1,18983.2],[4623.4,19014.1],[4713.9,19023.5],[4770.4,19030.7],[4831.1,19071.9]]]
]
const bosques=[
 [[1920,20749],[1998.3,20749],[1962,20788],[1920,20801.5]],[[2069,20749],[2115.3,20749],[2121,20772],[2098,20792],[2074,20778]],[[2138.8,20749],[2176,20749],[2176,20783.8],[2152,20764]],
 [[2067,20967],[2111,20963],[2150,20972],[2172,20994],[2134,21003],[2080,21005]],[[2061.7,20794],[2073.6,20768],[2090,20815],[2077,20866],[2060,20900],[2053.6,20847]],
 [[4480,18846],[4487,18788],[4543,18877],[4578,18945],[4575,18957],[4480,18957]],[[4480,18957],[4575,18957],[4631,19023],[4660,19067],[4712,19047],[4736,19098],[4736,19150],[4706,19156],[4735,19213],[4480,19213]],
 [[4520,18827],[4572,18800],[4631,18786],[4652,18815],[4595,18844],[4543,18871]],[[4674,18837],[4684,18831],[4732,18912],[4722,18924]],[[4659,18943],[4748,18910],[4765,18918],[4665,18953]],
 [[4736,18701],[4760,18701],[4789,18645],[4776,18632]],[[4790,18737],[4836,18701],[4892,18701],[4812,18752]]
]
// El colegio lo dibuja su módulo y entra en la 19_74: ahí no se siembra nada.
const colegio=[[4772,18925],[4951,18832],[5043,19009],[4855,19099]]
const cuadro=id=>{const [i,j]=id.split('_').map(Number);return [i*256-128,j*256-243]}
const corte=(a,b,e,l)=>{const t=(l-a[e])/(b[e]-a[e]);return e?[a[0]+(b[0]-a[0])*t,l]:[l,a[1]+(b[1]-a[1])*t]}
const lados=([X,Z])=>[[0,X,1],[0,X+256,-1],[1,Z,1],[1,Z+256,-1]]
const recortar=(r,c)=>{for(const [e,l,s] of lados(c))r=r.flatMap((a,k)=>{const b=r[(k+1)%r.length],v=s*(a[e]-l),w=s*(b[e]-l);return [...(v>=0?[a]:[]),...(v*w<0?[corte(a,b,e,l)]:[])]});return r}
// Un eje puede entrar y salir: devuelve sus pedazos.
function pedazos(r,c){
 let l=[r]
 for(const [e,lim,s] of lados(c))l=l.flatMap(q=>{const o=[];let p=[];for(let k=0;k<q.length;k++){const a=q[k],b=q[k+1],v=s*(a[e]-lim),w=b?s*(b[e]-lim):0;if(v>=0)p.push(a);if(b&&v*w<0){const m=corte(a,b,e,lim);p.push(m);if(v>0){o.push(p);p=[]}}else if(v<0&&p.length){o.push(p);p=[]}}if(p.length)o.push(p);return o})
 return l.filter(q=>q.length>1&&q.some((p,k)=>k&&hypot(p[0]-q[k-1][0],p[1]-q[k-1][1])>.5))
}
const dentro=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>z)!==(r[j][1]>z)&&x<(r[j][0]-r[i][0])*(z-r[i][1])/(r[j][1]-r[i][1])+r[i][0])s=!s;return s}
const aLinea=(x,z,l)=>{let m=1e9;for(let i=1;i<l.length;i++){const [a,b]=l[i-1],u=l[i][0]-a,v=l[i][1]-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));m=min(m,hypot(x-a-u*t,z-b-v*t))}return m}
const azar=(x,z,k)=>{const s=Math.sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return s-floor(s)}
// Bordillo a cada lado, con el andén hacia afuera: a la derecha en el sentido de la vía, a la izquierda al revés.
const paralela=(l,w)=>l.map((p,i)=>{const a=l[max(0,i-1)],b=l[min(l.length-1,i+1)],h=hypot(b[0]-a[0],b[1]-a[1]);return [p[0]-(b[1]-a[1])/h*w,p[1]+(b[0]-a[0])/h*w]})
const dm=r=>r.map(p=>p.map(v=>round(v*10)))
for(const id of CELDAS){
 const c=cuadro(id),red=vias.flatMap(([w,k,n,r])=>pedazos(r,c).map(q=>[w,k,n,dm(q),0])),bordes=vias.flatMap(([w,,,r])=>[paralela(r,w/100),paralela(r,-w/100).reverse()]).flatMap(r=>pedazos(r,c)).map(dm)
 const zonas=[...bosques.map(r=>recortar(r,c)).filter(r=>r.length>2).map(r=>[2,dm(r)]),...lineas.flatMap(([t,r])=>pedazos(r,c).map(q=>[t,dm(q)]))]
 const arboles=[],libre=(x,z)=>vias.every(([w,,,r])=>aLinea(x,z,r)>w/100+4)&&lineas.every(([t,r])=>aLinea(x,z,r)>(t>8?6.5:3))
 for(let a=0;a<256;a+=8)for(let b=0;b<256;b+=8){
  const x=c[0]+a+1+6*azar(a+c[0],b+c[1],1),z=c[1]+b+1+6*azar(a+c[0],b+c[1],2),monte=bosques.some(r=>dentro(r,x,z)),q=azar(x,z,3)
  if(q<(monte?.62:.022)&&libre(x,z)&&!dentro(colegio,x,z))arboles.push([round(x*10),round(z*10),6+floor(7*azar(x,z,4)),floor(3*azar(x,z,5))])
 }
 writeFileSync(new URL('ciudad/urbana/'+id+'.bin',D),gzipSync(JSON.stringify([red,[],zonas,arboles,bordes,[]]),{level:9}))
 console.log(id,red.length,'vías',zonas.length,'zonas',arboles.length,'árboles')
}
// Entran a la lista de celdas del mapa (source/urbana/atlas.py la rehace igual desde los archivos).
const f=new URL('urbana.js',D);let s=readFileSync(f,'utf8')
s=s.replace(/const ciudad=(\{.*?\})/,(_,t)=>{const o=JSON.parse(t);for(const id of CELDAS){const [i,j]=id.split('_').map(Number),r=o[i]??[],l=new Set([j]);for(let q=0;q<r.length;q+=2)for(let a=r[q];a<=r[q+1];a++)l.add(a);o[i]=[...l].sort((a,b)=>a-b).reduce((n,a)=>{if(n.length&&n.at(-1)===a-1)n[n.length-1]=a;else n.push(a,a);return n},[])}return 'const ciudad='+JSON.stringify(o)})
writeFileSync(f,s)
