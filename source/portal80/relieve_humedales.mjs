// Nivela en el relieve el agua de tres humedales: Juan Amarillo (lago oriental), Tibabuyes y Santa María del Lago.
//   node source/portal80/relieve_humedales.mjs [--seco] && node source/versionar_celdas.mjs
// Esta parte del relieve viene de SRTM (año 2000), que tomó copas de árboles y edificios por terreno: Santa María quedaba en una
// ladera de diez metros y el juncal de Tibabuyes bajaba cuatro bajo su propio espejo. El agua va a una sola cota; en Santa María,
// el parque y la manzana de al lado toman además la interpolación armónica de un borde que no se mueve. Repetirlo da lo mismo.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {paginaUrbana} from '../../dist/urbana.js'
import {lagos,barrioSM} from '../../dist/humedalesCalle80Datos.js'
const D=new URL('../../dist/ciudad/',import.meta.url),N=103,seco=process.argv.includes('--seco')
const dentro=(x,z,r)=>{let d=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[e,f]=r[j];if((b>z)!==(f>z)&&x<(e-a)*(z-b)/(f-b)+a)d=!d}return d}
// La primera fila de afuera también baja: así la orilla dibujada queda sobre suelo parejo.
const orilla=(x,z,r)=>r.some(([a,b],i)=>{const [e,f]=r[(i+1)%r.length],u=e-a,v=f-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));return Math.hypot(x-a-u*t,z-b-v*t)<6})
const rutaDe=(u,v)=>new URL((paginaUrbana(u,v)?'urbana/mdt/':'mdt/')+`${u}_${v}.bin`,D)
const leer=(u,v)=>{
 const b=gunzipSync(readFileSync(rutaDe(u,v))),d=new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),q=new Int32Array(N*N)
 for(let j=0;j<N;j++){let s=0;for(let i=0;i<N;i++){s+=d[j*N+i];q[j*N+i]=s+(j?q[(j-1)*N+i]:0)}}
 return q
}
const cajas=[...lagos.map(l=>l.contorno),barrioSM].map(p=>{const X=p.map(q=>q[0]),Z=p.map(q=>q[1]);return [Math.min(...X)-60,Math.max(...X)+60,Math.min(...Z)-60,Math.max(...Z)+60]})
const claves=new Set();for(const [a,b,c,d] of cajas)for(let x=a;x<=b;x+=100)for(let z=c;z<=d;z+=100)for(const u of [-1,1])for(const v of [-1,1])claves.add(Math.round((x+u*24)/768)+','+Math.round((z+115+v*24)/768))
const nodo=new Map(),paginas=[]
for(const k of claves){const [u,v]=k.split(',').map(Number);try{paginas.push([u,v,leer(u,v)])}catch(e){if(e.code!=='ENOENT')throw e}}
for(const [u,v,q] of paginas)for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 const k=(i-51+96*u)+','+(j-51+96*v);if(nodo.has(k)&&nodo.get(k)!==q[j*N+i])throw Error('Páginas solapadas distintas en '+k);nodo.set(k,q[j*N+i])
}
const antes=new Map(nodo),libres=[],tocados=new Set()
const vecinos=(I,J)=>[(I+1)+','+J,(I-1)+','+J,I+','+(J+1),I+','+(J-1)]
for(const k of nodo.keys()){
 const [I,J]=k.split(',').map(Number),x=8*I,z=8*J-115,l=lagos.find(l=>dentro(x,z,l.contorno)||orilla(x,z,l.contorno))
 if(l){nodo.set(k,Math.round(l.fondo*40));tocados.add(k)}else if(dentro(x,z,barrioSM)){libres.push([k,I,J]);tocados.add(k)}
}
for(let t=0;t<20000;t++){let c=0;for(const [k,I,J] of libres){const a=nodo.get(k),n=a+1.8*(vecinos(I,J).reduce((s,q)=>s+nodo.get(q),0)/4-a);c=Math.max(c,Math.abs(n-a));nodo.set(k,n)}if(c<1e-6)break}
for(const [k] of libres)nodo.set(k,Math.round(nodo.get(k)))
for(const l of lagos){
 let maximo=0,cuesta=0,n=0
 for(const k of tocados){const [I,J]=k.split(',').map(Number);if(!dentro(8*I,8*J-115,l.contorno))continue;n++;maximo=Math.max(maximo,Math.abs(nodo.get(k)-antes.get(k))/40);for(const q of vecinos(I,J))cuesta=Math.max(cuesta,Math.abs(nodo.get(k)-nodo.get(q))/320)}
 console.log(l.id,{nodos:n,fondo:l.fondo,cambioMaximo:maximo,cuestaMaxima:+cuesta.toFixed(2)})
}
console.log('alrededor de Santa María',libres.length,'nodos, cambio máximo',libres.reduce((m,[k])=>Math.max(m,Math.abs(nodo.get(k)-antes.get(k))/40),0))
if(!seco)for(const [u,v,q] of paginas){
 const d=new Int16Array(N*N);let igual=true
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const n=nodo.get((i-51+96*u)+','+(j-51+96*v));if(n!==q[j*N+i])igual=false;q[j*N+i]=n}
 if(igual)continue
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;d[k]=q[k]-(i?q[k-1]:0)-(j?q[k-N]:0)+(i&&j?q[k-N-1]:0)}
 writeFileSync(rutaDe(u,v),gzipSync(Buffer.from(d.buffer),{level:9}));console.log('página',u,v)
}
