// La celda -18_68, en medio del cerro entre El Paraíso y la cantera de Cerro Colorado, no existía: desde el aire se veía un cuadro
// blanco. La crea con el monte bajo que se ve en la aérea y la suma a dist/urbana.js. Idempotente.
//   node source/ciudadBolivar/celda.mjs
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
const D=new URL('../../dist/',import.meta.url),f=new URL('ciudad/urbana/-18_68.bin',D),azar=(i,k)=>{const s=Math.sin(i*12.9898+k*78.233)*43758.5453;return s-Math.floor(s)}
const vecina=JSON.parse(gunzipSync(readFileSync(new URL('ciudad/urbana/-18_69.bin',D))))[3][0]
// Matas en la cañada y en manchones: [x, z, radio, cuántas].
const manchas=[[-4640,17262,26,9],[-4690,17330,34,12],[-4520,17360,30,10],[-4560,17395,26,8],[-4500,17230,28,6]],arboles=[]
for(const [m,[x,z,r,n]] of manchas.entries())for(let i=0;i<n;i++){const g=azar(m*31+i,1)*6.283,l=r*Math.sqrt(azar(m*31+i,2)),X=x+l*Math.cos(g),Z=z+l*Math.sin(g);if(X>-4735&&X<-4481&&Z>17166&&Z<17420)arboles.push([Math.round(X*10),Math.round(Z*10),...vecina.slice(2)])}
const d=JSON.stringify([[],[],[],arboles,[],[]]);if(!existsSync(f)||gunzipSync(readFileSync(f)).toString()!==d)writeFileSync(f,gzipSync(d,{level:9}))
const u=new URL('urbana.js',D);let s=readFileSync(u,'utf8')
s=s.replace(/const ciudad=(\{.*?\})\n/,(t,j)=>{const o=JSON.parse(j),r=o['-18'],filas=new Set([68]);for(let k=0;k<r.length;k+=2)for(let a=r[k];a<=r[k+1];a++)filas.add(a);const n=[];for(const a of [...filas].sort((a,b)=>a-b))if(n.length&&n.at(-1)===a-1)n[n.length-1]=a;else n.push(a,a);o['-18']=n;return 'const ciudad='+JSON.stringify(o)+'\n'})
writeFileSync(u,s);console.log(arboles.length,'matas;',s.match(/"-18":\[[^\]]*\]/)[0],JSON.stringify(vecina))
