// Nivela en el relieve el humedal Jaboque y el de La Florida, este a -8.
//   node source/engativa/relieve_jaboque.mjs [--seco] && node source/versionar_celdas.mjs
// Aquí el relieve viene de SRTM (año 2000): subía y bajaba hasta seis metros entre un nodo y otro dentro del mismo juncal. El fondo va
// a -10,4 en la laguna de occidente y a -6,6 en los brazos de oriente, con una caída pareja entre los dos, y en los primeros 24 m desde
// el borde empata con el terreno que había. El parque Mirador y el colegio Abel Rodríguez, que están sobre la misma orilla plana y salían
// en una loma de cuatro metros, quedan a -6,1. Afuera del humedal no se mueve nada, salvo la primera fila junto al agua. Repetirlo da casi
// lo mismo: el borde se vuelve a mezclar consigo mismo, así que se corre una sola vez sobre el relieve original.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {paginaUrbana} from '../../dist/urbana.js'
import {humedal} from '../../dist/jaboqueDatos.js'
import {sitios} from '../../dist/engativaSitiosDatos.js'
const D=new URL('../../dist/ciudad/',import.meta.url),N=103,seco=process.argv.includes('--seco'),{min,max,hypot,round,abs}=Math
const dentro=(x,z,r)=>{let d=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[e,f]=r[j];if((b>z)!==(f>z)&&x<(e-a)*(z-b)/(f-b)+a)d=!d}return d}
const lejos=(x,z,r)=>{let m=1e9;for(let i=0;i<r.length;i++){const [a,b]=r[i],[e,f]=r[(i+1)%r.length],u=e-a,v=f-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));m=min(m,hypot(x-a-u*t,z-b-v*t))}return m}
const campo=x=>{const t=min(1,max(0,(x+10170)/220));return -10.4+3.8*t*t*(3-2*t)}
const espejos=humedal.flatMap(h=>h.espejos),caja=p=>{const X=p.map(q=>q[0]),Z=p.map(q=>q[1]);return [min(...X)-20,max(...X)+20,min(...Z)-20,max(...Z)+20]}
for(const e of espejos)e.c=caja(e.p)
const planos=[['mirador',26],['abel',12]].map(([id,borde])=>({p:sitios.find(s=>s.id===id).lindero,borde}))
const rutaDe=(u,v)=>new URL((paginaUrbana(u,v)?'urbana/mdt/':'mdt/')+`${u}_${v}.bin`,D)
const leer=(u,v)=>{
 const b=gunzipSync(readFileSync(rutaDe(u,v))),d=new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),q=new Int32Array(N*N)
 for(let j=0;j<N;j++){let s=0;for(let i=0;i<N;i++){s+=d[j*N+i];q[j*N+i]=s+(j?q[(j-1)*N+i]:0)}}
 return q
}
const claves=new Set();for(const h of humedal){const [a,b,c,d]=caja(h.contorno);for(let x=a;x<=b;x+=100)for(let z=c;z<=d;z+=100)for(const u of [-1,1])for(const v of [-1,1])claves.add(round((x+u*24)/768)+','+round((z+115+v*24)/768))}
const nodo=new Map(),paginas=[]
for(const k of claves){const [u,v]=k.split(',').map(Number);try{paginas.push([u,v,leer(u,v)])}catch(e){if(e.code!=='ENOENT')throw e}}
for(const [u,v,q] of paginas)for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(i-51+96*u)+','+(j-51+96*v);if(nodo.has(k)&&nodo.get(k)!==q[j*N+i])throw Error('Páginas solapadas distintas en '+k);nodo.set(k,q[j*N+i])}
let n=0,maximo=0;const suma=[]
for(const [k,h0] of [...nodo]){
 const [I,J]=k.split(',').map(Number),x=8*I,z=8*J-115;let f=null,peso=0
 for(const e of espejos){if(x<e.c[0]||x>e.c[1]||z<e.c[2]||z>e.c[3])continue;const m=dentro(x,z,e.p)?0:lejos(x,z,e.p);if(m<7){f=e.f;peso=1;break}}
 if(!peso){const h=humedal.find(h=>dentro(x,z,h.contorno));if(!h){const e=planos.find(q=>dentro(x,z,q.p));if(!e)continue;const t=min(1,lejos(x,z,e.p)/e.borde);peso=t*t*(3-2*t);f=-6.1}else{const t=min(1,lejos(x,z,h.contorno)/24);peso=t*t*(3-2*t);f=h.nivel??campo(x)}}
 const nuevo=round(h0+(f*40-h0)*peso);nodo.set(k,nuevo);n++;maximo=max(maximo,abs(nuevo-h0)/40);suma.push(abs(nuevo-h0)/40)
}
suma.sort((a,b)=>a-b);console.log({nodos:n,cambioMedio:+(suma.reduce((s,v)=>s+v,0)/n).toFixed(2),nueveDeCadaDiez:suma[floor90()],cambioMaximo:maximo})
function floor90(){return Math.floor(suma.length*.9)}
if(!seco)for(const [u,v,q] of paginas){
 const d=new Int16Array(N*N);let igual=true
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const h=nodo.get((i-51+96*u)+','+(j-51+96*v));if(h!==q[j*N+i])igual=false;q[j*N+i]=h}
 if(igual)continue
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;d[k]=q[k]-(i?q[k-1]:0)-(j?q[k-N]:0)+(i&&j?q[k-N-1]:0)}
 writeFileSync(rutaDe(u,v),gzipSync(Buffer.from(d.buffer),{level:9}));console.log('página',u,v)
}
