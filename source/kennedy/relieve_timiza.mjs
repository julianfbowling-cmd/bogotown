// Aplana el Parque Timiza en el relieve.
//   node source/kennedy/relieve_timiza.mjs [--seco] && node source/versionar_celdas.mjs
// Las páginas de esta parte de la ciudad vienen de SRTM (año 2000), que tomó las copas de los eucaliptos por
// terreno: dentro del parque la cota iba de 3 a 19 m y el lago quedaba de lado. El sitio real es plano. Los nodos de
// adentro toman la interpolación armónica del borde, que no se mueve (las calles de alrededor quedan igual). Entra también el colegio del costado de la alameda, donde la falsa loma seguía, y los del
// lago, una sola cota. Repetirlo da lo mismo.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
const D=new URL('../../dist/ciudad/urbana/mdt/',import.meta.url),N=103,seco=process.argv.includes('--seco')
const PAGINAS=[[-9,15],[-9,16],[-8,15],[-8,16]]
// Contorno del parque por dentro de sus andenes, y orilla del lago.
export const parque=[[-6888,11676],[-6789,11601],[-6679,11535],[-6592,11530],[-6553,11572],[-6545,11609],[-6455,11665],[-6430,11690],[-6420,11745],[-6330,11773],[-6232,11835],[-6166,11905],[-6200,11955],[-6262,11957],[-6318,11990],[-6528,12092],[-6695,12172],[-6798,12268],[-6878,12240],[-6845,12150],[-6905,12085],[-6955,12010],[-6945,11905],[-6870,11862],[-6790,11840],[-6758,11800],[-6880,11720]]
export const lago=[[-6724,12025],[-6709,11996],[-6652,11944],[-6606,11917],[-6576,11912],[-6536,11899],[-6498,11877],[-6442,11836],[-6419,11812],[-6406,11779],[-6394,11775],[-6370,11801],[-6344,11813],[-6305,11817],[-6272,11833],[-6256,11852],[-6243,11873],[-6216,11889],[-6190,11914],[-6190,11927],[-6230,11925],[-6272,11905],[-6298,11876],[-6342,11877],[-6414,11884],[-6490,11913],[-6568,11955],[-6637,12013],[-6669,12045],[-6688,12100],[-6720,12092]]
const dentro=(x,z,r)=>{let d=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[e,f]=r[j];if((b>z)!==(f>z)&&x<(e-a)*(z-b)/(f-b)+a)d=!d}return d}
const orilla=(x,z)=>lago.some(([a,b],i)=>{const [e,f]=lago[(i+1)%lago.length],u=e-a,v=f-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));return Math.hypot(x-a-u*t,z-b-v*t)<11})
const leer=(u,v)=>{
 const b=gunzipSync(readFileSync(new URL(`${u}_${v}.bin`,D))),d=new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),q=new Int32Array(N*N)
 for(let j=0;j<N;j++){let s=0;for(let i=0;i<N;i++){s+=d[j*N+i];q[j*N+i]=s+(j?q[(j-1)*N+i]:0)}}
 return q
}
const nodo=new Map(),paginas=PAGINAS.map(([u,v])=>[u,v,leer(u,v)])
for(const [u,v,q] of paginas)for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 const k=(i-51+96*u)+','+(j-51+96*v);if(nodo.has(k)&&nodo.get(k)!==q[j*N+i])throw Error('Páginas solapadas distintas en '+k);nodo.set(k,q[j*N+i])
}
const libres=[],agua=[],antes=new Map(nodo)
for(const k of nodo.keys()){const [I,J]=k.split(',').map(Number),x=8*I,z=8*J-115;if(dentro(x,z,parque)){(dentro(x,z,lago)||orilla(x,z)?agua:libres).push([k,I,J]);nodo.set(k,320)}}
const vecinos=(I,J)=>[(I+1)+','+J,(I-1)+','+J,I+','+(J+1),I+','+(J-1)]
const relajar=l=>{for(let t=0;t<20000;t++){let c=0;for(const [k,I,J] of l){const a=nodo.get(k),n=a+1.85*(vecinos(I,J).reduce((s,q)=>s+nodo.get(q),0)/4-a);c=Math.max(c,Math.abs(n-a));nodo.set(k,n)}if(c<1e-7)break}}
relajar([...libres,...agua])
const cota=Math.round(agua.reduce((s,[k])=>s+nodo.get(k),0)/agua.length)
for(const [k] of agua)nodo.set(k,cota)
relajar(libres)
let maximo=0,cuesta=0
for(const [k,I,J] of [...libres,...agua])nodo.set(k,Math.round(nodo.get(k)))
for(const [k,I,J] of [...libres,...agua]){maximo=Math.max(maximo,Math.abs(nodo.get(k)-antes.get(k))/40);for(const q of vecinos(I,J))cuesta=Math.max(cuesta,Math.abs(nodo.get(k)-nodo.get(q))/320)}
console.log({nodos:libres.length+agua.length,lago:cota/40,cambioMaximo:maximo,cuestaMaxima:+cuesta.toFixed(3)})
if(!seco)for(const [u,v,q] of paginas){
 const d=new Int16Array(N*N);let igual=true
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const n=nodo.get((i-51+96*u)+','+(j-51+96*v));if(n!==q[j*N+i])igual=false;q[j*N+i]=n}
 if(igual)continue
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;d[k]=q[k]-(i?q[k-1]:0)-(j?q[k-N]:0)+(i&&j?q[k-N-1]:0)}
 writeFileSync(new URL(`${u}_${v}.bin`,D),gzipSync(Buffer.from(d.buffer),{level:9}));console.log('página',u,v)
}
